import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");

  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }

  return response;
}

function copySupabaseCookies(target: NextResponse, source: NextResponse): NextResponse {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
  return applySecurityHeaders(target);
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Ignorar recursos estáticos de Next.js y archivos multimedia
  if (
    pathname.startsWith("/_next") ||
    pathname.match(/\.(ico|png|jpg|jpeg|svg|webp|woff2?|css|js|json|webmanifest)$/)
  ) {
    return applySecurityHeaders(NextResponse.next());
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  let supabaseResponse = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh auth token and verify claims
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims as Record<string, any> | undefined;
  const userId = claims?.sub as string | undefined;

  // Intercept API routes
  if (pathname.startsWith("/api")) {
    const isPublicApi =
      pathname.startsWith("/api/auth") ||
      pathname.startsWith("/api/webhooks") ||
      pathname.startsWith("/api/cron") ||
      pathname.startsWith("/api/health") ||
      pathname.startsWith("/api/checkin");

    if (!userId && !isPublicApi) {
      return copySupabaseCookies(
        NextResponse.json({ success: false, error: "UNAUTHORIZED: API protegida" }, { status: 401 }),
        supabaseResponse
      );
    }
    return applySecurityHeaders(supabaseResponse);
  }

  // Public routes
  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/register");
  const isRoot = pathname === "/";
  const isPublicPage =
    isRoot ||
    isAuthPage ||
    pathname.startsWith("/auth/confirm") ||
    pathname.startsWith("/checkin") ||
    pathname.startsWith("/kiosk") ||
    pathname.startsWith("/join") ||
    pathname.startsWith("/offline");

  const isPortalPage = pathname.startsWith("/portal");

  // 1. Redirect unauthenticated users to login
  if (!userId && !isPublicPage) {
    return copySupabaseCookies(
      NextResponse.redirect(new URL("/login", request.url)),
      supabaseResponse
    );
  }

  // Skip page-redirect DB lookup for authenticated Server Action POSTs
  if (userId && request.method === "POST" && request.headers.has("next-action")) {
    return applySecurityHeaders(supabaseResponse);
  }

  // 2. Handle authenticated users
  if (userId) {
    let role = claims?.user_role as string | undefined;
    let mustChangePassword = claims?.must_change_password as boolean | undefined;

    // Fallback to DB profile if custom_access_token_hook is not yet active
    if (!role || mustChangePassword === undefined) {
      const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true, mustChangePassword: true },
      });
      if (dbUser) {
        role = role ?? dbUser.role;
        mustChangePassword = mustChangePassword ?? dbUser.mustChangePassword;
      }
    }

    role = role || "MEMBER";

    if (mustChangePassword && pathname !== "/force-change-password") {
      return copySupabaseCookies(
        NextResponse.redirect(new URL("/force-change-password", request.url)),
        supabaseResponse
      );
    }

    if (pathname === "/force-change-password") {
      return applySecurityHeaders(supabaseResponse);
    }

    if (isAuthPage) {
      if (role === "SUPER_ADMIN") {
        return copySupabaseCookies(
          NextResponse.redirect(new URL("/super-admin", request.url)),
          supabaseResponse
        );
      }
      if (role === "MEMBER") {
        return copySupabaseCookies(
          NextResponse.redirect(new URL("/portal", request.url)),
          supabaseResponse
        );
      }
      if (role === "TRAINER") {
        return copySupabaseCookies(
          NextResponse.redirect(new URL("/portal/trainer", request.url)),
          supabaseResponse
        );
      }
      return copySupabaseCookies(
        NextResponse.redirect(new URL("/dashboard", request.url)),
        supabaseResponse
      );
    }

    if (isRoot) {
      if (role === "SUPER_ADMIN") {
        return copySupabaseCookies(
          NextResponse.redirect(new URL("/super-admin", request.url)),
          supabaseResponse
        );
      }
      if (role === "MEMBER") {
        return copySupabaseCookies(
          NextResponse.redirect(new URL("/portal", request.url)),
          supabaseResponse
        );
      }
      if (role === "TRAINER") {
        return copySupabaseCookies(
          NextResponse.redirect(new URL("/portal/trainer", request.url)),
          supabaseResponse
        );
      }
      return copySupabaseCookies(
        NextResponse.redirect(new URL("/dashboard", request.url)),
        supabaseResponse
      );
    }

    const isAdminRoute = !isPortalPage && !isPublicPage && !isRoot;
    const trainerAllowedRoutes = ["/attendance", "/classes", "/routines"];
    const isTrainerAllowed = trainerAllowedRoutes.some((route) => pathname.startsWith(route));

    if (role === "TRAINER" && (isAdminRoute || isRoot) && !isTrainerAllowed) {
      return copySupabaseCookies(
        NextResponse.redirect(new URL("/portal/trainer", request.url)),
        supabaseResponse
      );
    }

    if (pathname.startsWith("/super-admin") && role !== "SUPER_ADMIN") {
      return copySupabaseCookies(
        NextResponse.redirect(new URL("/dashboard", request.url)),
        supabaseResponse
      );
    }

    if (role === "SUPER_ADMIN" && pathname.startsWith("/settings")) {
      return copySupabaseCookies(
        NextResponse.redirect(new URL("/super-admin", request.url)),
        supabaseResponse
      );
    }

    const superAdminRoutes = [
      "/settings",
      "/audit-log",
      "/expenses",
      "/reports",
      "/trainers",
      "/payroll",
    ];
    const isSuperAdminRoute = superAdminRoutes.some((route) => pathname.startsWith(route));

    if (role === "RECEPTIONIST" && isSuperAdminRoute) {
      return copySupabaseCookies(
        NextResponse.redirect(new URL("/dashboard", request.url)),
        supabaseResponse
      );
    }

    if (role === "MEMBER" && !isPortalPage && !isPublicPage) {
      return copySupabaseCookies(
        NextResponse.redirect(new URL("/portal", request.url)),
        supabaseResponse
      );
    }
  }

  return applySecurityHeaders(supabaseResponse);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|webmanifest)$).*)",
  ],
};

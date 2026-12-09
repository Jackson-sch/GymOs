import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "./prisma";
import { getUserRole } from "./utils";
import type { UserRole } from "@prisma/client";

export { getUserRole };

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  image: string | null;
  role: UserRole;
  organizationId: string | null;
  branchId: string | null;
  isActive: boolean;
  mustChangePassword: boolean;
}

export interface ServerSession {
  user: SessionUser;
  organization?: { isActive: boolean; name: string } | null;
}

/**
 * Resolves the authenticated Supabase user and loads their GymOS profile from `public.user`.
 * Memoized per React server render request via `cache()` and backed by local JWT claims verification.
 */
export const getServerSession = cache(async (): Promise<ServerSession | null> => {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  let authUserId = claimsData?.claims?.sub as string | undefined;

  if (!authUserId) {
    const {
      data: { user: authUser },
      error,
    } = await supabase.auth.getUser();

    if (error || !authUser) {
      return null;
    }
    authUserId = authUser.id;
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: authUserId },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      role: true,
      organizationId: true,
      branchId: true,
      isActive: true,
      mustChangePassword: true,
      organization: {
        select: {
          isActive: true,
          name: true,
        },
      },
    },
  });

  if (!dbUser) {
    return null;
  }

  const { organization, ...user } = dbUser;
  return { user, organization };
});

/**
 * Checks whether the authenticated user and their organization are active.
 * SUPER_ADMIN accounts bypass organization suspension checks.
 */
export async function checkActiveAccess(
  session: {
    user?: Partial<SessionUser> | null;
    organization?: { isActive: boolean; name: string } | null;
  } | null
) {
  if (!session?.user?.id) {
    return { ok: false as const, reason: "UNAUTHENTICATED" as const };
  }

  const role = getUserRole(session);
  if (role === "SUPER_ADMIN") {
    return { ok: true as const };
  }

  if (typeof session.user.isActive === "boolean" && "organization" in session) {
    if (!session.user.isActive) {
      return { ok: false as const, reason: "USER_SUSPENDED" as const };
    }
    if (session.user.organizationId && session.organization && !session.organization.isActive) {
      return {
        ok: false as const,
        reason: "ORG_SUSPENDED" as const,
        orgName: session.organization.name,
      };
    }
    return { ok: true as const };
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      isActive: true,
      organizationId: true,
      organization: {
        select: {
          isActive: true,
          name: true,
        },
      },
    },
  });

  if (!dbUser || !dbUser.isActive) {
    return { ok: false as const, reason: "USER_SUSPENDED" as const };
  }

  if (dbUser.organizationId && dbUser.organization && !dbUser.organization.isActive) {
    return {
      ok: false as const,
      reason: "ORG_SUSPENDED" as const,
      orgName: dbUser.organization.name,
    };
  }

  return { ok: true as const };
}

/**
 * Verifies if there is an active session and optionally checks for specific roles.
 * Returns the session if successful, or throws an error if unauthorized.
 */
export async function verifySession(roles?: string[]): Promise<ServerSession> {
  const session = await getServerSession();

  if (!session?.user) {
    throw new Error("UNAUTHORIZED: Debes iniciar sesión para realizar esta acción");
  }

  const userRole = getUserRole(session);

  if (roles && !roles.includes(userRole)) {
    throw new Error(`FORBIDDEN: No tienes permisos suficientes (${roles.join(", ")} requeridos)`);
  }

  const access = await checkActiveAccess(session);
  if (!access.ok) {
    if (access.reason === "ORG_SUSPENDED") {
      throw new Error("SUSPENDED: La cuenta de tu gimnasio se encuentra suspendida.");
    }
    throw new Error("SUSPENDED: Tu cuenta de usuario se encuentra suspendida.");
  }

  return session;
}

export function isExpectedAuthError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return (
    error.message.startsWith("UNAUTHORIZED:") ||
    error.message.startsWith("FORBIDDEN:") ||
    error.message.startsWith("SUSPENDED:")
  );
}

/**
 * Convenience helper to check for ADMIN or SUPER_ADMIN roles.
 */
export async function isAdmin() {
  return await verifySession(["ADMIN", "SUPER_ADMIN"]);
}

/**
 * Convenience helper to check for TRAINER role.
 */
export async function isTrainer() {
  return await verifySession(["TRAINER"]);
}

/**
 * Throws an error if the user is not an admin.
 */
export async function requireAdmin() {
  return await verifySession(["ADMIN", "SUPER_ADMIN"]);
}

/**
 * Standard security response for unauthorized access in Server Actions.
 */
export const UNAUTHORIZED_RESPONSE = {
  success: false,
  error: "No autorizado: Inicie sesión o verifique sus permisos",
};

/**
 * Obtiene la información del usuario en sesión y su organización activa (tenant).
 */
export async function getCurrentTenant() {
  const session = await verifySession();
  return {
    user: session.user,
    organizationId: session.user.organizationId,
    branchId: session.user.branchId,
    role: getUserRole(session),
  };
}

/**
 * Exige una sesión válida y un organizationId asignado (salvo SUPER_ADMIN).
 */
export async function requireTenant(roles?: string[]) {
  const session = await verifySession(roles);
  const role = getUserRole(session);
  const organizationId = session.user.organizationId;

  if (role !== "SUPER_ADMIN" && !organizationId) {
    throw new Error("FORBIDDEN: Tu cuenta no tiene una organización asignada");
  }

  return {
    user: session.user,
    organizationId,
    branchId: session.user.branchId,
    role,
  };
}

export function tenantWhere(tenant: { role: string; organizationId: string | null | undefined }) {
  if (tenant.role === "SUPER_ADMIN" && !tenant.organizationId) {
    return {};
  }
  return { organizationId: tenant.organizationId! };
}

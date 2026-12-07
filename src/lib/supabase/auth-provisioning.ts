import "server-only";
import crypto from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { prisma } from "@/lib/prisma";
import { capitalizeProperName } from "@/lib/formats";
import type { UserRole } from "@prisma/client";

export async function provisionAuthUserWithPassword(params: {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  organizationId?: string | null;
  branchId?: string | null;
  mustChangePassword?: boolean;
}) {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = capitalizeProperName(params.name);
  const existingUser = await prisma.user.findUnique({
    where: { email: cleanEmail },
  });

  if (existingUser) {
    return { user: existingUser, createdInAuth: false };
  }

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: cleanEmail,
    password: params.password,
    email_confirm: true,
    user_metadata: {
      name: cleanName,
      role: params.role,
      organizationId: params.organizationId ?? null,
      branchId: params.branchId ?? null,
    },
  });

  if (error || !data.user) {
    throw new Error(error?.message || "No se pudo crear el usuario en Supabase Auth");
  }

  const dbUser = await prisma.user.create({
    data: {
      id: data.user.id,
      email: cleanEmail,
      name: cleanName,
      role: params.role,
      organizationId: params.organizationId ?? null,
      branchId: params.branchId ?? null,
      isActive: true,
      mustChangePassword: params.mustChangePassword ?? false,
    },
  });

  return { user: dbUser, createdInAuth: true };
}

export async function inviteAuthUser(params: {
  email: string;
  name: string;
  role: UserRole;
  organizationId?: string | null;
  branchId?: string | null;
  redirectPath: string;
}) {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = capitalizeProperName(params.name);
  const existingUser = await prisma.user.findUnique({
    where: { email: cleanEmail },
  });

  if (existingUser) {
    return { user: existingUser, invited: false, tempPassword: null as string | null };
  }

  const admin = createAdminClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const { data, error } = await admin.auth.admin.inviteUserByEmail(cleanEmail, {
    redirectTo: `${appUrl}/auth/confirm?next=${encodeURIComponent(params.redirectPath)}`,
    data: {
      name: cleanName,
      role: params.role,
      organizationId: params.organizationId ?? null,
      branchId: params.branchId ?? null,
    },
  });

  if (!error && data.user) {
    const dbUser = await prisma.user.create({
      data: {
        id: data.user.id,
        email: cleanEmail,
        name: cleanName,
        role: params.role,
        organizationId: params.organizationId ?? null,
        branchId: params.branchId ?? null,
        isActive: true,
        mustChangePassword: false,
      },
    });

    return { user: dbUser, invited: true, tempPassword: null as string | null };
  }

  // Fallback si Supabase rechaza el correo (p. ej. "email rate limit exceeded"):
  // crear o reutilizar el usuario directamente con contraseña temporal sin enviar email.
  const tempPassword = `Gym${crypto.randomBytes(4).toString("hex").toUpperCase()}!`;
  let authUserId: string | undefined;

  const created = await admin.auth.admin.createUser({
    email: cleanEmail,
    password: tempPassword,
    email_confirm: true,
    user_metadata: {
      name: cleanName,
      role: params.role,
      organizationId: params.organizationId ?? null,
      branchId: params.branchId ?? null,
    },
  });

  if (!created.error && created.data.user) {
    authUserId = created.data.user.id;
  } else {
    const listed = await admin.auth.admin.listUsers({ perPage: 1000 });
    const found = listed.data?.users?.find(
      (u) => u.email?.toLowerCase() === cleanEmail
    );
    if (!found) {
      throw new Error(
        created.error?.message ||
          error?.message ||
          "No se pudo crear ni invitar al usuario en Supabase Auth"
      );
    }
    const updated = await admin.auth.admin.updateUserById(found.id, {
      password: tempPassword,
      email_confirm: true,
      user_metadata: {
        name: cleanName,
        role: params.role,
        organizationId: params.organizationId ?? null,
        branchId: params.branchId ?? null,
      },
    });
    if (updated.error) {
      throw new Error(updated.error.message || "No se pudo asignar contraseña temporal");
    }
    authUserId = found.id;
  }

  const dbUser = await prisma.user.upsert({
    where: { id: authUserId },
    update: {
      email: cleanEmail,
      name: cleanName,
      role: params.role,
      organizationId: params.organizationId ?? null,
      branchId: params.branchId ?? null,
      isActive: true,
      mustChangePassword: true,
    },
    create: {
      id: authUserId,
      email: cleanEmail,
      name: cleanName,
      role: params.role,
      organizationId: params.organizationId ?? null,
      branchId: params.branchId ?? null,
      isActive: true,
      mustChangePassword: true,
    },
  });

  return { user: dbUser, invited: false, tempPassword };
}

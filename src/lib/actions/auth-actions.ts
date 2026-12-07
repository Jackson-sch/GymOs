"use server";

import { getServerSession } from "@/lib/security";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { capitalizeProperName } from "@/lib/formats";

export async function clearMustChangePasswordFlag() {
  const session = await getServerSession();

  if (!session) {
    return { success: false, error: "No autorizado" };
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: { mustChangePassword: false },
  });

  return { success: true };
}

export async function updateCurrentUserProfileAction(data: {
  name?: string;
  image?: string | null;
}) {
  const session = await getServerSession();

  if (!session) {
    return { success: false, error: "No autorizado" };
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      ...(data.name !== undefined ? { name: capitalizeProperName(data.name) } : {}),
      ...(data.image !== undefined ? { image: data.image || null } : {}),
    },
  });

  revalidatePath("/settings");
  return { success: true };
}

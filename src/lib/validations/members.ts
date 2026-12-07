import { z } from "zod";
import { capitalizeProperName } from "@/lib/formats";

export const memberSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres")
    .transform(capitalizeProperName),
  email: z.email({ message: "Email inválido" }).optional().nullable(),
  phone: z.string().min(7, "Teléfono inválido"),
  dni: z.string().min(5, "DNI inválido").optional().nullable(),
  address: z.string().optional().nullable(),
  photo: z.string().optional().nullable(),
  photoPosition: z.number().optional().default(50),
  pin: z.string().optional().nullable(),
  birthDate: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "DELETED"]).optional().default("ACTIVE"),
});

export type MemberInput = z.input<typeof memberSchema>;

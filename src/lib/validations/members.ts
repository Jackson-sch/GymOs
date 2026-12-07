import { z } from "zod";
import { capitalizeProperName } from "@/lib/formats";

export const memberSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "El nombre debe tener al menos 3 caracteres")
    .transform(capitalizeProperName),
  email: z
    .union([z.email({ message: "Email inválido" }), z.literal("")])
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  phone: z.string().min(7, "Teléfono inválido"),
  dni: z
    .union([z.string().min(5, "DNI inválido"), z.literal("")])
    .optional()
    .nullable()
    .transform((v) => (v ? v : null)),
  address: z.string().optional().nullable(),
  photo: z.string().optional().nullable(),
  photoPosition: z.number().optional().default(50),
  pin: z.string().optional().nullable(),
  birthDate: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "DELETED"]).optional().default("ACTIVE"),
  initialPlanId: z.string().optional().nullable(),
  initialPaymentMethod: z.string().optional().nullable(),
  initialDiscount: z.number().min(0).optional(),
  initialAmountPaid: z.number().min(0).optional(),
});

export type MemberInput = z.input<typeof memberSchema>;

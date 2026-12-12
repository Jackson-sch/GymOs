export type SaasPlanTier = "STARTER" | "PRO" | "ENTERPRISE";

export interface SaasPlanDefinition {
  tier: SaasPlanTier;
  name: string;
  badge: string;
  monthlyPrice: number;
  priceLabel: string;
  period: string;
  description: string;
  highlight: boolean;
  maxMembers: number;
  maxTrainers: number;
  features: string[];
}

export const SAAS_TIER_LIMITS: Record<
  SaasPlanTier,
  { maxMembers: number; maxTrainers: number; monthlyPrice: number }
> = {
  STARTER: { maxMembers: 150, maxTrainers: 3, monthlyPrice: 49.0 },
  PRO: { maxMembers: 500, maxTrainers: 10, monthlyPrice: 99.0 },
  ENTERPRISE: { maxMembers: 99999, maxTrainers: 999, monthlyPrice: 199.0 },
};

export const SAAS_PLANS: SaasPlanDefinition[] = [
  {
    tier: "STARTER",
    name: "Starter",
    badge: "1 Sede",
    monthlyPrice: SAAS_TIER_LIMITS.STARTER.monthlyPrice,
    priceLabel: "S/ 49",
    period: "/ mes",
    description: "Ideal para boxes, estudios boutique y gimnasios independientes.",
    highlight: false,
    maxMembers: SAAS_TIER_LIMITS.STARTER.maxMembers,
    maxTrainers: SAAS_TIER_LIMITS.STARTER.maxTrainers,
    features: [
      "Hasta 150 socios y 3 entrenadores",
      "Check-in QR, PIN y Modo Kiosco",
      "Portal PWA instalable para socios",
      "Control de membresías, caja y egresos",
      "Notificaciones push en Android & iOS",
    ],
  },
  {
    tier: "PRO",
    name: "Pro Pulse",
    badge: "Recomendado",
    monthlyPrice: SAAS_TIER_LIMITS.PRO.monthlyPrice,
    priceLabel: "S/ 99",
    period: "/ mes",
    description: "Potencia completa para gimnasios en crecimiento con clases y tienda.",
    highlight: true,
    maxMembers: SAAS_TIER_LIMITS.PRO.maxMembers,
    maxTrainers: SAAS_TIER_LIMITS.PRO.maxTrainers,
    features: [
      "Hasta 500 socios y 10 entrenadores",
      "CRM de prospectos + Pases de prueba",
      "POS de suplementos, inventario y cierres",
      "App para entrenadores, rutinas y progreso",
      "Alertas push instantáneas en tiempo real",
    ],
  },
  {
    tier: "ENTERPRISE",
    name: "Enterprise",
    badge: "Multi-Sede",
    monthlyPrice: SAAS_TIER_LIMITS.ENTERPRISE.monthlyPrice,
    priceLabel: "S/ 199",
    period: "/ mes",
    description: "Consolidado financiero y control operativo para cadenas fitness.",
    highlight: false,
    maxMembers: SAAS_TIER_LIMITS.ENTERPRISE.maxMembers,
    maxTrainers: SAAS_TIER_LIMITS.ENTERPRISE.maxTrainers,
    features: [
      "Socios, entrenadores y sedes ilimitadas",
      "Consolidado de caja y aforo por sede",
      "Reglas de acceso cruzado por plan",
      "Auditoría completa y roles granulares",
      "Soporte prioritario e onboarding guiado",
    ],
  },
];

/**
 * Normaliza un parámetro de plan proveniente de URL o formulario a un SaasPlanTier válido.
 */
export function parseSaasPlanTier(value?: string | null): SaasPlanTier {
  const normalized = value?.trim().toUpperCase();
  if (normalized === "STARTER" || normalized === "PRO" || normalized === "ENTERPRISE") {
    return normalized;
  }
  return "PRO";
}

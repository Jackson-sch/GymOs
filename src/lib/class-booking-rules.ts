export interface ClassEligibilityMembership {
  status: string;
  endDate: Date;
  remainingSessions: number | null;
  plan: {
    allowedClasses: boolean;
    totalSessions: number | null;
  };
}

export interface ClassEligibilityInput {
  classStatus: string;
  classStartTime: Date;
  now: Date;
  memberStatus: string;
  membership: ClassEligibilityMembership | null;
}

export interface ClassEligibilityDecision {
  allowed: boolean;
  reason?: string;
}

/**
 * Determina si dos intervalos horarios [aStart, aEnd) y [bStart, bEnd) se superponen.
 */
export function hasScheduleOverlap(
  aStart: Date,
  aEnd: Date,
  bStart: Date,
  bEnd: Date
): boolean {
  return aStart.getTime() < bEnd.getTime() && bStart.getTime() < aEnd.getTime();
}

/**
 * Evalúa si un socio puede reservar una clase grupal según el estado de la clase,
 * el estado del socio y las reglas del plan de su membresía activa.
 */
export function evaluateClassBookingEligibility(
  input: ClassEligibilityInput
): ClassEligibilityDecision {
  const { classStatus, classStartTime, now, memberStatus, membership } = input;

  if (classStatus === "CANCELLED" || classStatus === "COMPLETED") {
    return {
      allowed: false,
      reason: "Esta clase no está disponible para reservas",
    };
  }

  if (classStartTime.getTime() <= now.getTime()) {
    return {
      allowed: false,
      reason: "No se puede reservar una clase que ya comenzó o finalizó",
    };
  }

  if (memberStatus !== "ACTIVE") {
    return {
      allowed: false,
      reason: "El socio no está activo",
    };
  }

  if (
    !membership ||
    membership.status !== "ACTIVE" ||
    membership.endDate.getTime() <= now.getTime()
  ) {
    return {
      allowed: false,
      reason: "El socio no tiene una membresía activa vigente",
    };
  }

  if (!membership.plan.allowedClasses) {
    return {
      allowed: false,
      reason: "El plan actual del socio no incluye clases grupales",
    };
  }

  if (
    membership.plan.totalSessions != null &&
    (membership.remainingSessions ?? 0) <= 0
  ) {
    return {
      allowed: false,
      reason: "El socio no tiene sesiones disponibles en su paquete",
    };
  }

  return { allowed: true };
}

export interface AccessPlanRules {
  totalSessions: number | null;
  allowedBranchIds: string[];
  accessStartHour: number | null;
  accessEndHour: number | null;
}

export interface AccessMembershipInput {
  status: string;
  endDate: Date;
  remainingSessions: number | null;
  plan: AccessPlanRules;
}

export type AccessDecision =
  | { allowed: true }
  | { allowed: false; code: string; reason: string };

/**
 * Comprueba si la hora actual (0..23) pertenece a la ventana de acceso permitida.
 * Soporta rangos normales (ej. 6..18) y rangos nocturnos (ej. 20..4).
 */
export function isHourWithinWindow(
  hour: number,
  startHour: number | null | undefined,
  endHour: number | null | undefined
): boolean {
  if (startHour == null || endHour == null) {
    return true;
  }
  const normalizedHour = ((Math.trunc(hour) % 24) + 24) % 24;
  const start = ((Math.trunc(startHour) % 24) + 24) % 24;
  const end = ((Math.trunc(endHour) % 24) + 24) % 24;

  if (start === end) {
    return true;
  }
  if (start < end) {
    return normalizedHour >= start && normalizedHour < end;
  }
  return normalizedHour >= start || normalizedHour < end;
}

/**
 * Evalúa de forma determinista las reglas de acceso físico de un socio.
 */
export function evaluateAccessRules(input: {
  memberStatus: string;
  membership: AccessMembershipInput | null;
  now?: Date;
  branchId?: string | null;
  hasUnpaidDebt?: boolean;
  blockOnDebt?: boolean;
  lastCheckInAt?: Date | null;
  antiPassbackMinutes?: number;
}): AccessDecision {
  const now = input.now ?? new Date();

  if (input.memberStatus !== "ACTIVE") {
    return {
      allowed: false,
      code: "MEMBER_INACTIVE",
      reason: "Socio inactivo",
    };
  }

  const membership = input.membership;
  if (!membership) {
    return {
      allowed: false,
      code: "NO_MEMBERSHIP",
      reason: "Sin membresía activa",
    };
  }

  if (membership.status === "FROZEN") {
    return {
      allowed: false,
      code: "MEMBERSHIP_FROZEN",
      reason: "Membresía congelada",
    };
  }

  if (membership.status !== "ACTIVE" || membership.endDate < now) {
    return {
      allowed: false,
      code: "MEMBERSHIP_EXPIRED",
      reason: "Membresía vencida o inactiva",
    };
  }

  if (input.blockOnDebt && input.hasUnpaidDebt) {
    return {
      allowed: false,
      code: "UNPAID_DEBT",
      reason: "Acceso bloqueado: saldo pendiente por regularizar",
    };
  }

  if (
    membership.plan.totalSessions != null &&
    (membership.remainingSessions ?? 0) <= 0
  ) {
    return {
      allowed: false,
      code: "NO_SESSIONS_LEFT",
      reason: "Sin sesiones disponibles en el paquete",
    };
  }

  if (
    membership.plan.allowedBranchIds.length > 0 &&
    input.branchId &&
    !membership.plan.allowedBranchIds.includes(input.branchId)
  ) {
    return {
      allowed: false,
      code: "BRANCH_NOT_ALLOWED",
      reason: "Tu plan no incluye acceso a esta sede",
    };
  }

  if (
    !isHourWithinWindow(
      now.getHours(),
      membership.plan.accessStartHour,
      membership.plan.accessEndHour
    )
  ) {
    return {
      allowed: false,
      code: "OUTSIDE_ACCESS_HOURS",
      reason: `Acceso fuera del horario permitido (${membership.plan.accessStartHour}:00 - ${membership.plan.accessEndHour}:00)`,
    };
  }

  const antiPassback = input.antiPassbackMinutes ?? 0;
  if (
    input.lastCheckInAt &&
    antiPassback > 0 &&
    now.getTime() - input.lastCheckInAt.getTime() < antiPassback * 60_000
  ) {
    return {
      allowed: false,
      code: "ANTI_PASSBACK",
      reason: "Anti-passback: ingreso ya registrado recientemente",
    };
  }

  return { allowed: true };
}

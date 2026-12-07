export type LogLevel = "info" | "warn" | "error";

export interface LogContext {
  module: string;
  action?: string;
  organizationId?: string | null;
  userId?: string | null;
  meta?: Record<string, unknown>;
}

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  module: string;
  action?: string;
  organizationId?: string | null;
  userId?: string | null;
  meta?: Record<string, unknown>;
}

export function formatLogEntry(
  level: LogLevel,
  message: string,
  context: LogContext
): StructuredLogEntry {
  return {
    timestamp: new Date().toISOString(),
    level,
    message,
    module: context.module,
    ...(context.action ? { action: context.action } : {}),
    ...(context.organizationId !== undefined
      ? { organizationId: context.organizationId }
      : {}),
    ...(context.userId !== undefined ? { userId: context.userId } : {}),
    ...(context.meta ? { meta: context.meta } : {}),
  };
}

export function logInfo(message: string, context: LogContext) {
  console.info(JSON.stringify(formatLogEntry("info", message, context)));
}

export function logWarn(message: string, context: LogContext) {
  console.warn(JSON.stringify(formatLogEntry("warn", message, context)));
}

export function logError(message: string, context: LogContext, error?: unknown) {
  const errMeta =
    error instanceof Error
      ? { errorName: error.name, errorMessage: error.message }
      : error !== undefined
        ? { errorMessage: String(error) }
        : undefined;

  console.error(
    JSON.stringify(
      formatLogEntry("error", message, {
        ...context,
        meta: { ...(context.meta || {}), ...(errMeta || {}) },
      })
    )
  );
}

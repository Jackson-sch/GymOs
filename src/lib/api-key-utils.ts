import crypto from "crypto";

export interface GeneratedApiKeyMaterial {
  rawKey: string;
  keyHash: string;
  keyPrefix: string;
}

/**
 * Calcula el digest SHA-256 hexadecimal de una API Key.
 */
export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

/**
 * Genera una API Key criptográfica y su hash SHA-256 para almacenamiento seguro.
 */
export function generateApiKeyMaterial(
  environment: "PRODUCTION" | "SANDBOX"
): GeneratedApiKeyMaterial {
  const randomSecret = crypto.randomBytes(32).toString("hex");
  const envPrefix = environment === "PRODUCTION" ? "gym_live_" : "gym_test_";
  const rawKey = `${envPrefix}${randomSecret}`;
  const keyHash = hashApiKey(rawKey);
  const keyPrefix = `${rawKey.slice(0, 14)}...${rawKey.slice(-4)}`;

  return { rawKey, keyHash, keyPrefix };
}

/**
 * Genera un secreto HMAC para firmar webhooks salientes.
 */
export function generateWebhookSecret(): string {
  return `whsec_${crypto.randomBytes(24).toString("hex")}`;
}

/**
 * Firma un payload JSON usando HMAC SHA-256.
 */
export function signWebhookPayload(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

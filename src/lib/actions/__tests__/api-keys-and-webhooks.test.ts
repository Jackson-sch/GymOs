import { describe, expect, it } from "vitest";
import {
  generateApiKeyMaterial,
  generateWebhookSecret,
  hashApiKey,
  signWebhookPayload,
} from "@/lib/api-key-utils";

describe("api-keys and webhooks crypto helpers", () => {
  it("generates distinct PRODUCTION and SANDBOX API keys with matching SHA-256 hashes", () => {
    const prod = generateApiKeyMaterial("PRODUCTION");
    const sandbox = generateApiKeyMaterial("SANDBOX");

    expect(prod.rawKey.startsWith("gym_live_")).toBe(true);
    expect(sandbox.rawKey.startsWith("gym_test_")).toBe(true);
    expect(prod.keyHash).toBe(hashApiKey(prod.rawKey));
    expect(sandbox.keyHash).toBe(hashApiKey(sandbox.rawKey));
    expect(prod.keyHash).not.toBe(sandbox.keyHash);
    expect(prod.keyPrefix).toContain("...");
    expect(prod.keyPrefix).not.toBe(prod.rawKey);
  });

  it("generates webhook secrets with whsec_ prefix", () => {
    const secretA = generateWebhookSecret();
    const secretB = generateWebhookSecret();

    expect(secretA.startsWith("whsec_")).toBe(true);
    expect(secretA).not.toBe(secretB);
  });

  it("produces deterministic HMAC SHA-256 signatures for webhook payloads", () => {
    const payload = JSON.stringify({ event: "payment.successful", amount: 120 });
    const sig1 = signWebhookPayload(payload, "whsec_test_123");
    const sig2 = signWebhookPayload(payload, "whsec_test_123");
    const sigOther = signWebhookPayload(payload, "whsec_other_456");

    expect(sig1).toHaveLength(64);
    expect(sig1).toBe(sig2);
    expect(sig1).not.toBe(sigOther);
  });
});

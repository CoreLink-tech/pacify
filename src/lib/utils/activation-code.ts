import { createHash, randomBytes } from "crypto";

/**
 * Human-readable activation code: PACIFY-XXXX-XXXX
 * Shown once to admin; only hash is stored.
 */
export function generatePlainActivationCode(): string {
  const part = () =>
    randomBytes(3)
      .toString("hex")
      .toUpperCase()
      .slice(0, 4);
  return `PACIFY-${part()}-${part()}`;
}

/** Prefix for search/display without revealing full code */
export function codePrefix(plainCode: string): string {
  return plainCode.slice(0, 10); // "PACIFY-XXX"
}

/**
 * Hash activation code for storage.
 * Uses SHA-256 with optional salt from env.
 */
export function hashActivationCode(plainCode: string): string {
  const salt = process.env.ACTIVATION_CODE_SALT || "pacify-default-salt-change-me";
  const normalized = plainCode.trim().toUpperCase();
  return createHash("sha256")
    .update(`${salt}:${normalized}`)
    .digest("hex");
}

export function normalizeCodeInput(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

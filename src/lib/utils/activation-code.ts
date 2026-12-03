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

const DEFAULT_SALT = "pacify-default-salt-change-me";
let warnedMissingSalt = false;

function resolveSalt(): string {
  const salt = process.env.ACTIVATION_CODE_SALT;
  if (salt && salt.length > 0) {
    return salt;
  }
  if (process.env.NODE_ENV === "production") {
    // Lazy throw: next build may run with NODE_ENV=production without env vars.
    throw new Error(
      "ACTIVATION_CODE_SALT is missing or empty in production. Set a strong secret before hashing activation codes."
    );
  }
  if (!warnedMissingSalt) {
    warnedMissingSalt = true;
    console.warn(
      "[PACIFY] ACTIVATION_CODE_SALT is not set; using insecure default salt. Set ACTIVATION_CODE_SALT in production."
    );
  }
  return DEFAULT_SALT;
}

/**
 * Hash activation code for storage.
 * Uses SHA-256 with salt from ACTIVATION_CODE_SALT.
 * Throws in production when the salt is missing (lazily, on first call).
 */
export function hashActivationCode(plainCode: string): string {
  const salt = resolveSalt();
  const normalized = plainCode.trim().toUpperCase();
  return createHash("sha256")
    .update(`${salt}:${normalized}`)
    .digest("hex");
}

export function normalizeCodeInput(input: string): string {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

import { randomBytes } from "crypto";

/**
 * Generate a URL-safe unique ID.
 * Prefer this over sequential integers for public-facing identifiers.
 */
export function createId(prefix?: string): string {
  const bytes = randomBytes(12);
  const id = bytes.toString("base64url");
  return prefix ? `${prefix}_${id}` : id;
}

/**
 * Generate a human-readable activation code (e.g. PACIFY-XXXX-XXXX).
 * The full code is shown once; only a hash is stored.
 */
export function generateActivationCode(): string {
  const part = () =>
    randomBytes(3)
      .toString("hex")
      .toUpperCase()
      .slice(0, 4);
  return `PACIFY-${part()}-${part()}`;
}

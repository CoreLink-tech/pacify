/**
 * Unit tests for activation-code helpers.
 * Imports the real module (same approach as test-mobile-practice.ts).
 */
import {
  generatePlainActivationCode,
  hashActivationCode,
  normalizeCodeInput,
  codePrefix,
} from "../src/lib/utils/activation-code";

let passed = 0;
let failed = 0;

function assert(cond: boolean, msg: string) {
  if (cond) {
    passed++;
    console.log("  ✓", msg);
  } else {
    failed++;
    console.error("  ✗", msg);
  }
}

console.log("Activation code tests\n");

// Format
{
  const code = generatePlainActivationCode();
  assert(
    /^PACIFY-[A-F0-9]{4}-[A-F0-9]{4}$/.test(code),
    "format PACIFY-XXXX-XXXX"
  );
  assert(codePrefix(code) === code.slice(0, 10), "codePrefix is first 10 chars");
}

// Normalize + hash stability
{
  const code = generatePlainActivationCode();
  const h1 = hashActivationCode(normalizeCodeInput(code));
  const h2 = hashActivationCode(normalizeCodeInput(code.toLowerCase()));
  assert(h1 === h2, "hash is case-insensitive when normalized");

  const spaced = normalizeCodeInput("  " + code + "  ");
  assert(hashActivationCode(spaced) === h1, "normalize trims spaces");

  assert(
    hashActivationCode("PACIFY-AAAA-BBBB") !==
      hashActivationCode("PACIFY-AAAA-CCCC"),
    "different codes different hashes"
  );

  assert(h1.length === 64, "sha256 hex length 64");
}

// Salt behaviour in non-production (default fallback)
{
  const prevEnv = process.env.NODE_ENV;
  const prevSalt = process.env.ACTIVATION_CODE_SALT;
  try {
    process.env.NODE_ENV = "development";
    delete process.env.ACTIVATION_CODE_SALT;

    const a = hashActivationCode("PACIFY-TEST-0001");
    const b = hashActivationCode("PACIFY-TEST-0001");
    assert(a === b, "dev fallback salt is stable across calls");
    assert(a.length === 64, "dev fallback produces sha256 hex");
  } finally {
    process.env.NODE_ENV = prevEnv;
    if (prevSalt === undefined) {
      delete process.env.ACTIVATION_CODE_SALT;
    } else {
      process.env.ACTIVATION_CODE_SALT = prevSalt;
    }
  }
}

// Production must throw when salt is missing
{
  const prevEnv = process.env.NODE_ENV;
  const prevSalt = process.env.ACTIVATION_CODE_SALT;
  try {
    process.env.NODE_ENV = "production";
    delete process.env.ACTIVATION_CODE_SALT;

    let threw = false;
    try {
      hashActivationCode("PACIFY-TEST-0001");
    } catch (err) {
      threw = true;
      const msg = err instanceof Error ? err.message : String(err);
      assert(
        msg.includes("ACTIVATION_CODE_SALT"),
        "production throw mentions ACTIVATION_CODE_SALT"
      );
    }
    assert(threw, "production throws when salt is missing");
  } finally {
    process.env.NODE_ENV = prevEnv;
    if (prevSalt === undefined) {
      delete process.env.ACTIVATION_CODE_SALT;
    } else {
      process.env.ACTIVATION_CODE_SALT = prevSalt;
    }
  }
}

// Production accepts a real salt
{
  const prevEnv = process.env.NODE_ENV;
  const prevSalt = process.env.ACTIVATION_CODE_SALT;
  try {
    process.env.NODE_ENV = "production";
    process.env.ACTIVATION_CODE_SALT = "unit-test-salt-value";

    const h = hashActivationCode("PACIFY-TEST-0002");
    assert(h.length === 64, "production with salt hashes successfully");
  } finally {
    process.env.NODE_ENV = prevEnv;
    if (prevSalt === undefined) {
      delete process.env.ACTIVATION_CODE_SALT;
    } else {
      process.env.ACTIVATION_CODE_SALT = prevSalt;
    }
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);

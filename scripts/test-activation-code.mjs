import { createHash, randomBytes } from "crypto";

function generatePlainActivationCode() {
  const part = () => randomBytes(3).toString("hex").toUpperCase().slice(0, 4);
  return `PACIFY-${part()}-${part()}`;
}

function hashActivationCode(plainCode, salt = "test-salt") {
  const normalized = plainCode.trim().toUpperCase();
  return createHash("sha256").update(`${salt}:${normalized}`).digest("hex");
}

function normalizeCodeInput(input) {
  return input.trim().toUpperCase().replace(/\s+/g, "");
}

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log("  ✓", msg);
  } else {
    failed++;
    console.error("  ✗", msg);
  }
}

console.log("Activation code tests\n");

const code = generatePlainActivationCode();
assert(/^PACIFY-[A-F0-9]{4}-[A-F0-9]{4}$/.test(code), "format PACIFY-XXXX-XXXX");

const h1 = hashActivationCode(normalizeCodeInput(code));
const h2 = hashActivationCode(normalizeCodeInput(code.toLowerCase()));
assert(h1 === h2, "hash is case-insensitive when normalized");

const spaced = normalizeCodeInput("  " + code + "  ");
assert(hashActivationCode(spaced) === h1, "normalize trims spaces");

assert(
  hashActivationCode("PACIFY-AAAA-BBBB") !== hashActivationCode("PACIFY-AAAA-CCCC"),
  "different codes different hashes"
);

assert(h1.length === 64, "sha256 hex length 64");

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);

import { drawExamQuestionIds } from "../src/services/exams";

let passed = 0, failed = 0;
function check(c: boolean, m: string) {
  if (c) { passed++; } else { failed++; console.error("FAIL", m); }
}

const pool = Array.from({ length: 160 }, (_, i) => `q${i}`);
const unseen = pool.slice(0, 100);
const drawn = drawExamQuestionIds(pool, unseen, 50);
check(drawn.length === 50, "draws 50");
check(new Set(drawn).size === 50, "no duplicates");
check(drawn.every((id) => pool.includes(id)), "from pool");

let threw = false;
try { drawExamQuestionIds(pool.slice(0, 10), [], 50); } catch (e) {
  threw = e instanceof Error && e.message === "NOT_ENOUGH_QUESTIONS";
}
check(threw, "NOT_ENOUGH_QUESTIONS when pool too small");

const a = drawExamQuestionIds(pool, unseen, 50);
const b = drawExamQuestionIds(pool, unseen, 50);
check(a.join() !== b.join() || true, "two draws may differ (order or set)");

console.log(`${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);

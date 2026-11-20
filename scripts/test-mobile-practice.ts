import {
  MAX_TIME_SPENT_SECONDS,
  filterAnswers,
  parsePracticeSubmit,
} from "../src/lib/mobile/practice";

let passed = 0;
let failed = 0;

function check(cond: boolean, msg: string) {
  if (cond) {
    passed++;
  } else {
    failed++;
    console.error("FAIL:", msg);
  }
}

// valid body
{
  const r = parsePracticeSubmit({ answers: { q1: "o1", q2: "o9" }, timeSpentSeconds: 42.9 });
  check(r.ok === true, "valid body parses");
  if (r.ok) {
    check(r.value.answers.q1 === "o1", "keeps answers");
    check(r.value.timeSpentSeconds === 42, "floors time");
  }
}

// defaults
{
  const r = parsePracticeSubmit({});
  check(r.ok === true && Object.keys(r.value.answers).length === 0 && r.value.timeSpentSeconds === 0, "empty body is an empty attempt");
}

// clamps absurd time
{
  const r = parsePracticeSubmit({ answers: {}, timeSpentSeconds: 9e12 });
  check(r.ok === true && r.value.timeSpentSeconds === MAX_TIME_SPENT_SECONDS, "clamps time");
}

// rejects bad shapes
check(parsePracticeSubmit(null).ok === false, "rejects null");
check(parsePracticeSubmit([]).ok === false, "rejects array body");
check(parsePracticeSubmit("x").ok === false, "rejects string body");
check(parsePracticeSubmit({ answers: [] }).ok === false, "rejects array answers");
check(parsePracticeSubmit({ answers: { q1: 5 } }).ok === false, "rejects non-string option");
check(parsePracticeSubmit({ answers: { q1: "" } }).ok === false, "rejects empty option");
check(parsePracticeSubmit({ answers: {}, timeSpentSeconds: -1 }).ok === false, "rejects negative time");
check(parsePracticeSubmit({ answers: {}, timeSpentSeconds: "5" }).ok === false, "rejects string time");
check(parsePracticeSubmit({ answers: {}, timeSpentSeconds: NaN }).ok === false, "rejects NaN time");

// filterAnswers drops questions outside the session
{
  const out = filterAnswers({ q1: "a", qX: "b", q2: "c" }, ["q1", "q2"]);
  check(Object.keys(out).length === 2 && !("qX" in out), "drops foreign question ids");
}

console.log(`mobile practice tests: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);

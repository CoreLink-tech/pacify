/**
 * Pure helpers for the mobile practice endpoints (no database or framework
 * imports, so they can be unit-tested directly).
 */

/**
 * How many questions one practice session contains. The GET and the submit
 * endpoint both use this, so the server re-derives exactly the same question
 * set when grading instead of trusting a list sent by the phone.
 */
export const PRACTICE_LIMIT = 20;

export const MAX_TIME_SPENT_SECONDS = 24 * 60 * 60;

export type PracticeSubmitInput = {
  answers: Record<string, string>;
  timeSpentSeconds: number;
};

export type ParseResult =
  | { ok: true; value: PracticeSubmitInput }
  | { ok: false; message: string };

/**
 * Validates the JSON body of a practice submission:
 *   { answers: { "<questionId>": "<optionId>" }, timeSpentSeconds: number }
 * Unknown keys are ignored. Non-string answers are rejected.
 */
export function parsePracticeSubmit(body: unknown): ParseResult {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { ok: false, message: "Send a JSON object." };
  }
  const raw = body as Record<string, unknown>;

  const answersRaw = raw.answers ?? {};
  if (
    typeof answersRaw !== "object" ||
    answersRaw === null ||
    Array.isArray(answersRaw)
  ) {
    return { ok: false, message: "answers must be an object of questionId to optionId." };
  }

  const answers: Record<string, string> = {};
  for (const [questionId, optionId] of Object.entries(answersRaw)) {
    if (typeof optionId !== "string" || optionId.length === 0) {
      return { ok: false, message: "Every answer must be an option id string." };
    }
    answers[questionId] = optionId;
  }

  const t = raw.timeSpentSeconds ?? 0;
  if (typeof t !== "number" || !Number.isFinite(t) || t < 0) {
    return { ok: false, message: "timeSpentSeconds must be a non-negative number." };
  }
  const timeSpentSeconds = Math.min(Math.floor(t), MAX_TIME_SPENT_SECONDS);

  return { ok: true, value: { answers, timeSpentSeconds } };
}

/** Keep only answers for questions that really belong to this session. */
export function filterAnswers(
  answers: Record<string, string>,
  validQuestionIds: string[]
): Record<string, string> {
  const valid = new Set(validQuestionIds);
  const out: Record<string, string> = {};
  for (const [q, o] of Object.entries(answers)) {
    if (valid.has(q)) out[q] = o;
  }
  return out;
}

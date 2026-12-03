# PACIFY course content

One JSON file per course (e.g. `BIO101.json`). Import with:

```bash
npm run content:import -- content/BIO101.json --dry-run
npm run content:import -- content/BIO101.json --yes
```

Flags:

| Flag | Meaning |
|------|---------|
| `--dry-run` | Validate and print counts; write nothing |
| `--archive-missing` | Set status ARCHIVED on topics/questions for this course that are absent from the file (never deletes) |
| `--yes` | Required to write to a remote Turso DB (local `file:` DBs write without it) |

## JSON shape

```json
{
  "course": { "code": "BIO101" },
  "source": "AI_GENERATED_PRACTICE",
  "topics": [
    {
      "slug": "cell-structure",
      "title": "The Cell",
      "order": 1,
      "description": "…",
      "estimatedMinutes": 15,
      "notes": "## Heading\n\nParagraph with **bold** and *italic*.\n\n- bullet\n1. numbered\n\n> Callout\n\n| A | B |\n|---|---|\n| 1 | 2 |\n\n---\n",
      "quiz": [
        {
          "key": "cell-structure-q01",
          "text": "Question text?",
          "options": ["Opt A", "Opt B", "Opt C", "Opt D"],
          "correct": 1,
          "explanation": "Why B is correct.",
          "difficulty": "EASY"
        }
      ]
    }
  ],
  "examPool": [
    {
      "key": "q001",
      "topicSlug": "cell-structure",
      "text": "Exam question?",
      "options": ["A", "B", "C", "D"],
      "correct": 0,
      "explanation": "…",
      "difficulty": "MEDIUM"
    }
  ],
  "exam": {
    "title": "BIO101 Mock Examination",
    "questionCount": 50,
    "durationMinutes": 30,
    "passingScore": 50,
    "maxAttempts": 0
  }
}
```

- `course.code` must already exist in the database.
- Topics match on `(course, slug)`. IDs are stable: `top_<code>_<slug>`, `q_<code>_<key>`, options `q_…_o0`…, materials `mat_<topicId>`.
- Quiz questions → `usage=PRACTICE`. Exam pool → `usage=EXAM`.
- `exam.maxAttempts` of `0` means unlimited.
- If `exam` is present, `examPool.length` must be ≥ `3 × questionCount` (150 for 50).

## Supported markdown (notes)

- `##` / `###` headings
- Paragraphs
- `**bold**` and `*italic*`
- Bullet (`- `) and numbered (`1. `) lists
- `> ` callouts
- Pipe tables
- `---` horizontal rules

**Not supported:** raw HTML, images, LaTeX. Write maths/chemistry in Unicode (`x²`, `√`, `≥`, `→`, `H₂O`, `π`, `Δ`).

## Validation rules

- Exactly 4 non-empty, distinct options; `correct` in range
- Explanation required
- No `A.` / `B.` style labels inside option text
- Unique question text per course (case-insensitive, quiz + examPool)
- Unique keys; every `examPool.topicSlug` must exist in `topics`
- Warn if a topic has fewer than 5 quiz questions

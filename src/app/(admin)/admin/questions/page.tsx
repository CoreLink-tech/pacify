import { getQuestionBankOverview } from "@/services/question-bank";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export const metadata = { title: "Question bank" };

const SOURCE_LABEL: Record<string, string> = {
  OFFICIAL_PAST_QUESTION: "Past questions",
  ADMIN_CREATED: "Admin created",
  AI_GENERATED_PRACTICE: "AI practice",
};

export default async function QuestionBankPage() {
  const q = await getQuestionBankOverview();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Question bank</h1>
        <p className="text-sm text-muted-foreground">
          Read-only overview of practice and exam-pool questions. Add or update content with npm run content:import (see content/README.md).
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Total questions", q.total],
          ["Published", q.status.PUBLISHED ?? 0],
          ["Drafts", q.status.DRAFT ?? 0],
          ["Archived", q.status.ARCHIVED ?? 0],
        ].map(([label, value]) => (
          <Card key={label as string}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {label}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-semibold tabular-nums">
                {(value as number).toLocaleString("en-NG")}
              </p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>By source</CardTitle>
            <CardDescription>Where the questions came from</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {Object.keys(SOURCE_LABEL).map((key) => (
                <li key={key} className="flex justify-between">
                  <span className="text-muted-foreground">{SOURCE_LABEL[key]}</span>
                  <span className="font-medium tabular-nums">{q.source[key] ?? 0}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By course</CardTitle>
            <CardDescription>Published versus total</CardDescription>
          </CardHeader>
          <CardContent>
            {q.perCourse.length === 0 ? (
              <p className="text-sm text-muted-foreground">No active courses yet.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {q.perCourse.map((c) => (
                  <li key={c.code} className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate">
                      <span className="mr-2 rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">
                        {c.code}
                      </span>
                      {c.title}
                    </span>
                    <span
                      className={`shrink-0 font-medium tabular-nums ${
                        c.published === 0 ? "text-amber-700" : ""
                      }`}
                    >
                      {c.published} · practice {c.practice} · exam pool {c.examPool}{c.poolWarning ? ` ⚠ need ≥${c.poolNeed}` : ""} / {c.total}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Most recent questions</CardTitle>
          <CardDescription>Latest 50</CardDescription>
        </CardHeader>
        <CardContent>
          {q.recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No questions yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">Question</th>
                    <th className="pb-2 pr-4 font-medium">Course</th>
                    <th className="pb-2 pr-4 font-medium">Difficulty</th>
                    <th className="pb-2 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {q.recent.map((r) => (
                    <tr key={r.id} className="border-b border-border/60 align-top last:border-0">
                      <td className="max-w-md py-2 pr-4">
                        <p className="line-clamp-2">{r.text}</p>
                        {r.topicTitle && (
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {r.topicTitle}
                          </p>
                        )}
                      </td>
                      <td className="py-2 pr-4 font-mono text-xs">{r.courseCode ?? "—"}</td>
                      <td className="py-2 pr-4 text-xs text-muted-foreground">
                        {r.difficulty ?? "—"}
                      </td>
                      <td className="py-2">
                        <Badge variant={r.status === "PUBLISHED" ? "default" : "secondary"}>
                          {r.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

import { eq, asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { topics, courses } from "@/database/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function TopicsPage() {
  const rows = await db
    .select({
      id: topics.id,
      title: topics.title,
      slug: topics.slug,
      order: topics.order,
      status: topics.status,
      courseCode: courses.code,
      courseTitle: courses.title,
    })
    .from(topics)
    .leftJoin(courses, eq(topics.courseId, courses.id))
    .orderBy(asc(courses.code), asc(topics.order));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Topics</h1>
        <p className="text-sm text-muted-foreground">
          Topics sit under courses and hold lecture summaries and practice questions.
          Full topic + content editor will expand in the content management phase.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">All topics</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {rows.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              No topics yet. Create courses first, then add topics under them.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Topic</th>
                    <th className="px-4 py-3 font-medium">Course</th>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((t) => (
                    <tr key={t.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-2.5 font-medium">{t.title}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {t.courseCode} — {t.courseTitle}
                      </td>
                      <td className="px-4 py-2.5">{t.order}</td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={
                            t.status === "PUBLISHED"
                              ? "success"
                              : t.status === "DRAFT"
                                ? "secondary"
                                : "muted"
                          }
                        >
                          {t.status}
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

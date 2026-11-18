import { listTopicsWithCourse } from "@/services/topics";
import { listCourses } from "@/services/courses";
import { TopicCreateForm, MaterialForm } from "@/components/admin/topic-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function TopicsAdminPage() {
  const [topicRows, courses] = await Promise.all([
    listTopicsWithCourse(),
    listCourses(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Topics</h1>
        <p className="text-sm text-muted-foreground">
          Create topics under courses, then publish lecture summaries for students.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">All topics</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {topicRows.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No topics yet. Create a course first, then add topics.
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
                      {topicRows.map((t) => (
                        <tr
                          key={t.id}
                          className="border-b border-border last:border-0"
                        >
                          <td className="px-4 py-2.5 font-medium">{t.title}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {t.courseCode}
                          </td>
                          <td className="px-4 py-2.5">{t.order}</td>
                          <td className="px-4 py-2.5">
                            <Badge
                              variant={
                                t.status === "PUBLISHED" ? "success" : "secondary"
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

        <div className="space-y-4">
          <TopicCreateForm
            courses={courses.map((c) => ({
              id: c.id,
              code: c.code,
              title: c.title,
            }))}
          />
          <MaterialForm
            topics={topicRows.map((t) => ({
              id: t.id,
              title: t.title,
              courseCode: t.courseCode,
            }))}
          />
        </div>
      </div>
    </div>
  );
}

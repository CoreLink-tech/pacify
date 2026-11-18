import { listCourses } from "@/services/courses";
import { listFaculties } from "@/services/faculties";
import { listDepartments } from "@/services/departments";
import { eq, asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { academicLevels } from "@/database/schema";
import { CourseCreateForm } from "@/components/admin/course-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function CoursesPage() {
  const [courses, faculties, departments, levels] = await Promise.all([
    listCourses(),
    listFaculties(),
    listDepartments(),
    db.select().from(academicLevels).orderBy(asc(academicLevels.order)),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Courses</h1>
        <p className="text-sm text-muted-foreground">
          Create and manage courses. Students only see courses relevant to their
          faculty, department and level.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">All courses</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {courses.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No courses yet. Create one using the form.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="px-4 py-3 font-medium">Code</th>
                        <th className="px-4 py-3 font-medium">Title</th>
                        <th className="px-4 py-3 font-medium">Department</th>
                        <th className="px-4 py-3 font-medium">Level</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courses.map((c) => (
                        <tr
                          key={c.id}
                          className="border-b border-border last:border-0"
                        >
                          <td className="px-4 py-2.5 font-medium">{c.code}</td>
                          <td className="px-4 py-2.5">{c.title}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {c.departmentName ?? "—"}
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {c.levelName ?? "—"}
                          </td>
                          <td className="px-4 py-2.5">
                            {c.isActive ? (
                              <Badge variant="success">Active</Badge>
                            ) : (
                              <Badge variant="secondary">Inactive</Badge>
                            )}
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

        <div>
          <CourseCreateForm
            faculties={faculties.map((f) => ({ id: f.id, name: f.name }))}
            departments={departments.map((d) => ({ id: d.id, name: d.name }))}
            levels={levels.map((l) => ({ id: l.id, name: l.name }))}
          />
        </div>
      </div>
    </div>
  );
}

import { eq, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { users, faculties, departments, academicLevels } from "@/database/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function StudentsPage() {
  const students = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      role: users.role,
      onboardingCompleted: users.onboardingCompleted,
      isActive: users.isActive,
      createdAt: users.createdAt,
      facultyName: faculties.name,
      departmentName: departments.name,
      levelName: academicLevels.name,
    })
    .from(users)
    .leftJoin(faculties, eq(users.facultyId, faculties.id))
    .leftJoin(departments, eq(users.departmentId, departments.id))
    .leftJoin(academicLevels, eq(users.levelId, academicLevels.id))
    .where(eq(users.role, "STUDENT"))
    .orderBy(desc(users.createdAt))
    .limit(100);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Students</h1>
        <p className="text-sm text-muted-foreground">
          Registered student accounts. Showing the most recent 100.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Students ({students.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {students.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              No students registered yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Email</th>
                    <th className="px-4 py-3 font-medium">Faculty</th>
                    <th className="px-4 py-3 font-medium">Department</th>
                    <th className="px-4 py-3 font-medium">Level</th>
                    <th className="px-4 py-3 font-medium">Onboarding</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-2.5 font-medium">
                        {[s.firstName, s.lastName].filter(Boolean).join(" ") || "—"}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {s.email}
                      </td>
                      <td className="px-4 py-2.5">{s.facultyName ?? "—"}</td>
                      <td className="px-4 py-2.5">{s.departmentName ?? "—"}</td>
                      <td className="px-4 py-2.5">{s.levelName ?? "—"}</td>
                      <td className="px-4 py-2.5">
                        {s.onboardingCompleted ? (
                          <Badge variant="success">Done</Badge>
                        ) : (
                          <Badge variant="warning">Pending</Badge>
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
  );
}

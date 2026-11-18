import { eq, asc, desc } from "drizzle-orm";
import { db } from "@/lib/db";
import { academicSessions, semesters } from "@/database/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function SessionsPage() {
  const sessions = await db
    .select()
    .from(academicSessions)
    .orderBy(desc(academicSessions.createdAt));

  const allSemesters = await db
    .select({
      id: semesters.id,
      name: semesters.name,
      code: semesters.code,
      isActive: semesters.isActive,
      priceNaira: semesters.priceNaira,
      sessionId: semesters.sessionId,
      sessionName: academicSessions.name,
    })
    .from(semesters)
    .leftJoin(academicSessions, eq(semesters.sessionId, academicSessions.id))
    .orderBy(desc(semesters.createdAt));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Sessions & semesters
        </h1>
        <p className="text-sm text-muted-foreground">
          Academic sessions contain semesters. Subscription entitlements are bound to a
          semester.
        </p>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Sessions</h2>
        <Card>
          <CardContent className="p-0">
            {sessions.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                No sessions yet. Run the seed script to create 2025/2026.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map((s) => (
                    <tr key={s.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-2.5 font-medium">{s.name}</td>
                      <td className="px-4 py-2.5">
                        {s.isActive ? (
                          <Badge variant="success">Active</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">Semesters</h2>
        <Card>
          <CardContent className="p-0">
            {allSemesters.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                No semesters yet.
              </p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Semester</th>
                    <th className="px-4 py-3 font-medium">Session</th>
                    <th className="px-4 py-3 font-medium">Price</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {allSemesters.map((s) => (
                    <tr key={s.id} className="border-b border-border last:border-0">
                      <td className="px-4 py-2.5 font-medium">{s.name}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {s.sessionName}
                      </td>
                      <td className="px-4 py-2.5">
                        ₦{s.priceNaira.toLocaleString("en-NG")}
                      </td>
                      <td className="px-4 py-2.5">
                        {s.isActive ? (
                          <Badge variant="success">Active</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

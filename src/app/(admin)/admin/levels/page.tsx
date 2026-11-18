import { eq, asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { academicLevels } from "@/database/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function LevelsPage() {
  const levels = await db
    .select()
    .from(academicLevels)
    .orderBy(asc(academicLevels.order));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Academic levels</h1>
        <p className="text-sm text-muted-foreground">
          Initial launch targets 100 Level only. Additional levels can be activated later.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Levels</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {levels.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">
              No levels found. Run the seed script to create 100 Level.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Code</th>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {levels.map((l) => (
                  <tr key={l.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-2.5 font-medium">{l.name}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{l.code}</td>
                    <td className="px-4 py-2.5">{l.order}</td>
                    <td className="px-4 py-2.5">
                      {l.isActive ? (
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
    </div>
  );
}

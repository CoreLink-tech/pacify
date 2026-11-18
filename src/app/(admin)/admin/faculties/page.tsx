import { listFaculties } from "@/services/faculties";
import { FacultyCreateForm } from "@/components/admin/faculty-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function FacultiesPage() {
  const faculties = await listFaculties();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Faculties</h1>
        <p className="text-sm text-muted-foreground">
          Manage the top-level academic units available on PACIFY.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">All faculties</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {faculties.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No faculties yet. Create one using the form.
                </p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th className="px-4 py-3 font-medium">Name</th>
                      <th className="px-4 py-3 font-medium">Code</th>
                      <th className="px-4 py-3 font-medium text-right">
                        Departments
                      </th>
                      <th className="px-4 py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {faculties.map((f) => (
                      <tr
                        key={f.id}
                        className="border-b border-border last:border-0"
                      >
                        <td className="px-4 py-2.5 font-medium">{f.name}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">
                          {f.code}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          {f.departmentCount}
                        </td>
                        <td className="px-4 py-2.5">
                          {f.isActive ? (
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

        <div>
          <FacultyCreateForm />
        </div>
      </div>
    </div>
  );
}

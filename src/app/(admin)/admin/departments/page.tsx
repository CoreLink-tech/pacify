import { listDepartments } from "@/services/departments";
import { listFaculties } from "@/services/faculties";
import { DepartmentCreateForm } from "@/components/admin/department-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function DepartmentsPage() {
  const [departments, faculties] = await Promise.all([
    listDepartments(),
    listFaculties(),
  ]);

  const facultyOptions = faculties.map((f) => ({ id: f.id, name: f.name }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Departments</h1>
        <p className="text-sm text-muted-foreground">
          Departments belong to a faculty and determine course visibility for students.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">All departments</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {departments.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No departments yet. Create one using the form.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="px-4 py-3 font-medium">Name</th>
                        <th className="px-4 py-3 font-medium">Code</th>
                        <th className="px-4 py-3 font-medium">Faculty</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {departments.map((d) => (
                        <tr
                          key={d.id}
                          className="border-b border-border last:border-0"
                        >
                          <td className="px-4 py-2.5 font-medium">{d.name}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {d.code}
                          </td>
                          <td className="px-4 py-2.5">{d.facultyName}</td>
                          <td className="px-4 py-2.5">
                            {d.isActive ? (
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
          <DepartmentCreateForm faculties={facultyOptions} />
        </div>
      </div>
    </div>
  );
}

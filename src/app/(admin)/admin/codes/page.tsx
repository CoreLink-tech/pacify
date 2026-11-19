import {
  listActivationCodes,
  getCodeStats,
  getActiveSemester,
} from "@/services/subscriptions";
import { GenerateCodesForm } from "@/components/admin/generate-codes-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function AdminCodesPage() {
  const [codes, stats, semester] = await Promise.all([
    listActivationCodes(150),
    getCodeStats(),
    getActiveSemester(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Activation codes</h1>
        <p className="text-sm text-muted-foreground">
          Generate and track semester activation codes (₦
          {semester?.priceNaira?.toLocaleString("en-NG") ?? "6,000"}).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total codes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{stats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Available
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{stats.available}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Redeemed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{stats.redeemed}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active subscriptions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-semibold">{stats.activeSubscriptions}</p>
          </CardContent>
        </Card>
      </div>

      {semester && (
        <p className="text-sm text-muted-foreground">
          Active semester:{" "}
          <span className="font-medium text-foreground">
            {semester.sessionName ? `${semester.sessionName} · ` : ""}
            {semester.name}
          </span>
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent codes</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {codes.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                  No codes yet. Generate a batch using the form.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-muted-foreground">
                        <th className="px-4 py-3 font-medium">Prefix</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">Semester</th>
                        <th className="px-4 py-3 font-medium">Redeemed by</th>
                      </tr>
                    </thead>
                    <tbody>
                      {codes.map((c) => (
                        <tr
                          key={c.id}
                          className="border-b border-border last:border-0"
                        >
                          <td className="px-4 py-2.5 font-mono text-xs">
                            {c.codePrefix}…
                          </td>
                          <td className="px-4 py-2.5">
                            <Badge
                              variant={
                                c.status === "AVAILABLE"
                                  ? "success"
                                  : c.status === "REDEEMED"
                                    ? "secondary"
                                    : "warning"
                              }
                            >
                              {c.status}
                            </Badge>
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {c.semesterName ?? "—"}
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground">
                            {c.redeemedByEmail ?? "—"}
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
          <GenerateCodesForm />
        </div>
      </div>
    </div>
  );
}

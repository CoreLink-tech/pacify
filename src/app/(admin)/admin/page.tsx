import Link from "next/link";
import {
  Users,
  CreditCard,
  BookOpen,
  FileQuestion,
  Building2,
  Layers,
  KeyRound,
  Calendar,
} from "lucide-react";
import { getAdminOverviewStats, getActiveSemester } from "@/services/admin-stats";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <p className="text-2xl font-semibold tracking-tight">{value}</p>
        {subtitle && (
          <p className="mt-1 text-xs text-muted-foreground">{subtitle}</p>
        )}
      </CardContent>
    </Card>
  );
}

export default async function AdminOverviewPage() {
  const [stats, activeSemester] = await Promise.all([
    getAdminOverviewStats(),
    getActiveSemester(),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Overview</h1>
          <p className="text-sm text-muted-foreground">
            Platform health and key metrics at a glance
          </p>
        </div>
        {activeSemester && (
          <div className="rounded-md border border-border bg-card px-3 py-1.5 text-sm">
            <span className="text-muted-foreground">Active: </span>
            <span className="font-medium">
              {(activeSemester as { session?: { name?: string } }).session?.name ??
                "Session"}{" "}
              · {activeSemester.name}
            </span>
            <span className="ml-2 text-muted-foreground">
              ₦{activeSemester.priceNaira.toLocaleString("en-NG")}
            </span>
          </div>
        )}
      </div>

      {/* Primary metrics */}
      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">
          Students & access
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Registered students"
            value={stats.students}
            icon={Users}
          />
          <StatCard
            title="Active subscriptions"
            value={stats.activeSubscriptions}
            subtitle={`${stats.inactiveSubscriptions} inactive`}
            icon={CreditCard}
          />
          <StatCard
            title="Codes generated"
            value={stats.codesGenerated}
            subtitle={`${stats.codesRedeemed} redeemed`}
            icon={KeyRound}
          />
          <StatCard
            title="Examinations"
            value={stats.examinations}
            icon={FileQuestion}
          />
        </div>
      </section>

      {/* Academic structure */}
      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">
          Academic structure
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Faculties" value={stats.faculties} icon={Building2} />
          <StatCard
            title="Departments"
            value={stats.departments}
            icon={Layers}
          />
          <StatCard title="Courses" value={stats.courses} icon={BookOpen} />
          <StatCard
            title="Published topics"
            value={stats.publishedTopics}
            subtitle={`${stats.questions} published questions`}
            icon={FileQuestion}
          />
        </div>
      </section>

      {/* Students by faculty */}
      {stats.studentsByFaculty.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-medium text-muted-foreground">
            Students by faculty
          </h2>
          <Card>
            <CardContent className="p-0">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Faculty</th>
                    <th className="px-4 py-3 font-medium text-right">Students</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.studentsByFaculty.map((row) => (
                    <tr
                      key={row.facultyId ?? "none"}
                      className="border-b border-border last:border-0"
                    >
                      <td className="px-4 py-2.5">
                        {row.facultyName ?? "Not assigned"}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium">
                        {row.count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Quick actions */}
      <section>
        <h2 className="mb-3 text-sm font-medium text-muted-foreground">
          Quick actions
        </h2>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/faculties">
            <Button variant="outline" size="sm">
              Manage faculties
            </Button>
          </Link>
          <Link href="/admin/courses">
            <Button variant="outline" size="sm">
              Manage courses
            </Button>
          </Link>
          <Link href="/admin/codes">
            <Button variant="outline" size="sm">
              Generate codes
            </Button>
          </Link>
          <Link href="/admin/sessions">
            <Button variant="outline" size="sm">
              Sessions & semesters
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}

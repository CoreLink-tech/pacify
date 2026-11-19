import { redirect } from "next/navigation";
import {
  Users,
  Wallet,
  TrendingUp,
  UserCheck,
  Activity,
  KeyRound,
  AlertTriangle,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { isSuperAdminRole } from "@/lib/auth/roles";
import type { UserRole } from "@/database/schema";
import { getCeoDashboard } from "@/services/ceo-stats";
import { BarChart, HorizontalBars } from "@/components/admin/charts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";

export const metadata = { title: "CEO dashboard" };

const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;
const pct = (n: number) => `${n.toFixed(1)}%`;
const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

function Kpi({
  title,
  value,
  hint,
  icon: Icon,
}: {
  title: string;
  value: string;
  hint?: string;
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
        <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export default async function CeoDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  // Admins and content managers can use /admin, but this page is owner-only.
  if (!isSuperAdminRole(user.role as UserRole)) redirect("/admin");

  const d = await getCeoDashboard();
  const { kpis } = d;

  const when = d.generatedAt.toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Lagos",
  });

  const gaps = d.contentHealth.filter((c) => c.questions === 0 || c.topics === 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">CEO dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Business health at a glance. Updated {when} (Lagos time).
        </p>
      </div>

      {/* Headline numbers */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Kpi
          title="Estimated revenue (all time)"
          value={naira(kpis.revenueTotal)}
          hint={`${kpis.codesRedeemed.toLocaleString("en-NG")} codes redeemed`}
          icon={Wallet}
        />
        <Kpi
          title="Revenue, last 30 days"
          value={naira(kpis.revenue30)}
          hint={`${naira(kpis.revenue7)} in the last 7 days`}
          icon={TrendingUp}
        />
        <Kpi
          title="Registered students"
          value={kpis.students.toLocaleString("en-NG")}
          hint={`+${kpis.newStudents7} this week, +${kpis.newStudents30} this month`}
          icon={Users}
        />
        <Kpi
          title="Active subscribers"
          value={kpis.activeSubscribers.toLocaleString("en-NG")}
          icon={UserCheck}
        />
        <Kpi
          title="Signup to paid conversion"
          value={pct(kpis.conversionRate)}
          hint="Students who have ever activated"
          icon={TrendingUp}
        />
        <Kpi
          title="Active learners, last 7 days"
          value={kpis.activeLearners7.toLocaleString("en-NG")}
          hint="Studied, practised or sat an exam"
          icon={Activity}
        />
      </section>

      {/* Trends */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>New students per day</CardTitle>
            <CardDescription>Last 30 days (UTC)</CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart
              data={d.signupsByDay}
              formatLabel={shortDate}
              formatValue={(n) => `${n} signup${n === 1 ? "" : "s"}`}
              ariaLabel="New student signups per day over the last 30 days"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Estimated revenue per week</CardTitle>
            <CardDescription>Last 8 weeks, by week starting Monday</CardDescription>
          </CardHeader>
          <CardContent>
            <BarChart
              data={d.revenueByWeek}
              formatLabel={shortDate}
              formatValue={naira}
              ariaLabel="Estimated revenue per week over the last 8 weeks"
            />
          </CardContent>
        </Card>
      </section>

      {/* Funnel + engagement */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Student funnel</CardTitle>
            <CardDescription>Where students drop off, out of everyone who signed up</CardDescription>
          </CardHeader>
          <CardContent>
            <HorizontalBars
              data={d.funnel}
              max={d.funnel[0]?.value}
              formatValue={(n) => {
                const base = d.funnel[0]?.value ?? 0;
                return base > 0
                  ? `${n.toLocaleString("en-NG")} (${Math.round((n / base) * 100)}%)`
                  : String(n);
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Learning activity</CardTitle>
            <CardDescription>Submitted attempts and average scores</CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-5 text-sm">
              <div>
                <dt className="text-muted-foreground">Practice sessions, 7 days</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums">
                  {d.engagement.practice7.toLocaleString("en-NG")}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Practice sessions, 30 days</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums">
                  {d.engagement.practice30.toLocaleString("en-NG")}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Avg practice score (30 days)</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums">
                  {pct(d.engagement.practiceAvg)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Mock exams, 7 days</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums">
                  {d.engagement.exams7.toLocaleString("en-NG")}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Mock exams, 30 days</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums">
                  {d.engagement.exams30.toLocaleString("en-NG")}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Avg exam score (30 days)</dt>
                <dd className="mt-0.5 text-xl font-semibold tabular-nums">
                  {pct(d.engagement.examsAvg)}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </section>

      {/* Codes + semesters */}
      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4" />
              Activation code stock
            </CardTitle>
            <CardDescription>
              Codes ready to sell versus already used
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              {[
                ["Available", d.codes.available],
                ["Redeemed", d.codes.redeemed],
                ["Revoked", d.codes.revoked],
                ["Expired", d.codes.expired],
              ].map(([label, value]) => (
                <div key={label as string}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="mt-0.5 text-xl font-semibold tabular-nums">
                    {(value as number).toLocaleString("en-NG")}
                  </dd>
                </div>
              ))}
            </dl>
            {d.codes.available < 20 && (
              <p className="mt-4 flex items-start gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                Only {d.codes.available} unused codes left. Generate more before you run out of stock to sell.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Revenue by semester</CardTitle>
            <CardDescription>Estimated from redeemed codes</CardDescription>
          </CardHeader>
          <CardContent>
            {d.revenueBySemester.length === 0 ? (
              <p className="text-sm text-muted-foreground">No codes redeemed yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="pb-2 font-medium">Semester</th>
                    <th className="pb-2 text-right font-medium">Price</th>
                    <th className="pb-2 text-right font-medium">Redeemed</th>
                    <th className="pb-2 text-right font-medium">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {d.revenueBySemester.map((r) => (
                    <tr key={r.semester} className="border-b border-border/60 last:border-0">
                      <td className="py-2">
                        {r.semester}
                        {r.isActive && (
                          <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium uppercase text-primary">
                            Active
                          </span>
                        )}
                      </td>
                      <td className="py-2 text-right tabular-nums">{naira(r.price)}</td>
                      <td className="py-2 text-right tabular-nums">{r.redeemed}</td>
                      <td className="py-2 text-right font-medium tabular-nums">{naira(r.revenue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </section>

      {/* Faculty breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Students by faculty</CardTitle>
          <CardDescription>Where your users are, and who is paying</CardDescription>
        </CardHeader>
        <CardContent>
          {d.byFaculty.length === 0 ? (
            <p className="text-sm text-muted-foreground">No students yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="pb-2 font-medium">Faculty</th>
                    <th className="pb-2 text-right font-medium">Students</th>
                    <th className="pb-2 text-right font-medium">Subscribed</th>
                    <th className="pb-2 text-right font-medium">Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {d.byFaculty.map((r) => (
                    <tr key={r.faculty} className="border-b border-border/60 last:border-0">
                      <td className="py-2">{r.faculty}</td>
                      <td className="py-2 text-right tabular-nums">{r.students}</td>
                      <td className="py-2 text-right tabular-nums">{r.subscribed}</td>
                      <td className="py-2 text-right tabular-nums">
                        {r.students > 0 ? pct((r.subscribed / r.students) * 100) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Content health */}
      <Card>
        <CardHeader>
          <CardTitle>Content health</CardTitle>
          <CardDescription>
            Published topics and questions per course.
            {gaps.length > 0
              ? ` ${gaps.length} course${gaps.length === 1 ? " has" : "s have"} gaps students will notice.`
              : " No gaps."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {d.contentHealth.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active courses yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="pb-2 font-medium">Course</th>
                    <th className="pb-2 text-right font-medium">Topics</th>
                    <th className="pb-2 text-right font-medium">Questions</th>
                    <th className="pb-2 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {d.contentHealth.map((c) => {
                    const missing =
                      c.topics === 0 && c.questions === 0
                        ? "Empty"
                        : c.topics === 0
                          ? "No topics"
                          : c.questions === 0
                            ? "No questions"
                            : null;
                    return (
                      <tr key={c.code} className="border-b border-border/60 last:border-0">
                        <td className="py-2">
                          <span className="mr-2 rounded bg-secondary px-1.5 py-0.5 font-mono text-xs">
                            {c.code}
                          </span>
                          {c.title}
                        </td>
                        <td className="py-2 text-right tabular-nums">{c.topics}</td>
                        <td className="py-2 text-right tabular-nums">{c.questions}</td>
                        <td className="py-2 text-right">
                          {missing ? (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">
                              {missing}
                            </span>
                          ) : (
                            <span className="text-xs text-success">OK</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent activations */}
      <Card>
        <CardHeader>
          <CardTitle>Latest activations</CardTitle>
          <CardDescription>Most recent codes redeemed</CardDescription>
        </CardHeader>
        <CardContent>
          {d.recentActivations.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing redeemed yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {d.recentActivations.map((a, i) => (
                <li key={i} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.who}</p>
                    <p className="text-xs text-muted-foreground">
                      {a.semester}
                      {a.at
                        ? ` · ${a.at.toLocaleDateString("en-NG", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                            timeZone: "Africa/Lagos",
                          })}`
                        : ""}
                    </p>
                  </div>
                  <span className="shrink-0 font-medium tabular-nums">{naira(a.price)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Revenue figures are estimates: each redeemed activation code is counted at its semester's price. They show codes redeemed, not payments received.
      </p>
    </div>
  );
}

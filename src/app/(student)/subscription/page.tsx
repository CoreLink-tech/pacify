import { redirect } from "next/navigation";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import {
  getActiveSemester,
  getUserSubscriptionForSemester,
} from "@/services/subscriptions";
import { RedeemForm } from "@/components/subscription/redeem-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function SubscriptionPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  const semester = await getActiveSemester();
  const entitled = await hasActiveSubscription(user.id);
  const sub =
    semester &&
    (await getUserSubscriptionForSemester(user.id, semester.id));

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Subscription</h1>
        <p className="text-sm text-muted-foreground">
          Semester access for PACIFY
        </p>
      </div>

      {semester && (
        <Card className="mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Current semester</CardTitle>
            <CardDescription>
              {semester.sessionName ? `${semester.sessionName} · ` : ""}
              {semester.name}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Price</span>
            <span className="text-lg font-semibold">
              ₦{semester.priceNaira.toLocaleString("en-NG")}
            </span>
          </CardContent>
        </Card>
      )}

      {entitled ? (
        <Card className="border-primary/30 bg-primary-subtle/40">
          <CardContent className="flex flex-col items-start gap-3 py-6">
            <div className="flex items-center gap-2 text-primary">
              <CheckCircle2 className="h-5 w-5" />
              <span className="font-semibold">Access active</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Your subscription for this semester is active. You can open courses,
              lecture summaries and practice questions.
            </p>
            {sub?.activatedAt && (
              <p className="text-xs text-muted-foreground">
                Activated{" "}
                {new Date(sub.activatedAt).toLocaleDateString("en-NG", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </p>
            )}
            <Link href="/courses">
              <Button size="sm">Go to courses</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Activate with a code</CardTitle>
            <CardDescription>
              Enter a one-time activation code issued by PACIFY. Access is tied to the
              current semester and cannot be transferred.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RedeemForm />
          </CardContent>
        </Card>
      )}

      {!semester && (
        <p className="mt-4 text-center text-sm text-muted-foreground">
          No active semester is configured yet. Please check back later.
        </p>
      )}
    </div>
  );
}

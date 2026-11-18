import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default async function SubscriptionPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
      <Card>
        <CardHeader>
          <CardTitle>Activate your semester access</CardTitle>
          <CardDescription>
            PACIFY costs ₦6,000 per semester. Enter a valid activation code issued by
            an administrator to unlock courses, practice questions and mock examinations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Activation code redemption will be fully implemented in the Subscriptions
            phase. Codes are unique, single-use, and bound to a specific semester.
          </p>
          <div className="rounded-md border border-dashed border-border bg-muted/40 px-4 py-8 text-center text-sm text-muted-foreground">
            Code entry form coming soon
          </div>
          <Button disabled className="w-full">
            Redeem code
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

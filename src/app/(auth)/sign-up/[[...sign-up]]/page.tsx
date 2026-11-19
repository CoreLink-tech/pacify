import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import Link from "next/link";

export default function SignUpPage() {
  const hasClerkKey = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

  if (!hasClerkKey) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="w-full max-w-md rounded-lg border border-border bg-card p-8 text-center shadow-sm">
          <h1 className="text-xl font-semibold">Sign up unavailable</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Clerk is not configured. Please set{" "}
            <code className="rounded bg-muted px-1">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code>{" "}
            in your environment variables.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block text-sm font-medium text-primary hover:underline"
          >
            ← Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-lg border border-border bg-card p-8 shadow-sm">
            <div className="mx-auto mb-6 h-8 w-32 animate-pulse rounded bg-muted" />
            <div className="space-y-4">
              <div className="h-10 w-full animate-pulse rounded bg-muted" />
              <div className="h-10 w-full animate-pulse rounded bg-muted" />
              <div className="h-10 w-full animate-pulse rounded bg-muted" />
            </div>
            <p className="mt-6 text-center text-xs text-muted-foreground">
              Loading sign-up…
            </p>
          </div>
        }
      >
        <SignUp
          path="/sign-up"
          routing="path"
          signInUrl="/sign-in"
          fallbackRedirectUrl="/onboarding"
          forceRedirectUrl="/onboarding"
          appearance={{
            elements: {
              rootBox: "mx-auto w-full max-w-[400px]",
              card: "shadow-md",
            },
          }}
        />
      </Suspense>
    </div>
  );
}

import { NextResponse } from "next/server";
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/api/webhooks(.*)",
  // Clerk auto-proxy path for *.vercel.app production domains
  "/__clerk(.*)",
]);

const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
const secretKey = process.env.CLERK_SECRET_KEY;
const clerkConfigured =
  Boolean(publishableKey) &&
  Boolean(secretKey) &&
  !String(publishableKey).includes("placeholder");

export default clerkConfigured
  ? clerkMiddleware(
      async (auth, request) => {
        if (!isPublicRoute(request)) {
          await auth.protect();
        }
      },
      {
        // Proxy the Clerk Frontend API through this app (/__clerk) when
        // NEXT_PUBLIC_CLERK_PROXY_URL is set. Needed on *.vercel.app, where a
        // clerk.* CNAME cannot be created. The same env var tells the browser
        // to use the proxy, so client and server always agree.
        frontendApiProxy: {
          enabled: Boolean(process.env.NEXT_PUBLIC_CLERK_PROXY_URL),
        },
      }
    )
  : function middleware() {
      return NextResponse.next();
    };

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
    // Always run for Clerk Frontend API proxy path (required for vercel.app)
    "/__clerk/(.*)",
  ],
};

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "PACIFY — Learn. Practise. Excel.",
    template: "%s | PACIFY",
  },
  description:
    "PACIFY is a dedicated academic learning and computer-based testing platform for DELSU students. Structured lecture summaries, topic practice, timed mock examinations and performance tracking.",
  keywords: [
    "PACIFY",
    "DELSU",
    "Delta State University",
    "CBT",
    "learning platform",
    "practice questions",
    "mock examination",
  ],
};

// Avoid static prerender failing when Clerk env is missing at build time
export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const publishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        {publishableKey ? (
          <ClerkProvider
            publishableKey={publishableKey}
            afterSignOutUrl="/"
            appearance={{
              // Required for Tailwind CSS v4 so Clerk styles are not overridden / blank
              cssLayerName: "clerk",
              variables: {
                colorPrimary: "#14532d",
                colorBackground: "#ffffff",
                colorForeground: "#0f172a",
                borderRadius: "0.5rem",
              },
            }}
          >
            {children}
          </ClerkProvider>
        ) : (
          children
        )}
      </body>
    </html>
  );
}

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { GraduationCap, LayoutDashboard, BookOpen, ClipboardCheck, CreditCard } from "lucide-react";

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-card">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <GraduationCap className="h-4 w-4" />
              </div>
              <span className="font-semibold tracking-tight">PACIFY</span>
            </Link>
            <nav className="hidden items-center gap-1 text-sm md:flex">
              <Link
                href="/dashboard"
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <Link
                href="/courses"
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <BookOpen className="h-4 w-4" />
                Courses
              </Link>
              <Link
                href="/practice"
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <ClipboardCheck className="h-4 w-4" />
                Practice
              </Link>
              <Link
                href="/subscription"
                className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <CreditCard className="h-4 w-4" />
                Subscription
              </Link>
            </nav>
          </div>
          <UserButton afterSignOutUrl="/" />
        </div>
      </header>
      <main className="flex-1 bg-background">{children}</main>
    </div>
  );
}

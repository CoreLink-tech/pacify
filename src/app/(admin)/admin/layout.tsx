import { redirect } from "next/navigation";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import {
  GraduationCap,
  LayoutDashboard,
  Building2,
  BookOpen,
  Layers,
  Calendar,
  Users,
  FileQuestion,
  CreditCard,
  Settings,
  ClipboardList,
  TrendingUp,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { isAdminRole } from "@/lib/auth/roles";
import type { UserRole } from "@/database/schema";
import { cn } from "@/lib/utils/cn";

const navItems = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/faculties", label: "Faculties", icon: Building2 },
  { href: "/admin/departments", label: "Departments", icon: Layers },
  { href: "/admin/levels", label: "Levels", icon: Layers },
  { href: "/admin/sessions", label: "Sessions & Semesters", icon: Calendar },
  { href: "/admin/courses", label: "Courses", icon: BookOpen },
  { href: "/admin/topics", label: "Topics", icon: ClipboardList },
  { href: "/admin/students", label: "Students", icon: Users },
  { href: "/admin/questions", label: "Question bank", icon: FileQuestion },
  { href: "/admin/codes", label: "Activation codes", icon: CreditCard },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  if (!isAdminRole(user.role as UserRole)) {
    redirect("/dashboard");
  }

  const displayName =
    [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;

  // The CEO dashboard is owner-only, so only SUPER_ADMIN sees the link.
  const items =
    user.role === "SUPER_ADMIN"
      ? [{ href: "/admin/ceo", label: "CEO dashboard", icon: TrendingUp }, ...navItems]
      : navItems;

  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden w-56 shrink-0 border-r border-border bg-card md:flex md:flex-col">
        <div className="flex h-14 items-center gap-2 border-b border-border px-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div>
            <span className="text-sm font-semibold tracking-tight">PACIFY</span>
            <span className="ml-1.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-primary">
              Admin
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-border p-3">
          <Link
            href="/dashboard"
            className="flex items-center gap-2 rounded-md px-2.5 py-2 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            ← Student view
          </Link>
        </div>
      </aside>

      {/* Main */}
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card px-4 sm:px-6">
          <div className="md:hidden">
            <Link href="/admin" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <GraduationCap className="h-4 w-4" />
              </div>
              <span className="font-semibold">PACIFY Admin</span>
            </Link>
          </div>
          <div className="hidden text-sm text-muted-foreground md:block">
            Signed in as <span className="font-medium text-foreground">{displayName}</span>
            <span className="ml-2 rounded bg-secondary px-1.5 py-0.5 text-xs">
              {user.role}
            </span>
          </div>
          <UserButton />
        </header>

        {/* Mobile nav */}
        <div className="flex gap-1 overflow-x-auto border-b border-border bg-card px-2 py-2 md:hidden">
          {items.slice(0, 6).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-md px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <main className="flex-1 overflow-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}

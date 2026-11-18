import Link from "next/link";
import {
  BookOpen,
  ClipboardCheck,
  Timer,
  TrendingUp,
  CheckCircle2,
  GraduationCap,
  Shield,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight">PACIFY</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <a href="#features" className="text-muted-foreground hover:text-foreground">Features</a>
            <a href="#how-it-works" className="text-muted-foreground hover:text-foreground">How it works</a>
            <a href="#pricing" className="text-muted-foreground hover:text-foreground">Pricing</a>
            <a href="#faq" className="text-muted-foreground hover:text-foreground">FAQ</a>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm">Create account</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="border-b border-border bg-card">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="mx-auto max-w-3xl text-center">
              <p className="mb-4 text-sm font-medium uppercase tracking-wider text-primary">
                For DELSU 100-level students
              </p>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                Learn. Practise. Excel.
              </h1>
              <p className="mt-6 text-lg leading-relaxed text-muted-foreground sm:text-xl">
                PACIFY is a focused academic platform built for Delta State University students.
                Structured lecture summaries, topic-based practice questions, timed mock examinations
                and clear performance tracking.
              </p>
              <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Link href="/sign-up">
                  <Button size="lg">
                    Get started
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </Button>
                </Link>
                <a href="#features">
                  <Button size="lg" variant="outline">Explore features</Button>
                </a>
              </div>
              <p className="mt-6 text-sm text-muted-foreground">
                ₦6,000 per semester · Activation code access
              </p>
            </div>
          </div>
        </section>

        <section id="features" className="border-b border-border bg-background py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">Everything you need to prepare</h2>
              <p className="mt-3 text-muted-foreground">
                A serious academic toolkit designed for university-level study and examination practice.
              </p>
            </div>
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-primary-subtle text-primary">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <CardTitle>Lecture summaries</CardTitle>
                  <CardDescription>
                    Clear, structured topic summaries with key concepts, definitions and examination points.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-primary-subtle text-primary">
                    <ClipboardCheck className="h-5 w-5" />
                  </div>
                  <CardTitle>Topic practice</CardTitle>
                  <CardDescription>
                    Practise questions organised by course and topic. Instant scoring with explanations.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-primary-subtle text-primary">
                    <Timer className="h-5 w-5" />
                  </div>
                  <CardTitle>Timed mock exams</CardTitle>
                  <CardDescription>
                    Formal examinations with server-side timers, automatic submission and detailed results.
                  </CardDescription>
                </CardHeader>
              </Card>
              <Card>
                <CardHeader>
                  <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-md bg-primary-subtle text-primary">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <CardTitle>Progress tracking</CardTitle>
                  <CardDescription>
                    See completed topics, CBT history, average scores and learning progress at a glance.
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-b border-border bg-card py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">How PACIFY works</h2>
            </div>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">1</div>
                <h3 className="text-lg font-semibold">Create your account</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Sign up with your email. Complete a short academic profile (faculty, department, level).
                </p>
              </div>
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">2</div>
                <h3 className="text-lg font-semibold">Activate your semester</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Redeem a semester activation code. Access is tied to the current academic semester.
                </p>
              </div>
              <div className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground">3</div>
                <h3 className="text-lg font-semibold">Study and practise</h3>
                <p className="mt-2 text-sm text-muted-foreground">
                  Open your courses, read summaries, take topic quizzes and sit timed mock examinations.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="border-b border-border bg-background py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">Simple semester pricing</h2>
              <p className="mt-3 text-muted-foreground">One clear price. Full access for the semester.</p>
            </div>
            <div className="mx-auto mt-10 max-w-md">
              <Card className="border-primary/20 shadow-md">
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl">Semester access</CardTitle>
                  <div className="mt-4">
                    <span className="text-4xl font-bold tracking-tight">₦6,000</span>
                    <span className="text-muted-foreground"> / semester</span>
                  </div>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3 text-sm">
                    {["All published courses for your department","Lecture summaries and key points","Unlimited topic practice questions","Timed mock examinations","Performance history and progress","Access for the full semester"].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/sign-up" className="mt-8 block">
                    <Button className="w-full" size="lg">Create account</Button>
                  </Link>
                  <p className="mt-4 text-center text-xs text-muted-foreground">
                    Access is activated with a valid semester code. Codes are issued by administrators.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section id="faq" className="border-b border-border bg-card py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <h2 className="text-center text-3xl font-bold tracking-tight">Frequently asked questions</h2>
            <div className="mt-10 space-y-6">
              {[
                { q: "Who is PACIFY for?", a: "PACIFY is built for 100-level students of Delta State University (DELSU), starting with the Faculty of Science and the Faculty of Basic Medical Sciences." },
                { q: "How do I get access?", a: "Create an account, complete your academic profile, then redeem a semester activation code. Codes are provided through the official PACIFY distribution channels." },
                { q: "Is PACIFY an official DELSU product?", a: "PACIFY is an independent academic support platform created for DELSU students. It is not an official university portal and does not replace official university systems." },
                { q: "What happens when a new semester starts?", a: "You keep your account and history. A new semester entitlement is required for the new semester. Previous results and progress remain available for review." },
                { q: "Can I use PACIFY on my phone?", a: "Yes. The platform is designed to work well on Android phones and other mobile devices commonly used by students." },
              ].map((item) => (
                <div key={item.q} className="rounded-lg border border-border bg-background p-5">
                  <h3 className="font-semibold">{item.q}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-primary py-14 text-primary-foreground">
          <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Ready to prepare with purpose?
            </h2>
            <p className="mt-3 text-primary-foreground/90">
              Join students using PACIFY to structure their study and practise effectively.
            </p>
            <Link href="/sign-up" className="mt-8 inline-block">
              <Button size="lg" variant="secondary" className="bg-white text-primary hover:bg-primary-subtle">
                Create your account
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card py-10">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <GraduationCap className="h-4 w-4" />
              </div>
              <span className="font-semibold">PACIFY</span>
            </div>
            <p className="text-center text-sm text-muted-foreground">
              Learn. Practise. Excel. · Built for DELSU students
            </p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Shield className="h-3.5 w-3.5" />
              <span>Secure authentication via Clerk</span>
            </div>
          </div>
          <p className="mt-6 text-center text-xs text-muted-foreground">
            PACIFY is an independent academic support platform and is not affiliated with or endorsed by
            Delta State University unless otherwise stated.
          </p>
        </div>
      </footer>
    </div>
  );
}

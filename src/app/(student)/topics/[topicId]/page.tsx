import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { after } from "next/server";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { getTopicForStudent, recordTopicAccess } from "@/services/learning";
import { MarkCompleteButton } from "@/components/learning/mark-complete-button";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Props = { params: Promise<{ topicId: string }> };

export default async function TopicPage({ params }: Props) {
  const { topicId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  // Entitlement and content load together. Nothing is rendered until the
  // entitlement check passes, so running them in parallel leaks nothing.
  const [entitled, data] = await Promise.all([
    hasActiveSubscription(user.id),
    getTopicForStudent(topicId, user.id),
  ]);
  if (!entitled) redirect("/subscription");
  if (!data) notFound();

  // Log the visit after the response is sent so it never delays the page.
  after(() => recordTopicAccess(user.id, topicId));

  const { topic, material, progress, prev, next } = data;
  const isCompleted = !!progress?.isCompleted;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        href={`/courses/${topic.courseId}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        {topic.courseCode} — {topic.courseTitle}
      </Link>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Badge variant="secondary" className="mb-2 font-mono text-xs">
            {topic.courseCode}
          </Badge>
          <h1 className="text-2xl font-semibold tracking-tight">{topic.title}</h1>
          {topic.description && (
            <p className="mt-2 text-sm text-muted-foreground">{topic.description}</p>
          )}
        </div>
        <MarkCompleteButton
          topicId={topic.id}
          courseId={topic.courseId}
          isCompleted={isCompleted}
        />
      </div>

      {/* Lecture material */}
      {material ? (
        <article className="prose-academic rounded-lg border border-border bg-card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2 border-b border-border pb-3">
            <BookOpen className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">{material.title}</span>
          </div>
          <div className="text-[15px] leading-relaxed text-slate-700">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              skipHtml
              components={{
                a: ({ href, children }) => {
                  const safe =
                    typeof href === "string" &&
                    (href.startsWith("http://") || href.startsWith("https://"));
                  if (!safe) return <span>{children}</span>;
                  return (
                    <a href={href} rel="noopener noreferrer" target="_blank">
                      {children}
                    </a>
                  );
                },
              }}
            >
              {material.content}
            </ReactMarkdown>
          </div>
        </article>
      ) : (
        <Card>
          <CardContent className="py-12 text-center">
            <BookOpen className="mx-auto h-8 w-8 text-muted-foreground/40" />
            <p className="mt-3 text-sm font-medium">Lecture summary not published yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Check back once the academic team publishes material for this topic.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Practice CTA */}
      <Card className="mt-6">
        <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium">Practice questions</p>
            <p className="text-sm text-muted-foreground">
              Test yourself on this topic with multiple-choice practice.
            </p>
          </div>
          <Link href={`/practice/${topic.id}`}>
            <Button size="sm">Start practice</Button>
          </Link>
        </CardContent>
      </Card>

      {/* Prev / Next */}
      <div className="mt-8 flex items-center justify-between gap-4 border-t border-border pt-6">
        {prev ? (
          <Link
            href={`/topics/${prev.id}`}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="line-clamp-1">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`/topics/${next.id}`}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <span className="line-clamp-1 text-right">{next.title}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}

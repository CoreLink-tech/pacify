import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { getTopicForStudent, recordTopicAccess } from "@/services/learning";
import { MarkCompleteButton } from "@/components/learning/mark-complete-button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type Props = { params: Promise<{ topicId: string }> };

export default async function TopicPage({ params }: Props) {
  const { topicId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  const entitled = await hasActiveSubscription(user.id);
  if (!entitled) redirect("/subscription");

  // Record access (fire-and-forget style; still await for consistency)
  await recordTopicAccess(user.id, topicId);

  const data = await getTopicForStudent(topicId, user.id);
  if (!data) notFound();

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
          {/* Content is stored as markdown/plain structured text — render safely as pre-wrapped text for now */}
          <div className="whitespace-pre-wrap text-[15px] leading-relaxed text-slate-700">
            {material.content}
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

      {/* Practice CTA placeholder */}
      <Card className="mt-6">
        <CardContent className="flex flex-col gap-3 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-medium">Practice questions</p>
            <p className="text-sm text-muted-foreground">
              Topic-based CBT practice will be available in the next phase.
            </p>
          </div>
          <ButtonDisabled />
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

function ButtonDisabled() {
  return (
    <button
      type="button"
      disabled
      className="inline-flex h-9 items-center justify-center rounded-md bg-secondary px-4 text-sm font-medium text-muted-foreground opacity-60"
    >
      Coming soon
    </button>
  );
}

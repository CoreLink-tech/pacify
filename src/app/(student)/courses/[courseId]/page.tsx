import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { CheckCircle2, Circle, ChevronRight, ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { getCourseWithTopics } from "@/services/learning";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Props = { params: Promise<{ courseId: string }> };

export default async function CourseDetailPage({ params }: Props) {
  const { courseId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  const entitled = await hasActiveSubscription(user.id);
  if (!entitled) redirect("/subscription");

  const data = await getCourseWithTopics(courseId, user.id);
  if (!data) notFound();

  const { course, topics, progress } = data;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <Link
        href="/courses"
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        All courses
      </Link>

      <div className="mb-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary" className="font-mono">
            {course.code}
          </Badge>
          {course.levelName && (
            <span className="text-xs text-muted-foreground">{course.levelName}</span>
          )}
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          {course.title}
        </h1>
        {course.description && (
          <p className="mt-2 text-sm text-muted-foreground">{course.description}</p>
        )}
      </div>

      {/* Progress */}
      <Card className="mb-6">
        <CardContent className="flex items-center justify-between py-4">
          <div>
            <p className="text-sm font-medium">Course progress</p>
            <p className="text-xs text-muted-foreground">
              {progress.completed} of {progress.total} topics completed
            </p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-semibold text-primary">{progress.percent}%</p>
          </div>
        </CardContent>
        <div className="h-1.5 w-full bg-secondary">
          <div
            className="h-full bg-primary transition-all"
            style={{ width: `${progress.percent}%` }}
          />
        </div>
      </Card>

      {/* Topics */}
      <h2 className="mb-3 text-sm font-medium text-muted-foreground">Topics</h2>

      {topics.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            No published topics yet for this course.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {topics.map((topic, index) => (
            <Link key={topic.id} href={`/topics/${topic.id}`}>
              <Card className="transition-shadow hover:shadow-sm">
                <CardContent className="flex items-center gap-3 py-3.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-medium text-muted-foreground">
                    {index + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-snug">{topic.title}</p>
                    {topic.estimatedMinutes != null && (
                      <p className="text-xs text-muted-foreground">
                        ~{topic.estimatedMinutes} min
                      </p>
                    )}
                  </div>
                  {topic.isCompleted ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-success" />
                  ) : (
                    <Circle className="h-5 w-5 shrink-0 text-muted-foreground/40" />
                  )}
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

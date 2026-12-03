import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/get-current-user";
import { hasActiveSubscription } from "@/lib/auth/subscription";
import { getPracticeQuestions, getTopicMeta } from "@/services/cbt";
import { PRACTICE_LIMIT } from "@/lib/mobile/practice";
import { PracticeEngine } from "@/components/cbt/practice-engine";

type Props = { params: Promise<{ topicId: string }> };

export default async function PracticePage({ params }: Props) {
  const { topicId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboardingCompleted) redirect("/onboarding");

  const entitled = await hasActiveSubscription(user.id);
  if (!entitled) redirect("/subscription");

  const [meta, questions] = await Promise.all([
    getTopicMeta(topicId),
    getPracticeQuestions(topicId, PRACTICE_LIMIT),
  ]);

  if (!meta) notFound();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <Link
        href={`/topics/${topicId}`}
        className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to topic
      </Link>

      <PracticeEngine
        topicId={topicId}
        courseId={meta.courseId}
        topicTitle={meta.title}
        courseCode={meta.courseCode}
        questions={questions}
      />
    </div>
  );
}

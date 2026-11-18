"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createTopicAction,
  createMaterialAction,
  type TopicActionState,
} from "@/app/(admin)/admin/actions/topics";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: TopicActionState = {};

type CourseOption = { id: string; code: string; title: string };
type TopicOption = { id: string; title: string; courseCode: string | null };

export function TopicCreateForm({ courses }: { courses: CourseOption[] }) {
  const [state, formAction, isPending] = useActionState(createTopicAction, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="space-y-3 rounded-lg border border-border bg-card p-4"
    >
      <h3 className="text-sm font-semibold">Add topic</h3>
      {state.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-md bg-primary-subtle px-3 py-2 text-sm text-primary">
          Topic created (draft). Add lecture material below to publish.
        </p>
      )}
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Course</label>
        <select
          name="courseId"
          required
          className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
        >
          <option value="">Select course…</option>
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} — {c.title}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Title</label>
        <Input name="title" required placeholder="Introduction to Cell Biology" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1.5">
          <label className="text-xs font-medium">Order</label>
          <Input name="order" type="number" min={0} defaultValue={0} />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium">Est. minutes</label>
          <Input name="estimatedMinutes" type="number" min={1} placeholder="15" />
        </div>
      </div>
      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Saving…" : "Create topic"}
      </Button>
    </form>
  );
}

export function MaterialForm({ topics }: { topics: TopicOption[] }) {
  const [state, formAction, isPending] = useActionState(createMaterialAction, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="space-y-3 rounded-lg border border-border bg-card p-4"
    >
      <h3 className="text-sm font-semibold">Publish lecture summary</h3>
      <p className="text-xs text-muted-foreground">
        Saves the material and publishes the topic so students can read it.
      </p>
      {state.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-md bg-primary-subtle px-3 py-2 text-sm text-primary">
          Material published.
        </p>
      )}
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Topic</label>
        <select
          name="topicId"
          required
          className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
        >
          <option value="">Select topic…</option>
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.courseCode} — {t.title}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Material title</label>
        <Input name="title" required placeholder="Lecture summary" />
      </div>
      <div className="space-y-1.5">
        <label className="text-xs font-medium">Content</label>
        <textarea
          name="content"
          required
          rows={8}
          placeholder="Paste structured lecture summary here (headings, definitions, key points)…"
          className="flex w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Publishing…" : "Publish material"}
      </Button>
    </form>
  );
}

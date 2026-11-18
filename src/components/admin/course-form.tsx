"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createCourseAction,
  type CourseActionState,
} from "@/app/(admin)/admin/actions/courses";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: CourseActionState = {};

type Option = { id: string; name: string };

export function CourseCreateForm({
  faculties,
  departments,
  levels,
}: {
  faculties: Option[];
  departments: Option[];
  levels: Option[];
}) {
  const [state, formAction, isPending] = useActionState(createCourseAction, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="space-y-4 rounded-lg border border-border bg-card p-4"
    >
      <h3 className="text-sm font-semibold">Add course</h3>

      {state.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-md bg-primary-subtle px-3 py-2 text-sm text-primary">
          Course created.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="code" className="text-xs font-medium">
            Course code
          </label>
          <Input id="code" name="code" required placeholder="BIO 101" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="creditUnits" className="text-xs font-medium">
            Credit units
          </label>
          <Input
            id="creditUnits"
            name="creditUnits"
            type="number"
            min={0}
            max={12}
            placeholder="3"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="title" className="text-xs font-medium">
          Title
        </label>
        <Input id="title" name="title" required placeholder="General Biology I" />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="description" className="text-xs font-medium">
          Description (optional)
        </label>
        <Input id="description" name="description" placeholder="Short description" />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label htmlFor="facultyId" className="text-xs font-medium">
            Faculty
          </label>
          <select
            id="facultyId"
            name="facultyId"
            className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
          >
            <option value="">—</option>
            {faculties.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="departmentId" className="text-xs font-medium">
            Department
          </label>
          <select
            id="departmentId"
            name="departmentId"
            className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
          >
            <option value="">—</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="levelId" className="text-xs font-medium">
            Level
          </label>
          <select
            id="levelId"
            name="levelId"
            className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm"
          >
            <option value="">—</option>
            {levels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Saving…" : "Create course"}
      </Button>
    </form>
  );
}

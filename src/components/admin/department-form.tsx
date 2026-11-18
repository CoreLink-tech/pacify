"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createDepartmentAction,
  type DeptActionState,
} from "@/app/(admin)/admin/actions/departments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: DeptActionState = {};

type FacultyOption = { id: string; name: string };

export function DepartmentCreateForm({ faculties }: { faculties: FacultyOption[] }) {
  const [state, formAction, isPending] = useActionState(
    createDepartmentAction,
    initial
  );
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
      <h3 className="text-sm font-semibold">Add department</h3>

      {state.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-md bg-primary-subtle px-3 py-2 text-sm text-primary">
          Department created.
        </p>
      )}

      <div className="space-y-1.5">
        <label htmlFor="facultyId" className="text-xs font-medium">
          Faculty
        </label>
        <select
          id="facultyId"
          name="facultyId"
          required
          className="flex h-10 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">Select faculty…</option>
          {faculties.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="name" className="text-xs font-medium">
            Name
          </label>
          <Input id="name" name="name" required placeholder="Computer Science" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="code" className="text-xs font-medium">
            Code
          </label>
          <Input id="code" name="code" required placeholder="CSC" maxLength={20} />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="description" className="text-xs font-medium">
          Description (optional)
        </label>
        <Input id="description" name="description" placeholder="Short description" />
      </div>

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Saving…" : "Create department"}
      </Button>
    </form>
  );
}

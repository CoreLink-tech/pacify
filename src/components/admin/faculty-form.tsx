"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createFacultyAction,
  type FacultyActionState,
} from "@/app/(admin)/admin/actions/faculties";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: FacultyActionState = {};

export function FacultyCreateForm() {
  const [state, formAction, isPending] = useActionState(
    createFacultyAction,
    initial
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="space-y-4 rounded-lg border border-border bg-card p-4"
    >
      <h3 className="text-sm font-semibold">Add faculty</h3>

      {state.error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-md bg-primary-subtle px-3 py-2 text-sm text-primary">
          Faculty created.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="name" className="text-xs font-medium">
            Name
          </label>
          <Input id="name" name="name" required placeholder="Faculty of Science" />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="code" className="text-xs font-medium">
            Code
          </label>
          <Input id="code" name="code" required placeholder="SCI" maxLength={20} />
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="description" className="text-xs font-medium">
          Description (optional)
        </label>
        <Input id="description" name="description" placeholder="Short description" />
      </div>
      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Saving…" : "Create faculty"}
      </Button>
    </form>
  );
}

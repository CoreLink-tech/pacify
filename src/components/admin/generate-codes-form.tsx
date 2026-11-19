"use client";

import { useActionState, useRef } from "react";
import {
  generateCodesAction,
  type GenerateCodesState,
} from "@/app/(admin)/admin/actions/codes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: GenerateCodesState = {};

export function GenerateCodesForm() {
  const [state, formAction, isPending] = useActionState(
    generateCodesAction,
    initial
  );
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <div className="space-y-4">
      <form
        ref={formRef}
        action={formAction}
        className="space-y-3 rounded-lg border border-border bg-card p-4"
      >
        <h3 className="text-sm font-semibold">Generate activation codes</h3>
        <p className="text-xs text-muted-foreground">
          Codes are shown once below. Only a secure hash is stored. Max 200 per batch.
        </p>

        {state.error && (
          <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-destructive">
            {state.error}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="quantity" className="text-xs font-medium">
              Quantity
            </label>
            <Input
              id="quantity"
              name="quantity"
              type="number"
              min={1}
              max={200}
              defaultValue={10}
              required
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="notes" className="text-xs font-medium">
              Notes (optional)
            </label>
            <Input id="notes" name="notes" placeholder="e.g. Batch for Science" />
          </div>
        </div>

        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? "Generating…" : "Generate codes"}
        </Button>
      </form>

      {state.success && state.codes && state.codes.length > 0 && (
        <div className="rounded-lg border border-primary/30 bg-primary-subtle/50 p-4">
          <p className="mb-2 text-sm font-semibold text-primary">
            Copy these codes now — they will not be shown again
          </p>
          {state.batchId && (
            <p className="mb-2 text-xs text-muted-foreground">
              Batch: {state.batchId}
            </p>
          )}
          <textarea
            readOnly
            className="h-40 w-full rounded-md border border-border bg-card p-3 font-mono text-xs"
            value={state.codes.join("\n")}
            onFocus={(e) => e.target.select()}
          />
          <p className="mt-2 text-xs text-muted-foreground">
            {state.codes.length} code(s) generated for the active semester.
          </p>
        </div>
      )}
    </div>
  );
}

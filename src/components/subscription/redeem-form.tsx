"use client";

import { useActionState } from "react";
import {
  redeemCodeAction,
  type RedeemState,
} from "@/app/(student)/subscription/actions/redeem";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const initial: RedeemState = {};

export function RedeemForm() {
  const [state, formAction, isPending] = useActionState(redeemCodeAction, initial);

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div className="rounded-md border border-destructive/30 bg-red-50 px-3 py-2 text-sm text-destructive">
          {state.error}
        </div>
      )}
      {state.success && (
        <div className="rounded-md border border-primary/20 bg-primary-subtle px-3 py-2 text-sm text-primary">
          Subscription activated. You now have full access for this semester.
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="code" className="text-sm font-medium">
          Activation code
        </label>
        <Input
          id="code"
          name="code"
          required
          placeholder="PACIFY-XXXX-XXXX"
          autoComplete="off"
          className="font-mono uppercase tracking-wide"
          disabled={isPending || state.success}
        />
        <p className="text-xs text-muted-foreground">
          Codes are single-use and valid for the current semester only.
        </p>
      </div>

      <Button
        type="submit"
        className="w-full"
        disabled={isPending || state.success}
      >
        {isPending ? "Redeeming…" : state.success ? "Activated" : "Redeem code"}
      </Button>
    </form>
  );
}

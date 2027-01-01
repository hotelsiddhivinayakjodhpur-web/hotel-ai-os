"use client";

import { useActionState } from "react";
import { runAgentAction, type RunState } from "@/app/actions";

export function RunAgentButton({ kind }: { kind: string }) {
  const [state, action, pending] = useActionState<RunState, FormData>(runAgentAction, {});
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="kind" value={kind} />
      <button type="submit" disabled={pending} className="whitespace-nowrap rounded-lg border border-brand/40 bg-brand/10 px-3 py-1.5 text-xs font-medium text-brand transition-colors hover:bg-brand/20 disabled:opacity-50">
        {pending ? "जाँच चल रही है…" : "अभी जाँचें"}
      </button>
      {state.error && <span role="alert" className="max-w-[220px] text-right text-[11px] text-crit">{state.error}</span>}
    </form>
  );
}

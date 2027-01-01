"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

const INPUT =
  "w-full rounded-lg border border-border bg-bg px-3 py-2.5 text-sm text-text outline-none transition-colors focus:border-brand/60";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  return (
    <form action={action} className="space-y-4">
      <div>
        <label htmlFor="email" className="mb-1 block text-xs font-medium text-muted">Email</label>
        <input id="email" name="email" type="email" autoComplete="username" required autoFocus className={INPUT} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-xs font-medium text-muted">Password</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={INPUT} />
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg border border-crit/30 bg-crit/10 px-3 py-2 text-xs font-medium text-crit">{state.error}</p>
      )}
      <button type="submit" disabled={pending} className="w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-bg transition-opacity hover:opacity-90 disabled:opacity-50">
        {pending ? "Login हो रहा है…" : "Login करें"}
      </button>
    </form>
  );
}

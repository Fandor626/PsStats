"use client";

import { useActionState, useState } from "react";
import { signIn } from "@/features/games/actions";
import { uk } from "@/i18n/uk";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, undefined);
  const [show, setShow] = useState(false);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label className="label" htmlFor="email">{uk.login.email}</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field" />
      </div>
      <div>
        <label className="label" htmlFor="password">{uk.login.password}</label>
        <div className="relative">
          <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" required className="field pr-24" />
          <button
            type="button"
            aria-pressed={show}
            onClick={() => setShow((v) => !v)}
            className="absolute right-1 top-1/2 min-h-9 -translate-y-1/2 rounded-field px-3 text-sm font-semibold text-accent"
          >
            {show ? uk.login.hide : uk.login.show}
          </button>
        </div>
      </div>
      {state?.error && <p role="alert" className="text-danger">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending} aria-busy={pending}>{uk.login.submit}</button>
    </form>
  );
}

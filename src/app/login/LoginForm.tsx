"use client";

import { useActionState } from "react";
import { signIn } from "@/features/games/actions";
import { uk } from "@/i18n/uk";

export function LoginForm() {
  const [state, action, pending] = useActionState(signIn, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div>
        <label className="label" htmlFor="email">{uk.login.email}</label>
        <input id="email" name="email" type="email" autoComplete="username" required className="field" />
      </div>
      <div>
        <label className="label" htmlFor="password">{uk.login.password}</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="field" />
      </div>
      {state?.error && <p role="alert" className="text-danger">{state.error}</p>}
      <button className="btn btn-primary" disabled={pending}>{uk.login.submit}</button>
    </form>
  );
}

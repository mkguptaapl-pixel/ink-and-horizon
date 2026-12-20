"use client";

import { useActionState } from "react";
import { signInAction } from "@/app/auth/actions";

const initialState: import("@/app/auth/actions").AuthActionState = {};

export function AuthForm({ nextPath }: { nextPath: string }) {
  const [state, action, pending] = useActionState(signInAction, initialState);

  return (
    <form className="orvania-auth-form" action={action}>
      <input type="hidden" name="next" value={nextPath} />
      <label htmlFor="orvania-auth-email">Email address</label>
      <input
        id="orvania-auth-email"
        name="email"
        type="email"
        autoComplete="username"
        maxLength={254}
        required
        placeholder="you@example.com"
      />
      <label htmlFor="orvania-auth-password">Password</label>
      <input
        id="orvania-auth-password"
        name="password"
        type="password"
        autoComplete="current-password"
        maxLength={256}
        required
        placeholder="Your password"
      />
      {state.error && <p className="author-form-error" role="alert">{state.error}</p>}
      <button className="button button-dark author-create-button" type="submit" disabled={pending}>
        {pending ? "Signing in…" : "Sign in securely"}
      </button>
      <p className="orvania-auth-footnote">
        ORVANIA author access is invitation-based. If you do not have an account, contact the publishing team.
      </p>
    </form>
  );
}

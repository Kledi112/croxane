"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  loginAction,
  signupAction,
  type ActionResult,
} from "@/lib/actions/auth";

const initialState: ActionResult | null = null;

export function LoginForm({ callbackUrl = "/home" }: { callbackUrl?: string }) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} className="ls-auth-form">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <label className="ls-auth-field">
        <span className="ls-auth-label">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="ls-auth-input"
        />
      </label>
      <label className="ls-auth-field">
        <span className="ls-auth-label">Password</span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="ls-auth-input"
        />
      </label>
      {state && !state.ok ? (
        <p className="ls-auth-error">{state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="landing-btn landing-btn-accent ls-auth-submit"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="ls-auth-switch">
        No account?{" "}
        <Link href="/signup">Create one</Link>
      </p>
    </form>
  );
}

export function SignupForm({
  from = "",
  code = "",
  next = "",
}: {
  from?: string;
  code?: string;
  next?: string;
}) {
  const [state, formAction, pending] = useActionState(
    signupAction,
    initialState,
  );

  return (
    <form action={formAction} className="ls-auth-form">
      <input type="hidden" name="from" value={from} />
      <input type="hidden" name="next" value={next} />
      <label className="ls-auth-field">
        <span className="ls-auth-label">Display name</span>
        <input
          name="displayName"
          type="text"
          required
          autoComplete="name"
          className="ls-auth-input"
        />
      </label>
      <label className="ls-auth-field">
        <span className="ls-auth-label">Username</span>
        <input
          name="username"
          type="text"
          required
          autoComplete="username"
          pattern="[a-zA-Z0-9_]+"
          className="ls-auth-input"
        />
        <span className="ls-auth-hint">
          Your public profile will be croxane.com/username
        </span>
      </label>
      <label className="ls-auth-field">
        <span className="ls-auth-label">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          className="ls-auth-input"
        />
      </label>
      <label className="ls-auth-field">
        <span className="ls-auth-label">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className="ls-auth-input"
        />
      </label>
      <label className="ls-auth-field">
        <span className="ls-auth-label">Invite code</span>
        <input
          name="inviteCode"
          type="text"
          defaultValue={code}
          autoComplete="off"
          className="ls-auth-input"
        />
        <span className="ls-auth-hint">
          {from
            ? `Invited by @${from}. A code is on the link if they sent one.`
            : "Required once the cohort is invite-only."}
        </span>
      </label>
      {state && !state.ok ? (
        <p className="ls-auth-error">{state.error}</p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="landing-btn landing-btn-accent ls-auth-submit"
      >
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="ls-auth-switch">
        Already have an account?{" "}
        <Link href="/login">Sign in</Link>
      </p>
    </form>
  );
}

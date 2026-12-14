"use client";
import { useActionState } from "react";
import Link from "next/link";
import type { FormState } from "@/app/actions";

export default function AuthForm({
  mode,
  action,
}: {
  mode: "signup" | "login";
  action: (s: FormState, f: FormData) => Promise<FormState>;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  const su = mode === "signup";
  return (
    <form action={run} className="card">
      {su && (
        <>
          <label htmlFor="bizName">Business name</label>
          <input id="bizName" name="bizName" autoComplete="organization" placeholder="e.g. Reyes Plumbing" defaultValue={state?.bizName} />
        </>
      )}
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" required defaultValue={state?.email} />
      <label htmlFor="password">Password</label>
      <input
        id="password"
        name="password"
        type="password"
        minLength={8}
        autoComplete={su ? "new-password" : "current-password"}
        required
      />
      {su && <p className="note">At least 8 characters.</p>}
      {state?.error && (
        <p className="err" role="alert">
          {state.error}
        </p>
      )}
      <div className="btns">
        <button className="go" type="submit" disabled={pending} style={{ width: "100%" }}>
          {pending ? "One moment…" : su ? "Start free trial" : "Log in"}
        </button>
      </div>
      <p className="note" style={{ textAlign: "center", marginTop: 14 }}>
        {su ? (
          <>
            Already have an account? <Link href="/login">Log in</Link>
          </>
        ) : (
          <>
            New here? <Link href="/signup">Start a free trial</Link>
          </>
        )}
      </p>
    </form>
  );
}

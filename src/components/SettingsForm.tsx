"use client";
import { useActionState } from "react";
import Link from "next/link";
import { saveSettings } from "@/app/actions";

type V = {
  bizName: string;
  bizContact: string;
  laborRate: number;
  markupPct: number;
  taxPct: number;
  currency: string;
  terms: string;
  followDays: number;
  validDays: number;
};

export default function SettingsForm({ v, welcome }: { v: V; welcome: boolean }) {
  const [state, run, pending] = useActionState(saveSettings, undefined);
  return (
    <form action={run} className="card" style={{ marginTop: 16 }}>
      <div className="row">
        <div>
          <label htmlFor="bizName">Business name</label>
          <input id="bizName" name="bizName" defaultValue={v.bizName} />
        </div>
        <div>
          <label htmlFor="bizContact">Phone / email on quotes</label>
          <input id="bizContact" name="bizContact" defaultValue={v.bizContact} placeholder="(555) 010-2030 · you@example.com" />
        </div>
      </div>
      <div className="row">
        <div>
          <label htmlFor="laborRate">Labour rate per hour</label>
          <input id="laborRate" name="laborRate" type="number" min={0} step="any" defaultValue={v.laborRate} required />
        </div>
        <div>
          <label htmlFor="markupPct">Materials markup %</label>
          <input id="markupPct" name="markupPct" type="number" min={0} step="any" defaultValue={v.markupPct} required />
        </div>
        <div>
          <label htmlFor="taxPct">Default tax %</label>
          <input id="taxPct" name="taxPct" type="number" min={0} max={50} step="any" defaultValue={v.taxPct} required />
        </div>
        <div>
          <label htmlFor="currency">Currency symbol</label>
          <input id="currency" name="currency" maxLength={4} defaultValue={v.currency} required />
        </div>
      </div>
      <label htmlFor="terms">Terms printed on every quote</label>
      <textarea id="terms" name="terms" defaultValue={v.terms} style={{ minHeight: 90 }} />
      <div className="row">
        <div>
          <label htmlFor="followDays">Remind me to follow up after (days)</label>
          <input id="followDays" name="followDays" type="number" min={1} max={60} defaultValue={v.followDays} required />
        </div>
        <div>
          <label htmlFor="validDays">Quotes valid for (days)</label>
          <input id="validDays" name="validDays" type="number" min={1} max={365} defaultValue={v.validDays} required />
        </div>
      </div>
      <div className="btns" style={{ alignItems: "center" }}>
        <button className="pri" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        {welcome && state?.ok && (
          <Link href="/app" className="btn go">
            Write your first quote →
          </Link>
        )}
        {state?.error && (
          <span className="err" role="alert">
            {state.error}
          </span>
        )}
        {state?.ok && (
          <span className="ok" role="status">
            {state.ok}
          </span>
        )}
      </div>
    </form>
  );
}

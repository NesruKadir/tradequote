"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { addDays, fmtDate, money, totals, type Item } from "@/lib/quote";
import { downloadBlob, pdfName, quotePdf } from "@/lib/pdf";

type Q = {
  id: string;
  number: number;
  customerName: string;
  customerContact: string;
  address: string;
  description: string;
  scope: string;
  notes: string;
  items: Item[];
  taxPct: number;
  currency: string;
  status: string;
  sentAt: string | null;
  viewedAt: string | null;
  acceptedName: string | null;
  publicUrl: string;
};
type Biz = { bizName: string; bizContact: string; terms: string; validDays: number; laborRate: number; followDays: number };
// An emptied number box is kept as NaN so it shows blank while typing; clean() turns it into 0.
const num = (v: string) => (v === "" ? NaN : Number(v));
const show = (n: number) => (Number.isNaN(n) ? "" : n);
const clean = (items: Item[]): Item[] => items.map((i) => ({ ...i, qty: i.qty || 0, price: i.price || 0 }));

type Editable = Pick<Q, "customerName" | "customerContact" | "address" | "description" | "scope" | "notes" | "items" | "taxPct">;

// Minimal typing for the browser's speech recognition (Chrome, Edge, Safari).
type SR = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
};

export default function QuoteEditor({ quote, biz }: { quote: Q; biz: Biz }) {
  const router = useRouter();
  const [q, setQ] = useState(quote);
  const [save, setSave] = useState<"saved" | "saving" | "unsaved" | "error">("saved");
  const [draftState, setDraftState] = useState<{ busy?: boolean; msg?: string; err?: boolean }>({});
  const [actMsg, setActMsg] = useState<{ text: string; err?: boolean } | null>(null);
  const [listening, setListening] = useState(false);
  const [canDictate, setCanDictate] = useState(false);
  const recRef = useRef<SR | null>(null);
  const pending = useRef<Partial<Editable>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    const body = pending.current.items ? { ...pending.current, items: clean(pending.current.items) } : pending.current;
    if (!Object.keys(body).length) return true;
    pending.current = {};
    setSave("saving");
    try {
      const r = await fetch(`/api/quotes/${q.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Save failed");
      setSave(Object.keys(pending.current).length ? "unsaved" : "saved");
      return true;
    } catch (e) {
      pending.current = { ...body, ...pending.current };
      setSave("error");
      setActMsg({ text: (e as Error).message, err: true });
      return false;
    }
  }, [q.id]);

  const update = useCallback(
    (patch: Partial<Editable>) => {
      setQ((cur) => ({ ...cur, ...patch }));
      pending.current = { ...pending.current, ...patch };
      setSave("unsaved");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 700);
    },
    [flush],
  );

  useEffect(() => {
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    setCanDictate(!!(W.SpeechRecognition || W.webkitSpeechRecognition));
    const warn = (e: BeforeUnloadEvent) => {
      if (Object.keys(pending.current).length) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  function toggleMic() {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = navigator.language || "en-US";
    rec.onresult = (e) => {
      let add = "";
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) add += e.results[i][0].transcript;
      if (add) setQ((cur) => {
        const description = (cur.description ? cur.description.trimEnd() + " " : "") + add.trim();
        pending.current = { ...pending.current, description };
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(flush, 700);
        return { ...cur, description };
      });
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    rec.start();
    setListening(true);
  }

  async function draft() {
    if (q.description.trim().length < 5) {
      setDraftState({ msg: "Write a line or two about the job first.", err: true });
      return;
    }
    if (q.items.length && !confirmReplace) {
      setConfirmReplace(true);
      return;
    }
    setConfirmReplace(false);
    setDraftState({ busy: true, msg: "Working out labour and materials…" });
    try {
      const r = await fetch("/api/ai/draft", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ description: q.description }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Couldn't draft this one.");
      update({ scope: j.scope, notes: j.notes, items: j.items });
      setDraftState({ msg: "Draft ready. Check prices against your suppliers before sending." });
    } catch (e) {
      setDraftState({ msg: (e as Error).message, err: true });
    }
  }
  const [confirmReplace, setConfirmReplace] = useState(false);

  const setItem = (i: number, patch: Partial<Item>) => update({ items: q.items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
  const t = totals(q.items, q.taxPct);
  const cur = q.currency;

  async function markSent() {
    if (!q.customerName.trim()) {
      setActMsg({ text: "Add the customer's name first.", err: true });
      document.getElementById("cName")?.focus();
      return false;
    }
    if (!(await flush())) return false;
    if (q.status !== "draft") return true;
    const r = await fetch(`/api/quotes/${q.id}/action`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "send" }) });
    if (!r.ok) {
      setActMsg({ text: (await r.json().catch(() => ({}))).error || "Couldn't mark it as sent.", err: true });
      return false;
    }
    const now = new Date().toISOString();
    setQ((c) => ({ ...c, status: "sent", sentAt: now }));
    router.refresh();
    return true;
  }

  async function copy(text: string, ok: string) {
    try {
      await navigator.clipboard.writeText(text);
      setActMsg({ text: ok });
    } catch {
      setActMsg({ text: "Your browser blocked copying. Select the link below and copy it by hand.", err: true });
    }
  }

  async function sendLink() {
    if (!(await markSent())) return;
    await copy(
      `Hi ${q.customerName.split(" ")[0]}, here's your quote from ${biz.bizName || "us"}: ${q.publicUrl}`,
      `Message with the link copied. Paste it into a text or email to ${q.customerName}. We'll remind you to follow up on ${fmtDate(addDays(new Date(), biz.followDays))}.`,
    );
  }

  async function pdf() {
    if (!q.customerName.trim()) {
      setActMsg({ text: "Add the customer's name first.", err: true });
      return;
    }
    await flush();
    const blob = await quotePdf({ ...q, ...biz, items: clean(q.items) });
    downloadBlob(blob, pdfName(q.number, q.customerName));
    setActMsg({ text: q.status === "draft" ? "PDF downloaded. Press “Mark as sent” once you've sent it, so we can remind you to follow up." : "PDF downloaded." });
  }

  const status =
    q.status === "draft" ? "Draft" : q.status === "sent" ? `Sent ${fmtDate(q.sentAt)}` : q.status === "won" ? "Won" : "Lost";

  return (
    <div className="editor">
      <section>
        <p className="note" style={{ marginTop: 0 }}>
          <Link href="/app">← All quotes</Link>
        </p>
        <h1 style={{ fontSize: 34 }}>Quote #{q.number}</h1>
        <p className="note">
          <span className={`tag${q.status === "won" ? " won" : q.status === "lost" ? " lost" : ""}`}>{status}</span>
          {q.viewedAt && <span className="tag view">Customer viewed {fmtDate(q.viewedAt)}</span>}
          {q.acceptedName && <span className="tag won">Accepted by {q.acceptedName}</span>}
          <span aria-live="polite">{save === "saving" ? "Saving…" : save === "unsaved" ? "Unsaved changes" : save === "error" ? "Not saved" : "All changes saved"}</span>
        </p>

        <h2 style={{ marginTop: 20 }}>The customer</h2>
        <div className="row">
          <div>
            <label htmlFor="cName">Name</label>
            <input id="cName" value={q.customerName} onChange={(e) => update({ customerName: e.target.value })} autoComplete="off" />
          </div>
          <div>
            <label htmlFor="cContact">Phone or email</label>
            <input id="cContact" value={q.customerContact} onChange={(e) => update({ customerContact: e.target.value })} autoComplete="off" />
          </div>
        </div>
        <label htmlFor="cAddr">Job address</label>
        <input id="cAddr" value={q.address} onChange={(e) => update({ address: e.target.value })} autoComplete="off" />

        <h2 style={{ marginTop: 24 }}>The job</h2>
        <label htmlFor="desc">Describe it like you would on the phone</label>
        <div style={{ position: "relative" }}>
          <textarea
            id="desc"
            value={q.description}
            onChange={(e) => update({ description: e.target.value })}
            placeholder="Swap 40 gal gas water heater for a 50 gal, new expansion tank, haul away the old one. About 4 hours, 2 of us."
          />
          {canDictate && (
            <button
              type="button"
              onClick={toggleMic}
              aria-pressed={listening}
              style={{ position: "absolute", right: 8, bottom: 10, minHeight: 38, ...(listening ? { background: "var(--or)", borderColor: "var(--or)", color: "var(--orink)" } : {}) }}
            >
              {listening ? "Stop" : "Speak"}
            </button>
          )}
        </div>
        <div className="btns">
          <button type="button" className="go" onClick={draft} disabled={draftState.busy}>
            {draftState.busy ? "Drafting…" : confirmReplace ? "Replace current lines?" : "Draft quote with AI"}
          </button>
          {confirmReplace && (
            <button type="button" onClick={() => setConfirmReplace(false)}>
              Keep my lines
            </button>
          )}
        </div>
        {draftState.msg && (
          <p className={draftState.err ? "err" : "note"} role="status">
            {draftState.msg}
          </p>
        )}
        <p className="note">Your rate: {money(biz.laborRate, cur)}/hour. Change it under Business.</p>
      </section>

      <section>
        <div className="card" style={{ boxShadow: "0 6px 24px rgb(16 34 58 / .08)" }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, borderBottom: "3px solid var(--sky)", paddingBottom: 12, marginBottom: 12 }}>
            <div>
              <h3 style={{ fontSize: 22 }}>{biz.bizName || <Link href="/app/settings">Add your business name</Link>}</h3>
              <div className="note" style={{ margin: 0 }}>
                {biz.bizContact}
              </div>
            </div>
            <div className="note" style={{ margin: 0, textAlign: "end" }}>
              <b>Quote #{q.number}</b>
              <br />
              Valid until {fmtDate(addDays(q.sentAt ? new Date(q.sentAt) : new Date(), biz.validDays))}
            </div>
          </div>
          <label htmlFor="scope" style={{ marginTop: 0 }}>
            Scope of work
          </label>
          <textarea id="scope" value={q.scope} onChange={(e) => update({ scope: e.target.value })} style={{ minHeight: 80 }} />

          <div className="scroll" style={{ marginTop: 14 }}>
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th className="hide-sm">Type</th>
                  <th style={{ textAlign: "end" }}>Qty</th>
                  <th style={{ textAlign: "end" }}>Price</th>
                  <th style={{ textAlign: "end" }}>Total</th>
                  <th>
                    <span className="hide-sm">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {q.items.map((it, i) => (
                  <tr key={i}>
                    <td style={{ minWidth: 150 }}>
                      <input aria-label={`Item ${i + 1}`} value={it.desc} onChange={(e) => setItem(i, { desc: e.target.value })} style={{ padding: "6px 8px" }} />
                    </td>
                    <td className="hide-sm">
                      <select aria-label="Type" value={it.type} onChange={(e) => setItem(i, { type: e.target.value as Item["type"] })} style={{ padding: "6px 4px", minWidth: 104 }}>
                        <option value="labour">labour</option>
                        <option value="materials">materials</option>
                        <option value="other">other</option>
                      </select>
                    </td>
                    <td style={{ width: 76 }}>
                      <input aria-label="Quantity" type="number" step="any" min={0} value={show(it.qty)} onChange={(e) => setItem(i, { qty: num(e.target.value) })} style={{ padding: "6px 8px", textAlign: "end" }} />
                    </td>
                    <td style={{ width: 104 }}>
                      <input aria-label="Unit price" type="number" step="any" value={show(it.price)} onChange={(e) => setItem(i, { price: num(e.target.value) })} style={{ padding: "6px 8px", textAlign: "end" }} />
                    </td>
                    <td style={{ textAlign: "end", whiteSpace: "nowrap" }}>{money((it.qty || 0) * (it.price || 0), cur)}</td>
                    <td>
                      <button type="button" aria-label={`Remove ${it.desc || "line"}`} onClick={() => update({ items: q.items.filter((_, j) => j !== i) })} style={{ border: 0, background: "none", color: "var(--muted)", minHeight: 36 }}>
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="btns">
            <button type="button" onClick={() => update({ items: [...q.items, { desc: "", type: "labour", qty: 1, price: biz.laborRate }] })}>
              Add line
            </button>
          </div>
          <div style={{ display: "grid", justifyContent: "end", marginTop: 12, gap: 2 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 32 }}>
              <span>Subtotal</span>
              <span>{money(t.sub, cur)}</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 32, alignItems: "center" }}>
              <label htmlFor="tax" style={{ margin: 0, fontWeight: 400 }}>
                Tax %
              </label>
              <input id="tax" type="number" step="0.1" min={0} max={50} value={q.taxPct} onChange={(e) => update({ taxPct: Math.min(50, Math.max(0, Number(e.target.value) || 0)) })} style={{ width: 80, padding: "4px 8px", textAlign: "end" }} />
            </div>
            {q.taxPct > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", gap: 32 }}>
                <span>Tax</span>
                <span>{money(t.tax, cur)}</span>
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "space-between", gap: 32, font: "700 26px Outfit,sans-serif", borderTop: "3px solid var(--or)", marginTop: 6, paddingTop: 6 }}>
              <span>Total</span>
              <span>{money(t.total, cur)}</span>
            </div>
          </div>
          <label htmlFor="notes">Notes and assumptions</label>
          <textarea id="notes" value={q.notes} onChange={(e) => update({ notes: e.target.value })} style={{ minHeight: 80 }} />
          <p className="note">Your standard terms are added at the bottom automatically.</p>
        </div>

        <div className="btns">
          <button type="button" className="pri" onClick={sendLink}>
            Copy link to send
          </button>
          <button type="button" onClick={pdf}>
            Download PDF
          </button>
          {q.status === "draft" && (
            <button type="button" onClick={async () => (await markSent()) && setActMsg({ text: `Marked as sent. We'll remind you to follow up on ${fmtDate(addDays(new Date(), biz.followDays))}.` })}>
              Mark as sent
            </button>
          )}
          {q.status !== "draft" && (
            <a className="btn" href={q.publicUrl} target="_blank" rel="noopener">
              Preview customer view
            </a>
          )}
        </div>
        {actMsg && (
          <p className={actMsg.err ? "err" : "ok"} role="status">
            {actMsg.text}
          </p>
        )}
        {q.status !== "draft" && (
          <p className="note" style={{ wordBreak: "break-all" }}>
            Customer link: {q.publicUrl}
          </p>
        )}
      </section>
    </div>
  );
}

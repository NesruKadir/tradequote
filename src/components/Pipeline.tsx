"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { fmtDate } from "@/lib/quote";

export type Row = {
  id: string;
  number: number;
  customer: string;
  status: string;
  total: string;
  totalN: number;
  sentAt: string | null;
  due: string | null;
  overdueDays: number | null;
  followups: number;
  viewedAt: string | null;
  acceptedName: string | null;
  updatedAt: string;
};

const FILTERS = [
  ["open", "Open"],
  ["due", "Follow up"],
  ["draft", "Drafts"],
  ["won", "Won"],
  ["lost", "Lost"],
  ["all", "All"],
] as const;
type F = (typeof FILTERS)[number][0];

async function post(url: string, body?: unknown, method = "POST") {
  const r = await fetch(url, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "Something went wrong");
  return j;
}

export default function Pipeline({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const hasDue = rows.some((r) => r.status === "sent" && (r.overdueDays ?? -1) >= 0);
  const [filter, setFilter] = useState<F>(hasDue ? "due" : "open");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<Record<string, string>>({});
  const [err, setErr] = useState("");
  const [armed, setArmed] = useState<string | null>(null);

  const list = useMemo(() => {
    let l = rows;
    if (filter === "open") l = rows.filter((r) => r.status === "sent");
    else if (filter === "due") l = rows.filter((r) => r.status === "sent" && (r.overdueDays ?? -1) >= 0);
    else if (filter !== "all") l = rows.filter((r) => r.status === filter);
    return [...l].sort((a, b) => (b.overdueDays ?? -999) - (a.overdueDays ?? -999) || b.number - a.number);
  }, [rows, filter]);

  async function act(id: string, action: string) {
    setBusy(id + action);
    setErr("");
    try {
      if (action === "delete") {
        if (armed !== id) {
          setArmed(id);
          setTimeout(() => setArmed((a) => (a === id ? null : a)), 3000);
          return;
        }
        await post(`/api/quotes/${id}`, undefined, "DELETE");
      } else await post(`/api/quotes/${id}/action`, { action });
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function followUp(id: string) {
    setBusy(id + "fu");
    setErr("");
    try {
      const j = await post(`/api/quotes/${id}/followup`);
      setMsg((m) => ({ ...m, [id]: j.text }));
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function copyAndMark(id: string) {
    try {
      await navigator.clipboard.writeText(msg[id]);
    } catch {
      /* the text stays visible to copy by hand */
    }
    await act(id, "followed_up");
    setMsg((m) => {
      const { [id]: _, ...rest } = m;
      return rest;
    });
  }

  return (
    <section>
      <div className="btns" role="group" aria-label="Filter quotes" style={{ marginBottom: 12 }}>
        {FILTERS.map(([k, l]) => (
          <button
            key={k}
            type="button"
            aria-pressed={filter === k}
            onClick={() => setFilter(k)}
            style={filter === k ? { background: "var(--ink)", color: "var(--bg)", borderColor: "var(--ink)" } : undefined}
          >
            {l}
          </button>
        ))}
      </div>
      {err && (
        <p className="err" role="alert">
          {err}
        </p>
      )}
      {list.length === 0 ? (
        <div className="empty card">
          {rows.length ? "Nothing here." : "No quotes yet. Press “New quote” to write your first one — it takes about a minute."}
        </div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {list.map((r) => {
            const due = r.status === "sent" && (r.overdueDays ?? -1) >= 0;
            return (
              <article
                key={r.id}
                className="card"
                style={{ padding: "14px 16px", ...(due ? { borderColor: "var(--or)", borderWidth: 2.5 } : {}) }}
              >
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: "4px 12px" }}>
                  <div>
                    <h3>
                      <Link href={`/app/quotes/${r.id}`} style={{ textDecoration: "none" }}>
                        {r.customer || "Unnamed customer"}
                      </Link>
                    </h3>
                    <div className="note" style={{ margin: 0 }}>
                      #{r.number}
                      {r.sentAt ? ` · sent ${fmtDate(r.sentAt)}` : ` · draft, edited ${fmtDate(r.updatedAt)}`}
                      {r.followups ? ` · followed up ${r.followups}×` : ""}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      {r.status === "won" && <span className="tag won">Won{r.acceptedName ? ` · accepted by ${r.acceptedName}` : ""}</span>}
                      {r.status === "lost" && <span className="tag lost">Lost</span>}
                      {r.status === "draft" && <span className="tag">Draft</span>}
                      {r.status === "sent" &&
                        (due ? (
                          <span className="tag due">Follow up {r.overdueDays! > 0 ? `· ${r.overdueDays}d late` : "today"}</span>
                        ) : (
                          <span className="tag">Follow up {fmtDate(r.due)}</span>
                        ))}
                      {r.viewedAt && r.status === "sent" && <span className="tag view">Viewed {fmtDate(r.viewedAt)}</span>}
                    </div>
                  </div>
                  <div style={{ font: "700 20px Outfit,sans-serif", textAlign: "end" }}>{r.total}</div>
                </div>
                <div className="btns" style={{ marginTop: 10 }}>
                  {r.status === "sent" && (
                    <>
                      <button type="button" className={due ? "go" : ""} disabled={!!busy} onClick={() => followUp(r.id)}>
                        {busy === r.id + "fu" ? "Writing…" : "Draft follow-up"}
                      </button>
                      <button type="button" disabled={!!busy} onClick={() => act(r.id, "won")}>
                        Won
                      </button>
                      <button type="button" disabled={!!busy} onClick={() => act(r.id, "lost")}>
                        Lost
                      </button>
                    </>
                  )}
                  {(r.status === "won" || r.status === "lost") && (
                    <button type="button" disabled={!!busy} onClick={() => act(r.id, "reopen")}>
                      Reopen
                    </button>
                  )}
                  <Link className="btn" href={`/app/quotes/${r.id}`}>
                    Open
                  </Link>
                  <button type="button" disabled={!!busy} onClick={() => act(r.id, "delete")}>
                    {armed === r.id ? "Tap again to delete" : "Delete"}
                  </button>
                </div>
                {msg[r.id] && (
                  <div style={{ background: "var(--soft)", borderRadius: 8, padding: "10px 12px", marginTop: 10 }}>
                    <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{msg[r.id]}</p>
                    <div className="btns">
                      <button type="button" className="go" disabled={!!busy} onClick={() => copyAndMark(r.id)}>
                        Copy & mark followed up
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { hasAccess } from "@/lib/billing";
import { db } from "@/lib/db";
import { followUpDue, money, totals, type Item } from "@/lib/quote";
import { newQuote } from "../actions";
import Pipeline, { type Row } from "@/components/Pipeline";

export const metadata = { title: "Quotes" };

export default async function Dashboard() {
  const user = await requireUser();
  if (!hasAccess(user)) redirect("/app/billing");
  const quotes = await db.quote.findMany({ where: { userId: user.id }, orderBy: { number: "desc" }, take: 500 });
  const now = new Date();
  const rows: Row[] = quotes.map((q) => {
    const due = followUpDue(q, user.followDays);
    return {
      id: q.id,
      number: q.number,
      customer: q.customerName,
      status: q.status,
      total: money(totals(q.items as Item[], q.taxPct).total, q.currency),
      totalN: totals(q.items as Item[], q.taxPct).total,
      sentAt: q.sentAt?.toISOString() ?? null,
      due: due?.toISOString() ?? null,
      overdueDays: due ? Math.floor((now.getTime() - due.getTime()) / 864e5) : null,
      followups: q.followups,
      viewedAt: q.viewedAt?.toISOString() ?? null,
      acceptedName: q.acceptedName,
      updatedAt: q.updatedAt.toISOString(),
    };
  });
  const open = rows.filter((r) => r.status === "sent");
  const dueNow = open.filter((r) => (r.overdueDays ?? -1) >= 0);
  const won = rows.filter((r) => r.status === "won").length;
  const closed = won + rows.filter((r) => r.status === "lost").length;
  const stats = [
    [money(open.reduce((s, r) => s + r.totalN, 0), user.currency), `waiting on ${open.length} quote${open.length === 1 ? "" : "s"}`, false],
    [String(dueNow.length), "need a follow-up", dueNow.length > 0],
    [closed ? `${Math.round((won / closed) * 100)}%` : "n/a", "win rate", false],
  ] as const;

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "end", gap: 16, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 36 }}>Your quotes</h1>
          <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginTop: 14 }}>
            {stats.map(([b, s, hot]) => (
              <div key={s}>
                <b
                  style={{
                    display: "inline-block",
                    font: "700 30px/1 Outfit,sans-serif",
                    ...(hot ? { background: "var(--or)", color: "var(--orink)", padding: "2px 8px", borderRadius: 6 } : {}),
                  }}
                >
                  {b}
                </b>
                <div className="note" style={{ margin: 0 }}>
                  {s}
                </div>
              </div>
            ))}
          </div>
        </div>
        <form action={newQuote}>
          <button className="go" type="submit" style={{ fontSize: 17, minHeight: 52, padding: "0 22px" }}>
            New quote
          </button>
        </form>
      </div>
      <Pipeline rows={rows} />
    </>
  );
}

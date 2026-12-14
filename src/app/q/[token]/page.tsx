import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { addDays, fmtDate, money, totals, type Item } from "@/lib/quote";
import PublicQuoteActions from "@/components/PublicQuoteActions";

export const metadata: Metadata = { title: "Your quote", robots: { index: false, follow: false } };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const q = await db.quote.findUnique({ where: { publicToken: token }, include: { user: true } });
  if (!q || q.status === "draft") notFound();
  const viewer = await getUser();
  if (!q.viewedAt && viewer?.id !== q.userId) {
    await db.quote.update({ where: { id: q.id }, data: { viewedAt: new Date() } });
  }
  const b = q.user;
  const items = q.items as Item[];
  const t = totals(items, q.taxPct);
  const sent = q.sentAt ?? q.createdAt;
  const validUntil = addDays(sent, b.validDays);
  const expired = validUntil < new Date() && !q.acceptedAt;

  return (
    <>
      <header style={{ background: "var(--bar)", color: "var(--ink)", borderBottom: "3px solid var(--or)" }}>
        <div className="wrap" style={{ padding: "22px 16px", display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "end" }}>
          <div>
            <h1 style={{ fontSize: 32 }}>{b.bizName || "Quote"}</h1>
            {b.bizContact && <p style={{ margin: "6px 0 0" }}>{b.bizContact}</p>}
          </div>
          <div>
            <b style={{ font: "700 20px Outfit,sans-serif" }}>Quote #{q.number}</b>
            <div style={{ fontSize: 14 }}>
              {fmtDate(sent)} · valid until {fmtDate(validUntil)}
            </div>
          </div>
        </div>
      </header>
      <main className="wrap" style={{ maxWidth: 860, paddingTop: 24 }}>
        <p className="note" style={{ marginTop: 0 }}>
          Prepared for
        </p>
        <p style={{ margin: "0 0 18px", fontSize: 18 }}>
          <b>{q.customerName}</b>
          {q.address && <><br /><span className="note">{q.address}</span></>}
        </p>
        {q.scope && (
          <>
            <h2>Scope of work</h2>
            <p style={{ whiteSpace: "pre-wrap", marginTop: 0 }}>{q.scope}</p>
          </>
        )}
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th style={{ textAlign: "end" }}>Qty</th>
                <th style={{ textAlign: "end" }}>Price</th>
                <th style={{ textAlign: "end" }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i, k) => (
                <tr key={k}>
                  <td style={{ padding: "8px 4px" }}>{i.desc}</td>
                  <td style={{ textAlign: "end" }}>{i.qty}</td>
                  <td style={{ textAlign: "end", whiteSpace: "nowrap" }}>{money(i.price, q.currency)}</td>
                  <td style={{ textAlign: "end", whiteSpace: "nowrap" }}>{money(i.qty * i.price, q.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: "grid", justifyContent: "end", marginTop: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 40 }}>
            <span>Subtotal</span>
            <span>{money(t.sub, q.currency)}</span>
          </div>
          {q.taxPct > 0 && (
            <div style={{ display: "flex", justifyContent: "space-between", gap: 40 }}>
              <span>Tax {q.taxPct}%</span>
              <span>{money(t.tax, q.currency)}</span>
            </div>
          )}
          <div style={{ display: "flex", justifyContent: "space-between", gap: 40, font: "700 30px Outfit,sans-serif", borderTop: "3px solid var(--or)", marginTop: 6, paddingTop: 6 }}>
            <span>Total</span>
            <span>{money(t.total, q.currency)}</span>
          </div>
        </div>
        {q.notes && (
          <>
            <h2 style={{ marginTop: 28 }}>Notes</h2>
            <p style={{ whiteSpace: "pre-wrap", marginTop: 0 }}>{q.notes}</p>
          </>
        )}
        {b.terms && (
          <>
            <h2 style={{ marginTop: 20 }}>Terms</h2>
            <p style={{ whiteSpace: "pre-wrap", marginTop: 0 }}>{b.terms}</p>
          </>
        )}
        <PublicQuoteActions
          token={token}
          accepted={q.acceptedAt ? { name: q.acceptedName ?? "", at: fmtDate(q.acceptedAt) } : null}
          closed={q.status === "lost"}
          expired={expired}
          contact={b.bizContact}
          pdf={{
            number: q.number,
            customerName: q.customerName,
            customerContact: q.customerContact,
            address: q.address,
            scope: q.scope,
            notes: q.notes,
            items,
            taxPct: q.taxPct,
            currency: q.currency,
            sentAt: sent.toISOString(),
            bizName: b.bizName,
            bizContact: b.bizContact,
            terms: b.terms,
            validDays: b.validDays,
          }}
        />
        <p className="note" style={{ marginTop: 40 }}>Sent with TradeQuote</p>
      </main>
    </>
  );
}

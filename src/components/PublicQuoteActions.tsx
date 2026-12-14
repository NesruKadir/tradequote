"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { downloadBlob, pdfName, quotePdf, type PdfQuote } from "@/lib/pdf";

export default function PublicQuoteActions({
  token,
  accepted,
  closed,
  expired,
  contact,
  pdf,
}: {
  token: string;
  accepted: { name: string; at: string } | null;
  closed: boolean;
  expired: boolean;
  contact: string;
  pdf: PdfQuote;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function accept(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const r = await fetch(`/api/public/${token}/accept`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Something went wrong. Please try again.");
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const pdfBtn = (
    <button type="button" onClick={async () => downloadBlob(await quotePdf(pdf), pdfName(pdf.number, pdf.customerName))}>
      Download PDF
    </button>
  );

  return (
    <section className="card" style={{ marginTop: 28, borderColor: accepted ? "var(--good)" : "var(--or)", borderWidth: 2.5 }}>
      {accepted ? (
        <>
          <h2 className="ok" style={{ marginBottom: 6 }}>
            Accepted by {accepted.name} on {accepted.at}
          </h2>
          <p style={{ margin: 0 }}>Thank you! {contact ? `We'll be in touch to schedule. Questions: ${contact}` : "We'll be in touch to schedule."}</p>
          <div className="btns">{pdfBtn}</div>
        </>
      ) : closed ? (
        <>
          <h2>This quote is closed</h2>
          <p style={{ margin: 0 }}>{contact ? `Contact ${contact} for an updated quote.` : "Contact the business for an updated quote."}</p>
          <div className="btns">{pdfBtn}</div>
        </>
      ) : (
        <form onSubmit={accept}>
          <h2>Happy to go ahead?</h2>
          {expired && <p className="note">This quote is past its valid-until date. You can still accept it; prices may be re-confirmed.</p>}
          <label htmlFor="accName">Type your full name to accept this quote</label>
          <input id="accName" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required minLength={2} />
          {err && (
            <p className="err" role="alert">
              {err}
            </p>
          )}
          <div className="btns">
            <button className="go" type="submit" disabled={busy}>
              {busy ? "Accepting…" : "Accept quote"}
            </button>
            {pdfBtn}
          </div>
          {contact && <p className="note">Questions? {contact}</p>}
        </form>
      )}
    </section>
  );
}

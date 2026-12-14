import Link from "next/link";
import PublicBar from "@/components/PublicBar";
import { getUser } from "@/lib/auth";
import { PRICE_LABEL, TRIAL_DAYS } from "@/lib/billing";

const STEPS = [
  ["Say the job", "“Swap 40 gal water heater for a 50, new expansion tank, haul the old one. 4 hours, 2 of us.” Type it, or dictate it in the van."],
  ["Get the quote", "Labour at your rate, materials with your markup, a plain-English scope and the small print. Edit anything."],
  ["Send a link", "The customer opens a clean quote on their phone and taps Accept. You see when they've viewed it."],
  ["Follow up on time", "Quotes nobody answered get flagged after a few days, with a friendly text ready to copy."],
];

const SAMPLE = [
  ["Labour — remove and install water heater", "8 h", "$680.00"],
  ["50 gal gas water heater", "1", "$1,140.00"],
  ["Expansion tank", "1", "$96.00"],
  ["Fittings and consumables", "1", "$85.00"],
  ["Haul away and disposal", "1", "$60.00"],
];

export default async function Home() {
  const user = await getUser();
  return (
    <>
      <PublicBar loggedIn={!!user} />
      <section style={{ background: "var(--sky)", color: "var(--skyink)" }}>
        <div
          className="wrap"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,380px),1fr))",
            gap: 32,
            padding: "40px 16px 56px",
            alignItems: "center",
          }}
        >
          <div>
            <h1>Quote the job before you leave the driveway.</h1>
            <p style={{ fontSize: 19, maxWidth: "34ch", margin: "16px 0 24px" }}>
              Describe the work in plain words. Get an itemised, professional quote in a minute, send it as a link, and
              get told exactly when to follow up.
            </p>
            <div className="btns">
              <Link href={user ? "/app" : "/signup"} className="btn go" style={{ fontSize: 17, minHeight: 52, padding: "0 24px" }}>
                {user ? "Open the app" : `Try it free for ${TRIAL_DAYS} days`}
              </Link>
            </div>
            <p style={{ fontSize: 14, marginTop: 10 }}>No card needed. Then {PRICE_LABEL}, cancel any time.</p>
          </div>
          <div className="card" aria-label="Example quote" style={{ boxShadow: "0 18px 50px rgb(16 34 58 / .25)", color: "var(--ink)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, borderBottom: "3px solid var(--sky)", paddingBottom: 10, marginBottom: 10, flexWrap: "wrap" }}>
              <h3 style={{ fontSize: 20 }}>Quote #1042</h3>
              <span className="tag view">Viewed 2 h ago</span>
            </div>
            <p className="note" style={{ marginTop: 0 }}>
              Replace the existing 40 gal gas water heater with a new 50 gal unit, add an expansion tank, and remove the old heater.
            </p>
            <table>
              <tbody>
                {SAMPLE.map(([d, q, t]) => (
                  <tr key={d}>
                    <td>{d}</td>
                    <td style={{ textAlign: "end", color: "var(--muted)" }}>{q}</td>
                    <td style={{ textAlign: "end", whiteSpace: "nowrap" }}>{t}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ display: "flex", justifyContent: "space-between", font: "700 26px Outfit,sans-serif", borderTop: "3px solid var(--or)", marginTop: 10, paddingTop: 8 }}>
              <span>Total</span>
              <span>$2,061.00</span>
            </div>
            <p className="note">Example only.</p>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ padding: "48px 16px" }}>
        <h2 style={{ fontSize: 32 }}>Paperwork shouldn&apos;t eat your evenings</h2>
        <ol style={{ listStyle: "none", padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,240px),1fr))", gap: 16, margin: "24px 0 0" }}>
          {STEPS.map(([t, d], i) => (
            <li key={t} className="card" style={{ borderTop: `5px solid ${i === 3 ? "var(--or)" : "var(--sky)"}` }}>
              <h3>{t}</h3>
              <p style={{ margin: "8px 0 0" }}>{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section style={{ background: "var(--ink)", color: "var(--bg)" }}>
        <div className="wrap" style={{ padding: "48px 16px", display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h2 style={{ fontSize: 32 }}>One plan. {PRICE_LABEL}.</h2>
            <p style={{ margin: 0, fontSize: 17, maxWidth: "52ch" }}>
              Unlimited quotes, AI drafting, PDF and link sharing, follow-up reminders. Free for {TRIAL_DAYS} days, no card to start.
            </p>
          </div>
          <Link href={user ? "/app" : "/signup"} className="btn go" style={{ fontSize: 17, minHeight: 52, padding: "0 24px" }}>
            {user ? "Open the app" : "Start free trial"}
          </Link>
        </div>
      </section>
      <footer className="wrap note" style={{ padding: "20px 16px 32px" }}>
        © {new Date().getFullYear()} TradeQuote
      </footer>
    </>
  );
}

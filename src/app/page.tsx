import Link from "next/link";
import PublicBar from "@/components/PublicBar";
import { getUser } from "@/lib/auth";
import { PRICE_LABEL, TRIAL_DAYS } from "@/lib/billing";

// The example: what a plumber types, and the quote it becomes.
const TYPED = "swap 40 gal gas heater for a 50, add expansion tank, haul old one away. 4 hrs, 2 of us";

const LINES = [
  ["Labour", "8 h", "$680.00"],
  ["50 gal gas water heater", "1", "$1,140.00"],
  ["Expansion tank", "1", "$96.00"],
  ["Fittings", "1", "$85.00"],
  ["Haul away old heater", "1", "$60.00"],
];

const FACTS = ["Customer taps Accept on their phone", "Tells you who to chase", "Works with your rates"];

export default async function Home() {
  const user = await getUser();
  const start = user ? "/app" : "/signup";
  return (
    <>
      <PublicBar loggedIn={!!user} />

      <section style={{ background: "var(--bar)" }}>
        <div
          className="wrap"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,400px),1fr))",
            gap: 40,
            padding: "56px 16px 64px",
            alignItems: "center",
          }}
        >
          <div>
            <h1 style={{ fontSize: "clamp(40px,7vw,68px)", lineHeight: 1 }}>
              Quote the job
              <br />
              <span style={{ color: "var(--or)" }}>from the truck.</span>
            </h1>
            <p style={{ fontSize: 20, maxWidth: "30ch", margin: "20px 0 28px", color: "var(--muted)" }}>
              Say what the job is. Get a price. Text it to the customer.
            </p>
            <Link href={start} className="btn go" style={{ fontSize: 18, minHeight: 56, padding: "0 28px" }}>
              {user ? "Open the app" : "Try it free"}
            </Link>
            <p style={{ fontSize: 15, marginTop: 12, color: "var(--muted)" }}>
              {TRIAL_DAYS} days free. No card. Then {PRICE_LABEL}.
            </p>
          </div>

          <div style={{ display: "grid", gap: 14 }}>
            <p
              aria-label="What you type"
              style={{
                margin: 0,
                justifySelf: "start",
                background: "#fff",
                color: "#0a1322",
                padding: "12px 16px",
                borderRadius: "16px 16px 16px 4px",
                maxWidth: 420,
                fontSize: 17,
              }}
            >
              {TYPED}
            </p>
            <div className="card" aria-label="The quote it makes" style={{ boxShadow: "0 20px 50px rgb(0 0 0 / .5)" }}>
              <table>
                <tbody>
                  {LINES.map(([d, q, t]) => (
                    <tr key={d}>
                      <td>{d}</td>
                      <td style={{ textAlign: "end", color: "var(--muted)", whiteSpace: "nowrap" }}>{q}</td>
                      <td style={{ textAlign: "end", whiteSpace: "nowrap" }}>{t}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "space-between", font: "700 26px Outfit,sans-serif", borderTop: "3px solid var(--or)", marginTop: 8, paddingTop: 6 }}>
                <span>Total</span>
                <span>$2,061.00</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ padding: "36px 16px" }}>
        <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexWrap: "wrap", gap: "14px 40px", font: "600 20px Outfit,sans-serif" }}>
          {FACTS.map((f) => (
            <li key={f} style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span aria-hidden style={{ width: 10, height: 10, borderRadius: 2, background: "var(--or)" }} />
              {f}
            </li>
          ))}
        </ul>
      </section>

      <footer className="wrap note" style={{ margin: "0 auto", padding: "8px 16px 40px", display: "flex", gap: 16, flexWrap: "wrap" }}>
        <span>TradeQuote</span>
        <Link href="/login">Log in</Link>
        <Link href="/signup">Sign up</Link>
      </footer>
    </>
  );
}

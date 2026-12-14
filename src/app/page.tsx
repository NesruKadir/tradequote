import Link from "next/link";
import PublicBar from "@/components/PublicBar";
import { getUser } from "@/lib/auth";
import { PRICE_LABEL, TRIAL_DAYS } from "@/lib/billing";

// The example in the hero: what a plumber types, and the quote it becomes.
const TYPED = "swap 40 gal gas heater for a 50, add expansion tank, haul old one away. 4 hrs, 2 of us";

const LINES = [
  ["Labour: remove old heater and fit new one", "8 h", "$680.00"],
  ["50 gal gas water heater", "1", "$1,140.00"],
  ["Expansion tank", "1", "$96.00"],
  ["Fittings and consumables", "1", "$85.00"],
  ["Haul away and disposal", "1", "$60.00"],
];

const QUESTIONS = [
  [
    "Does the AI know my prices?",
    "It uses the hourly rate and materials markup you set. The material prices are its estimate of typical retail, so check them against your supplier before you send anything.",
  ],
  [
    "Does my customer need an account?",
    "No. They open the link, read the quote, and accept it by typing their name. They can also download it as a PDF.",
  ],
  [
    "Can I write quotes without the AI?",
    "Yes. Press New quote and add the lines yourself. Everything else works the same.",
  ],
  [
    "What happens when the trial ends?",
    `You won't be able to open your quotes until you subscribe, but nothing gets deleted. Subscribe later and it's all still there.`,
  ],
];

export default async function Home() {
  const user = await getUser();
  const start = user ? "/app" : "/signup";
  return (
    <>
      <PublicBar loggedIn={!!user} />

      <section style={{ background: "var(--sky)", color: "var(--skyink)" }}>
        <div
          className="wrap"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,400px),1fr))",
            gap: 36,
            padding: "44px 16px 56px",
            alignItems: "start",
          }}
        >
          <div style={{ paddingTop: 8 }}>
            <h1>Job quotes for plumbers, electricians and handymen</h1>
            <p style={{ fontSize: 19, maxWidth: "38ch", margin: "18px 0 0" }}>
              Write a sentence or two about the job, the way you&apos;d describe it on the phone. TradeQuote turns that into a
              priced quote using your own hourly rate and markup.
            </p>
            <p style={{ fontSize: 19, maxWidth: "38ch", margin: "12px 0 26px" }}>
              Text the customer a link and they can accept it from their phone. If they go quiet, it reminds you to chase
              them.
            </p>
            <Link href={start} className="btn go" style={{ fontSize: 17, minHeight: 52, padding: "0 24px" }}>
              {user ? "Open the app" : "Try it free"}
            </Link>
            <p style={{ fontSize: 15, marginTop: 10 }}>
              {TRIAL_DAYS} days free, no card. {PRICE_LABEL} after that.
            </p>
          </div>

          <div style={{ display: "grid", gap: 14 }}>
            <figure style={{ margin: 0 }}>
              <figcaption style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>You type:</figcaption>
              <p
                style={{
                  margin: 0,
                  background: "#fff",
                  color: "#10223a",
                  padding: "12px 16px",
                  borderRadius: "16px 16px 16px 4px",
                  maxWidth: 440,
                  fontSize: 17,
                  boxShadow: "0 6px 18px rgb(16 34 58 / .15)",
                }}
              >
                {TYPED}
              </p>
            </figure>
            <figure style={{ margin: 0 }}>
              <figcaption style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>Your customer gets:</figcaption>
              <div className="card" style={{ boxShadow: "0 18px 50px rgb(16 34 58 / .25)", color: "var(--ink)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, borderBottom: "3px solid var(--sky)", paddingBottom: 8, marginBottom: 8, flexWrap: "wrap" }}>
                  <h3 style={{ fontSize: 19 }}>Reyes Plumbing</h3>
                  <span className="note" style={{ margin: 0 }}>Quote #1042</span>
                </div>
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
                <div style={{ display: "flex", justifyContent: "space-between", font: "700 24px Outfit,sans-serif", borderTop: "3px solid var(--or)", marginTop: 8, paddingTop: 6 }}>
                  <span>Total</span>
                  <span>$2,061.00</span>
                </div>
                <p className="note" style={{ marginBottom: 0 }}>
                  Example quote at $85 an hour. Yours uses your rates.
                </p>
              </div>
            </figure>
          </div>
        </div>
      </section>

      <div className="wrap" style={{ maxWidth: 780, padding: "48px 16px 24px" }}>
        <section>
          <h2 style={{ fontSize: 28 }}>How it works</h2>
          <p>
            You set your rate, markup, tax and terms once. After that, each quote starts with a few lines about the job.
            Type them, or press Speak and say them. The app fills in labour, materials, a short scope of work and the
            usual exclusions. Change whatever you like before you send it.
          </p>
          <p>
            The customer gets a link, so there&apos;s no attachment to lose. You can see when they&apos;ve opened it.
            If they want a file, there&apos;s a PDF.
          </p>
          <p>
            Quotes nobody has answered after three days show up in orange. One tap writes a short follow-up text you can
            copy into your messages. You can change the number of days in your settings.
          </p>
        </section>

        <section style={{ marginTop: 40 }}>
          <h2 style={{ fontSize: 28 }}>Price</h2>
          <p>
            {PRICE_LABEL} for one business, with no limit on quotes. The first {TRIAL_DAYS} days are free and you
            don&apos;t need a card to start. You can cancel from the billing page whenever you want.
          </p>
          <Link href={start} className="btn go" style={{ marginTop: 4 }}>
            {user ? "Open the app" : "Start the free trial"}
          </Link>
        </section>

        <section style={{ marginTop: 44 }}>
          <h2 style={{ fontSize: 28 }}>Questions</h2>
          <dl style={{ margin: 0 }}>
            {QUESTIONS.map(([q, a]) => (
              <div key={q} style={{ borderTop: "1.5px solid var(--line)", padding: "14px 0" }}>
                <dt style={{ fontWeight: 600 }}>{q}</dt>
                <dd style={{ margin: "4px 0 0" }}>{a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <footer className="wrap note" style={{ maxWidth: 780, margin: "0 auto", padding: "16px 16px 40px", display: "flex", gap: 16, flexWrap: "wrap" }}>
        <span>TradeQuote</span>
        <Link href="/login">Log in</Link>
        <Link href="/signup">Sign up</Link>
      </footer>
    </>
  );
}

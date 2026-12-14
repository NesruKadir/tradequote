import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { isSubscribed, trialDaysLeft } from "@/lib/billing";
import { logout } from "../actions";
import AppNav from "@/components/AppNav";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const subbed = isSubscribed(user);
  const left = trialDaysLeft(user);
  return (
    <>
      <header className="bar">
        <div className="wrap">
          <Link href="/app" className="logo">
            TradeQuote
          </Link>
          <nav className="nav" aria-label="Main">
            <AppNav />
            <form action={logout}>
              <button type="submit">Log out</button>
            </form>
          </nav>
        </div>
      </header>
      {!subbed && (
        <div className={`banner${left <= 3 ? " hot" : ""}`}>
          <div className="wrap">
            <span>
              {left > 0
                ? `Free trial: ${left} day${left === 1 ? "" : "s"} left.`
                : "Your free trial has ended. Your quotes are still saved; subscribe to open them again."}
            </span>
            <Link href="/app/billing" className="btn pri" style={{ minHeight: 36, fontSize: 14 }}>
              Subscribe
            </Link>
          </div>
        </div>
      )}
      {user.subStatus === "past_due" && (
        <div className="banner hot">
          <div className="wrap">
            <span>Your last payment failed. Update your card to avoid losing access.</span>
            <Link href="/app/billing" className="btn pri" style={{ minHeight: 36, fontSize: 14 }}>
              Fix billing
            </Link>
          </div>
        </div>
      )}
      <main className="wrap">{children}</main>
    </>
  );
}

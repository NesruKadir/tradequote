import Link from "next/link";

export default function PublicBar({ loggedIn }: { loggedIn?: boolean }) {
  return (
    <header className="bar">
      <div className="wrap">
        <Link href="/" className="logo">
          TradeQuote
        </Link>
        <nav className="nav">
          {loggedIn ? (
            <Link href="/app">Open app</Link>
          ) : (
            <>
              <Link href="/login">Log in</Link>
              <Link href="/signup" className="btn pri" style={{ background: "var(--ink)", color: "var(--bg)" }}>
                Start free trial
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  ["/app", "Quotes"],
  ["/app/settings", "Business"],
  ["/app/billing", "Billing"],
] as const;

export default function AppNav() {
  const path = usePathname();
  return (
    <>
      {LINKS.map(([href, label]) => {
        const active = href === "/app" ? path === "/app" || path.startsWith("/app/quotes") : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}>
            {label}
          </Link>
        );
      })}
    </>
  );
}

import Link from "next/link";
export default function NotFound() {
  return (
    <div className="narrow" style={{ textAlign: "center" }}>
      <h1 style={{ fontSize: 34 }}>Not found</h1>
      <p>This page or quote doesn&apos;t exist, or the link was mistyped.</p>
      <Link href="/" className="btn">Go home</Link>
    </div>
  );
}

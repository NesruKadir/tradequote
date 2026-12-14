import { requireUser } from "@/lib/auth";
import SettingsForm from "@/components/SettingsForm";

export const metadata = { title: "Business details" };

export default async function Page({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const user = await requireUser();
  const { welcome } = await searchParams;
  return (
    <div style={{ maxWidth: 720 }}>
      <h1 style={{ fontSize: 34 }}>{welcome ? "Welcome! Set up your rates" : "Your business"}</h1>
      <p className="note" style={{ fontSize: 16 }}>
        {welcome
          ? "These go on every quote and tell the AI how to price. You can change them any time."
          : "Shown on every quote, and used by the AI to price labour and materials."}
      </p>
      <SettingsForm
        welcome={!!welcome}
        v={{
          bizName: user.bizName,
          bizContact: user.bizContact,
          laborRate: user.laborRate,
          markupPct: user.markupPct,
          taxPct: user.taxPct,
          currency: user.currency,
          terms: user.terms,
          followDays: user.followDays,
          validDays: user.validDays,
        }}
      />
      <p className="note" style={{ marginTop: 24 }}>Signed in as {user.email}</p>
    </div>
  );
}

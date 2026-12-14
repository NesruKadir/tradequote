import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { hasAccess } from "@/lib/billing";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/stripe";
import QuoteEditor from "@/components/QuoteEditor";
import type { Item } from "@/lib/quote";

export const metadata = { title: "Quote" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!hasAccess(user)) redirect("/app/billing");
  const { id } = await params;
  const q = await db.quote.findFirst({ where: { id, userId: user.id } });
  if (!q) notFound();
  return (
    <QuoteEditor
      quote={{
        id: q.id,
        number: q.number,
        customerName: q.customerName,
        customerContact: q.customerContact,
        address: q.address,
        description: q.description,
        scope: q.scope,
        notes: q.notes,
        items: q.items as Item[],
        taxPct: q.taxPct,
        currency: q.currency,
        status: q.status,
        sentAt: q.sentAt?.toISOString() ?? null,
        viewedAt: q.viewedAt?.toISOString() ?? null,
        acceptedName: q.acceptedName,
        publicUrl: `${appUrl()}/q/${q.publicToken}`,
      }}
      biz={{
        bizName: user.bizName,
        bizContact: user.bizContact,
        terms: user.terms,
        validDays: user.validDays,
        laborRate: user.laborRate,
        followDays: user.followDays,
      }}
    />
  );
}

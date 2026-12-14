import { z } from "zod";

export const ItemSchema = z.object({
  desc: z.string().max(300),
  type: z.enum(["labour", "materials", "other"]),
  qty: z.number().finite().min(0).max(100000),
  price: z.number().finite().min(-1e7).max(1e7),
});
export type Item = z.infer<typeof ItemSchema>;
export const ItemsSchema = z.array(ItemSchema).max(100);

export function totals(items: Item[], taxPct: number) {
  const sub = items.reduce((s, i) => s + (i.qty || 0) * (i.price || 0), 0);
  const tax = (sub * (taxPct || 0)) / 100;
  return { sub, tax, total: sub + tax };
}

export function money(n: number, cur = "$") {
  return cur + (Number(n) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtDate(d: Date | string | null | undefined) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

export function addDays(d: Date, n: number) {
  return new Date(d.getTime() + n * 864e5);
}

/** Follow-up due date for a sent quote, or null. */
export function followUpDue(q: { status: string; sentAt: Date | string | null; lastFollowAt: Date | string | null }, followDays: number) {
  if (q.status !== "sent" || !q.sentAt) return null;
  return addDays(new Date(q.lastFollowAt ?? q.sentAt), followDays);
}

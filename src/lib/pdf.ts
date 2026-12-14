// Client-side PDF generation for a quote.
import { addDays, fmtDate, money, totals, type Item } from "./quote";

export type PdfQuote = {
  number: number;
  customerName: string;
  customerContact: string;
  address: string;
  scope: string;
  notes: string;
  items: Item[];
  taxPct: number;
  currency: string;
  sentAt: string | null;
  bizName: string;
  bizContact: string;
  terms: string;
  validDays: number;
};

export async function quotePdf(q: PdfQuote): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 48;
  const cur = q.currency;
  let y = 0;
  const need = (h: number) => {
    if (y + h > H - 60) {
      doc.addPage();
      y = 60;
    }
  };

  doc.setFillColor(10, 19, 34);
  doc.rect(0, 0, W, 96, "F");
  doc.setFillColor(255, 122, 26);
  doc.rect(0, 96, W, 4, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text(q.bizName || "", M, 50);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(q.bizContact || "", M, 70);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(`QUOTE #${q.number}`, W - M, 50, { align: "right" });
  const d = q.sentAt ? new Date(q.sentAt) : new Date();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`${fmtDate(d)}  ·  valid until ${fmtDate(addDays(d, q.validDays))}`, W - M, 70, { align: "right" });

  y = 130;
  doc.setFontSize(9);
  doc.setTextColor(90, 105, 125);
  doc.text("PREPARED FOR", M, y);
  doc.setTextColor(16, 34, 58);
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text(q.customerName || "", M, y + 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text([q.address, q.customerContact].filter(Boolean).join("  ·  "), M, y + 31);
  y += 58;

  if (q.scope) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Scope of work", M, y);
    y += 15;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    for (const l of doc.splitTextToSize(q.scope, W - 2 * M) as string[]) {
      need(14);
      doc.text(l, M, y);
      y += 14;
    }
    y += 10;
  }

  const cx = [M, W - M - 210, W - M - 120, W - M];
  need(40);
  doc.setFillColor(238, 247, 253);
  doc.rect(M - 6, y - 12, W - 2 * M + 12, 20, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("ITEM", cx[0], y + 2);
  doc.text("QTY", cx[1], y + 2, { align: "right" });
  doc.text("PRICE", cx[2], y + 2, { align: "right" });
  doc.text("TOTAL", cx[3], y + 2, { align: "right" });
  y += 22;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  for (const i of q.items) {
    const ls = doc.splitTextToSize(i.desc || "", cx[1] - M - 50) as string[];
    need(ls.length * 13 + 8);
    doc.text(ls, cx[0], y);
    doc.text(String(i.qty), cx[1], y, { align: "right" });
    doc.text(money(i.price, cur), cx[2], y, { align: "right" });
    doc.text(money(i.qty * i.price, cur), cx[3], y, { align: "right" });
    y += ls.length * 13 + 6;
    doc.setDrawColor(213, 230, 242);
    doc.line(M, y - 8, W - M, y - 8);
  }

  const t = totals(q.items, q.taxPct);
  y += 8;
  need(80);
  const line = (a: string, b: string) => {
    doc.text(a, W - M - 150, y);
    doc.text(b, W - M, y, { align: "right" });
    y += 16;
  };
  line("Subtotal", money(t.sub, cur));
  if (q.taxPct) line(`Tax ${q.taxPct}%`, money(t.tax, cur));
  doc.setFillColor(255, 122, 26);
  doc.rect(W - M - 160, y - 4, 160, 3, "F");
  y += 18;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("Total", W - M - 150, y);
  doc.text(money(t.total, cur), W - M, y, { align: "right" });
  y += 34;

  doc.setFontSize(10);
  for (const [h, body] of [
    ["Notes and assumptions", q.notes],
    ["Terms", q.terms],
  ] as const) {
    if (!body) continue;
    need(30);
    doc.setFont("helvetica", "bold");
    doc.text(h, M, y);
    y += 14;
    doc.setFont("helvetica", "normal");
    for (const l of doc.splitTextToSize(body, W - 2 * M) as string[]) {
      need(14);
      doc.text(l, M, y);
      y += 14;
    }
    y += 10;
  }
  need(50);
  y += 16;
  doc.setDrawColor(16, 34, 58);
  doc.line(M, y, M + 220, y);
  doc.text("Accepted by customer (sign and date)", M, y + 14);
  return doc.output("blob");
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export const pdfName = (n: number, customer: string) =>
  `Quote-${n}-${(customer || "customer").replace(/[^a-z0-9]+/gi, "-")}.pdf`;

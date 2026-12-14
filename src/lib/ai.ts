import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { db } from "./db";
import type { User } from "@prisma/client";

const MODEL = "claude-opus-5-5";
const DAILY_LIMIT = 80;

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

export class AiLimitError extends Error {}

/** Count one AI call against the user's daily cap; throws AiLimitError when over. */
export async function chargeAi(user: Pick<User, "id" | "aiDay" | "aiCount">) {
  const today = new Date().toISOString().slice(0, 10);
  const count = user.aiDay === today ? user.aiCount : 0;
  if (count >= DAILY_LIMIT) throw new AiLimitError("Daily AI limit reached");
  await db.user.update({ where: { id: user.id }, data: { aiDay: today, aiCount: count + 1 } });
}

const DraftSchema = z.object({
  scope: z.string(),
  items: z.array(
    z.object({
      desc: z.string(),
      type: z.enum(["labour", "materials", "other"]),
      qty: z.number(),
      price: z.number(),
    }),
  ),
  notes: z.string(),
});
export type Draft = z.infer<typeof DraftSchema>;

const DRAFT_SYSTEM = `You are an experienced estimator for a small trades business (plumbing, electrical, HVAC, handyman, carpentry, painting, roofing, landscaping and similar).
You turn a tradesperson's rough job description into a customer-facing quote.

How to price:
- Labour: one or more lines with qty = total person-hours and price = the business's hourly labour rate. Use the hours and crew size the tradesperson gives; otherwise estimate realistically for one competent tradesperson.
- Materials: list the main materials as separate lines at typical retail prices for the business's market, with the business's materials markup already included in the price. Group small consumables into one "Fittings and consumables" line.
- Add disposal, permit or call-out lines only when the job clearly needs them.

How to write:
- scope: 2-4 plain sentences addressed to the customer describing what will be done.
- notes: short lines separated by newlines covering assumptions and exclusions (access, hidden damage, permits, what's not included).
- Plain words a homeowner understands, written the way the tradesperson would say it. No markdown, no dashes, no sales language ("seamless", "top-quality", "peace of mind").
- If the description is not a trades job, return an empty items list and explain in notes what information is needed.`;

export async function draftQuote(
  user: Pick<User, "laborRate" | "markupPct" | "currency">,
  description: string,
): Promise<Draft> {
  const res = await anthropic().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(DraftSchema) },
    system: DRAFT_SYSTEM,
    messages: [
      {
        role: "user",
        content: `Business settings: labour rate ${user.laborRate} per person-hour; materials markup ${user.markupPct}%; currency symbol "${user.currency}".

<job_description>
${description}
</job_description>`,
      },
    ],
  });
  if (res.stop_reason === "refusal" || !res.parsed_output) throw new Error("No draft returned");
  return res.parsed_output;
}

export async function draftFollowUp(args: {
  bizName: string;
  customerFirstName: string;
  quoteNumber: number;
  sentOn: string;
  total: string;
  job: string;
  followupNumber: number;
}): Promise<string> {
  const res = await anthropic().beta.messages.create({
    model: MODEL,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low" },
    system:
      "You write short follow-up text messages (SMS) from a tradesperson to a customer about a quote they haven't replied to. Under 60 words, two or three sentences. Write it the way a busy tradesperson texts: friendly and direct. Don't open with \"I hope this message finds you well\" or similar, don't use dashes or emojis, and don't sell. Plain text only. Output only the message.",
    messages: [
      {
        role: "user",
        content: `Business: ${args.bizName || "(not set)"}
Customer first name: ${args.customerFirstName || "(unknown - use a neutral greeting)"}
Quote #${args.quoteNumber}, sent ${args.sentOn}, total ${args.total}
Job: ${args.job}
This is follow-up number ${args.followupNumber}.${args.followupNumber > 1 ? " Make it a polite last check-in and offer to adjust the scope to fit their budget." : ""}`,
      },
    ],
  });
  if (res.stop_reason === "refusal") throw new Error("No message returned");
  return res.content
    .flatMap((b) => (b.type === "text" ? [b.text] : []))
    .join("")
    .trim();
}

import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { apiUser, bad } from "@/lib/api";
import { AiLimitError, chargeAi, draftQuote } from "@/lib/ai";

export const maxDuration = 60;

const Body = z.object({ description: z.string().trim().min(5, "Describe the job in a bit more detail.").max(4000) });

export async function POST(req: Request) {
  const { user, res } = await apiUser();
  if (res) return res;
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return bad(body.error.issues[0].message);
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("ANTHROPIC_API_KEY is not set; AI drafting is off");
    return bad("AI drafting isn't switched on yet. Fill the lines in by hand for now.", 503);
  }
  try {
    await chargeAi(user);
    const d = await draftQuote(user, body.data.description);
    const items = d.items.slice(0, 60).map((i) => ({
      desc: i.desc.slice(0, 300),
      type: i.type,
      qty: Math.max(0, Number(i.qty) || 0),
      price: Math.round((Number(i.price) || 0) * 100) / 100,
    }));
    return NextResponse.json({ scope: d.scope, notes: d.notes, items });
  } catch (e) {
    if (e instanceof AiLimitError) return bad("You've hit today's AI limit. You can still build quotes by hand.", 429);
    if (e instanceof Anthropic.RateLimitError) return bad("The AI is busy right now. Try again in a minute.", 429);
    if (e instanceof Anthropic.AuthenticationError) {
      console.error("Anthropic auth failed: check ANTHROPIC_API_KEY");
      return bad("AI drafting is not configured yet.", 503);
    }
    console.error("draft failed", e);
    return bad("Couldn't draft this one. Add a little more detail, or fill the lines in by hand.", 502);
  }
}

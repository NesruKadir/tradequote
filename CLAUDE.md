# TradeQuote

Quoting SaaS for tradespeople: describe a job → Claude drafts an itemised quote → customer gets a link and taps Accept → pipeline flags follow-ups. Paid by Stripe subscription after a 14-day no-card trial.

Stack: Next.js 15 App Router (TypeScript, React 19), Postgres via Prisma 6, Stripe, `@anthropic-ai/sdk`, jsPDF (client-side). No UI framework: plain CSS in `src/app/globals.css` plus inline styles.

## Commands

```bash
npm run dev          # local server on :3000
npm run typecheck    # tsc --noEmit — run after every change
npm run build        # prisma generate + next build — run before committing
npx prisma db push   # apply schema.prisma to DATABASE_URL (no migrations folder yet)
```

Env vars are documented in `.env.example`. In `.env` files a literal `$` must be escaped (`"\$19/month"`) because Next expands `$VAR`.

## Layout

- `prisma/schema.prisma`: `User` (auth, billing state, business profile, AI usage counter), `Session`, `Quote` (items stored as JSON).
- `src/lib/`: `auth.ts` (sessions), `billing.ts` (access rules), `ai.ts` (Claude calls), `quote.ts` (item schema, totals, money/date helpers, shared client+server), `pdf.ts` (client only), `stripe.ts`, `sync.ts` (Stripe → DB), `api.ts` (route-handler guards).
- `src/app/actions.ts`: server actions (signup, login, logout, saveSettings, newQuote).
- `src/app/api/`: JSON route handlers for quotes, AI, billing redirects, the Stripe webhook, and public accept.
- `src/app/app/`: logged-in area. `layout.tsx` requires a user and shows the trial and billing banners.
- `src/app/q/[token]/`: the public customer quote page (no login).
- `src/components/`: client components (`QuoteEditor`, `Pipeline`, forms).

## Rules that matter

- **Auth:** roll-your-own sessions. A random token goes in an httpOnly `tq_session` cookie, and only its sha256 is stored in `Session.id`. Use `getUser()` / `requireUser()` from `lib/auth.ts`. Never trust a user id from the client.
- **Ownership:** every quote query must filter by `userId` (`ownQuote(user.id, id)` or `where: { id, userId }`). Public access is only via the unguessable `publicToken`.
- **Paywall:** `hasAccess(user)` (subscribed with status active/trialing/past_due, or trial not expired) gates `/app` pages (redirect to `/app/billing`) and every mutating API route (`apiUser()` returns 402). Billing and settings pages stay reachable without access.
- **Stripe is the source of truth** for subscription state. Only `lib/sync.ts`, called from the webhook, writes `subStatus`, `subscriptionId`, `currentPeriodEnd` and `cancelAtPeriodEnd`. The webhook re-retrieves the subscription instead of trusting event order. Checkout passes `trial_end` so subscribing early keeps the remaining trial (only when more than 48 h are left).
- **Claude calls** live only in `lib/ai.ts`:
  - Model `claude-opus-5-5`, with server-side refusal fallbacks (`betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`).
  - No `thinking: disabled`, `budget_tokens`, `temperature` or prefill: those return 400 on this model. Use `output_config.effort` instead (quote draft `medium`, follow-up `low`).
  - Quote drafts use structured output (`beta.messages.parse` + `betaZodOutputFormat`). Always check `stop_reason === "refusal"`.
  - Call `chargeAi(user)` before each call (80/day cap). If `ANTHROPIC_API_KEY` is unset, routes degrade gracefully (503 message, or a template follow-up) and must not crash.
  - User text goes inside `<job_description>` tags; keep instructions in the system prompt.
- **Money:** totals are always computed with `totals(items, taxPct)` and never stored. `taxPct` and `currency` are snapshotted onto each quote at creation, so later settings changes don't alter sent quotes.
- **Quote status flow:** `draft → sent → won|lost` (reopen returns to `sent`). Change it only via `/api/quotes/[id]/action`; the customer's Accept sets `won`. The follow-up due date is `(lastFollowAt ?? sentAt) + user.followDays`. `viewedAt` is set on the first public view by someone other than the owner.
- **Validation:** every route handler and server action parses input with zod and returns `{ error }` with a human-readable message. The UI shows that message as-is, so write it for a tradesperson, not a developer.
- **Next 15 specifics:** `params` and `searchParams` are Promises (`await params`); `cookies()` is async.

## Style

- Palette: sky `#4fb3e8`, ink `#10223a`, orange accent `#ff7a1a`, used only for the primary action and urgent states. Fonts: Outfit for headings, Inter for body, loaded via `<link>` in `layout.tsx` (no `next/font`).
- Mobile matters: most users are on a phone in a van. Use 44px tap targets and 16px inputs, and check layouts at 390px wide.
- Plain, friendly copy. No jargon in UI text.

## Testing

There is no test suite yet. Verify changes by running the app against a local Postgres and driving it with Playwright: sign up → settings → new quote → add lines → copy link → open the link logged out → accept → check the dashboard. To test the paywall, set `trialEndsAt` to the past in the DB. Stripe is tested in test mode with `stripe listen --forward-to localhost:3000/api/stripe/webhook` and card 4242 4242 4242 4242.

## Known gaps

No password reset (needs an email provider), no sending of quotes by SMS or email from the app, no customer deposits (Stripe Connect), no Prisma migrations folder (switch from `db push` to `migrate` before real users have data you can't lose).

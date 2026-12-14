# TradeQuote

Quoting app for tradespeople (plumbers, electricians, handymen…). Describe a job in plain words, get an
itemised quote drafted by Claude, send the customer a link they can accept, and get reminded to follow up.

- Sign up / log in (email + password, 14-day free trial, no card)
- AI quote drafting (labour at your rate, materials with your markup, scope, notes)
- Editable line items, tax, autosave
- Customer link with **Accept** button and "viewed" tracking, plus PDF download
- Pipeline: open / follow-up due / won / lost, win rate, AI-written follow-up texts
- Stripe subscription ($19/month by default) with Checkout and the Customer Portal

Stack: Next.js 15 (App Router) · Postgres + Prisma · Stripe · Claude API (`@anthropic-ai/sdk`) · jsPDF.

## Run it locally

You need Node 20+ and a Postgres database (a free Neon or Supabase database works fine).

```bash
npm install
cp .env.example .env    # then fill in the values
npx prisma db push      # creates the tables
npm run dev             # http://localhost:3000
```

AI drafting needs `ANTHROPIC_API_KEY` (create one at https://platform.claude.com). Without it the app still
works; quotes are filled in by hand and follow-ups use a template.

## Set up Stripe

1. In the Stripe dashboard (start in **test mode**), create a Product "TradeQuote" with a **recurring monthly
   price** (e.g. $19). Copy its price ID (`price_...`) into `STRIPE_PRICE_ID`.
2. Copy your secret key into `STRIPE_SECRET_KEY`.
3. Turn on the **Customer Portal** (Settings → Billing → Customer portal) so people can update cards and cancel.
4. Add a webhook endpoint pointing to `https://YOUR-DOMAIN/api/stripe/webhook` listening to:
   `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
   `customer.subscription.deleted`, `customer.subscription.paused`, `customer.subscription.resumed`.
   Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.
   Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook` prints a `whsec_...` to use.
5. Test with card `4242 4242 4242 4242`, any future date, any CVC.

## Deploy (Vercel)

1. Push this repo to GitHub and import it at https://vercel.com/new.
2. Add the environment variables from `.env.example` in the Vercel project settings
   (in Vercel's UI write `$19/month` without the backslash). Set `APP_URL` to your live URL.
3. Run `npx prisma db push` once against the production `DATABASE_URL` (from your machine).
4. Deploy, then point the Stripe webhook at the live URL. Switch Stripe to live keys when you launch.

## How access works

- New accounts get `TRIAL_DAYS` (14) days free.
- After that, `/app` redirects to `/app/billing` and the API returns 402 until they subscribe.
- Subscribing during the trial keeps the remaining trial days (Stripe charges when the trial ends).
- Subscription status is copied from Stripe by the webhook (`src/lib/sync.ts`); `past_due` keeps access and shows
  a "fix billing" banner.

## Costs to know

- Each AI quote draft is one Claude call (`claude-opus-5-5`, medium effort), typically a few cents. There's a cap
  of 80 AI calls per user per day (`src/lib/ai.ts`).
- Stripe takes its standard card fee per charge.

## Not built yet

- **Password reset** — needs an email provider (e.g. Resend or Postmark). Until then, reset a password by hand.
- Sending quotes by SMS/email from the app (right now you copy the link into your own texts).
- Customer deposits by card (Stripe Connect).

## Project map

```
prisma/schema.prisma          users, sessions, quotes
src/lib/auth.ts               sessions (httpOnly cookie, hashed token), bcrypt passwords
src/lib/ai.ts                 Claude calls: quote draft (structured output) and follow-up text
src/lib/billing.ts            trial / subscription access rules
src/app/actions.ts            sign up, log in, settings, new quote
src/app/api/…                 quotes, AI, billing, Stripe webhook, public accept
src/app/app/…                 the logged-in app (quotes, editor, business settings, billing)
src/app/q/[token]/page.tsx    the customer's quote page
```

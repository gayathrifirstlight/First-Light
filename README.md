# First Light

All of a small seller's sales in one place (Instagram and WhatsApp DMs, Shopify, word of mouth), with AI
insights and advice. The AI suggests; the seller always makes the final call.

This is the **MVP**, the first version for testers. To look around without setting anything up, run it and
open `/demo`, a sample shop with made-up data.

## What's in here

| Part | What it does |
|---|---|
| Sign up / log in | Email + password accounts through Supabase. Private pages need a login. |
| Spreadsheet import (`/import`) | Upload .xlsx or .csv → AI suggests what each column means → seller confirms → rows that are unclear are flagged for the seller instead of guessed → orders are saved. |
| Google Sheet sync (`/sheets`) | Connect a seller's Google Sheet once. n8n reads it every 30 minutes and First Light keeps a fresh copy of those orders, using the same tidy-up and flagging as the upload. Setup: **[GOOGLE-SHEETS.md](GOOGLE-SHEETS.md)**. |
| Shopify orders and ad spend (`/import`) | Upload Shopify's order export or a Meta Ads report. They're recognised by their columns, so there's nothing to match up. Uploading a newer file updates what's there and never counts twice. |
| Today (`/dashboard`) and Orders (`/orders`) | Sales, orders, unpaid orders and ad return in one place, over time, by channel, product and campaign. |
| This week (`/actions`) | What changed last week and up to three things to do, each with the money involved and, where it helps, a WhatsApp message to copy. The seller marks each one done or dismisses it. Claude writes it from numbers First Light has worked out; without an API key, plain rules do. |
| How yesterday went (`/today`) and the daily email | How yesterday went and one thing to do, worked out by plain rules. It's emailed every morning to sellers who have orders, until they switch it off. The time is one line in `vercel.json`; the channel is one file, `src/lib/notify/channel.ts`. |
| Alerts (on How yesterday went) | Ads against the seller's own target, a slow week, low stock and the next festival. Festival dates are a list in `src/lib/shop/festivals.ts` that needs 2028 added before the end of 2027. |
| Enquiries (`/enquiries`) | A log of everyone who asked: how many became orders, why others didn't buy, what people want, and ad cost per enquiry and order, against the 30 days before. |
| Prices (`/prices`) | Each product against competitor prices the seller has noted, flagged lower, fair or higher, with cost, margin and stock. Plus a price calculator. |
| Monthly brief (`/monthly`) | What happened last month, why it matters and what to do. The app works out the facts and Claude words them. Any figure that isn't in the facts is flagged, and nothing is emailed until the seller approves it. |
| Market (`/market`) | The market outside first: trends, competitor moves, what buyers praise and complain about, typical figures beside the seller's own, and past festival peaks. Claude finds these with a web search, once a day at most, and every finding links to its page. Then demand, gaps and a competitor tracker from the seller's own notes. The sample shop's report is made up and says so. Live Instagram, marketplace or Google Trends figures would need those companies' own data. |
| Growth (`/growth`) | A monthly order goal, repeat customers and a festival planner. |
| Set up (`/start`) | A checklist that ticks itself off, and an order sheet template. |
| Ask (`/ask`) | A Claude chat that looks up the seller's own orders and ads, and searches the web for market questions. 40 questions a day per seller. Without an API key it has five ready-made questions. |
| Sample shop (`/demo`) | Everything above with made-up data, including a messy order sheet to import. No login, no keys and no AI cost. Visitors can change things; their changes stay in a cookie in their own browser until the end of the day (`src/lib/demo/edits.ts`). Until Supabase is connected, every button and private page opens this instead of sign-up. |
| Settings (`/settings`) and `/privacy` | Business name and category, "delete all my data", and how data is used. |

Not in the MVP yet: live connections to Shopify, Instagram and Meta Ads (they need each platform's approval or a
per-seller setup), reading DMs, and a direct WhatsApp connection.

### How the import handles messy sheets

- Finds the header row even under a title, and skips month headings ("NOVEMBER"), repeated headers,
  blank rows and hand-typed TOTAL rows.
- Reads dates the Indian way (2/10 = 2 October), plus "2 oct", "05-10-2026" and Excel dates.
- Reads amounts like "1,348", "Rs 1198", "₹2,500/-".
- Reads "yes gpay", "upi", "cash" as paid plus the payment method.
- **Flags instead of guessing**: part payments ("50% adv"), balance rows with no date, cancelled orders,
  day-only dates ("8th"), incomplete phone numbers, approximate amounts ("~12k"), totals that don't
  add up. The seller can fix these and choose which to import.

The AI (Claude) is only used to suggest the column mapping. Without an API key the import still works
using keyword rules.

## Run it

See **[SETUP.md](SETUP.md)** for the step-by-step guide. Short version:

```bash
npm install
cp .env.example .env.local   # then fill in your Supabase + Anthropic keys
npm run dev                  # open http://localhost:3000
```

## Tech choices (and why)

- **Next.js** (React) – the most common way to build a web app today; one codebase for pages and server code; deploys to Vercel in a click.
- **Supabase** – sign-up/login and a Postgres database in one free service; "row level security" makes sure each seller can only see their own orders.
- **Claude API** – suggests column mappings, writes the weekly list and answers questions in the chat. All sums are done in code (`src/lib/shop/insights.ts`), so the AI explains numbers and never calculates them.
- **Tailwind CSS** – styling.

## Code map

```
src/app/                 pages (login, signup, dashboard, import, orders)
src/app/api/import/      reads an uploaded file and suggests a mapping
src/app/api/sync/        receives a Google Sheet from n8n and saves its orders
src/app/sheets/          the Google Sheet page (connection code, column choices)
src/lib/sync/            turns what n8n sends into the importer's rows
n8n/                     the n8n workflow to import (Google Sheet → First Light)
src/lib/import/          the import logic (reading, finding the table, mapping, flagging, Shopify and Meta exports)
src/lib/shop/            the sums, the suggestion and monthly rules, and the WhatsApp messages
src/lib/notify/          the daily and monthly emails and who gets them
src/lib/ai/              the chat and the AI wording for the weekly list and monthly brief
src/lib/demo/            the sample shop
src/components/shop/     the screens shared by real accounts and the sample shop
src/lib/supabase/        login/session helpers
supabase/migrations/     database tables
test/fixtures/           the fake sample sheet used by the tests
```

## Checks

```bash
npm test          # import tests, using the fake sample sheet
npm run lint
npm run build
```

# Setting up First Light (about 15 minutes)

You need three things: Node.js, a free Supabase project, and (optionally) a Claude API key.

## 1. Install Node.js

Download the LTS version from https://nodejs.org and install it. Then, in a terminal, in this project folder:

```bash
npm install
```

## 2. Create the Supabase project (accounts + database)

1. Go to https://supabase.com, sign up, and click **New project**. Pick a region close to your sellers
   (e.g. Mumbai). Save the database password somewhere safe.
2. When it's ready, open **SQL Editor → New query** and run the seven files in `supabase/migrations/`, one at a
   time, in date order: paste everything from the file and click **Run**. This creates the tables and the rules
   that keep each seller's data private. **Already ran some of them?** Run the ones you
   haven't. They're safe to run twice, and the app shows errors until all seven are done.
3. Open **Project Settings → API** (or the **Connect** button). Copy the **Project URL** and the
   **publishable** (or "anon") key.
4. **Authentication → Sign In / Providers → Email**: switch off "Confirm email" while you're testing. Supabase's own
   email only reaches members of your Supabase team, so testers would never get the link. Before a real launch, set
   up your own email sending under **Authentication → SMTP** and switch it back on.
5. **Authentication → URL Configuration**: set Site URL to `http://localhost:3000` for now
   (later, your real web address).

## 3. Get a Claude API key (optional but recommended)

Go to https://console.anthropic.com → **API Keys** → **Create key**. Without it, the import still
works but column suggestions come from simple keyword rules instead of AI, the weekly list uses plain rules, and
the chat only has five ready-made questions.

Each chat answer, weekly list and market check costs a little credit. Set a monthly limit in the console under **Billing**
before you invite testers.

## 4. Add the keys

Copy `.env.example` to a new file called `.env.local` and paste in your values:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
ANTHROPIC_API_KEY=sk-ant-...
```

`.env.local` is private and never committed to GitHub.

## 5. Run it

```bash
npm run dev
```

Open http://localhost:3000, sign up, then go to **Import** and upload
`test/fixtures/sample-orders-fake.xlsx` (fake data) to try it. The same folder has a fake Shopify export and a fake
Meta Ads report. To look around first without any setup, open
http://localhost:3000/demo. Until the Supabase settings are in place, sign-up and the private pages open that sample
shop too; http://localhost:3000/setup says whether Supabase is connected.

## Putting it online

1. At https://vercel.com, choose **Add New → Project** and import the GitHub repo.
2. Before you press **Deploy**, add the same keys under **Environment Variables**. If you add or change one later,
   redeploy, because the Supabase ones are built into the app.
3. Deploy. The address Vercel gives you is your link. `/demo` works straight away, even without any keys.
4. In Supabase, **Authentication → URL Configuration**, set the Site URL to that address and add
   `https://your-address/**` to the redirect URLs.

## The daily update email (optional)

Without this, the update is still on the Today page. To email it every morning:

1. Sign up at https://resend.com and create an API key.
2. In Vercel, add `RESEND_API_KEY`, `SUPABASE_SECRET_KEY` (Supabase → Project Settings → API Keys → Secret keys) and
   `CRON_SECRET` (any long random mix of letters and numbers). Redeploy.
3. Open **Today** in First Light and press **Email me today's now** to try it.
4. Until you own a web domain, Resend only delivers to the email you signed up to Resend with. To reach other
   sellers, verify a domain at https://resend.com/domains and add
   `DAILY_FROM_EMAIL`, e.g. `First Light <hello@yourdomain.in>`.

It goes out some time between 8:30 and 9:30 in the morning in India. To change that, edit `schedule` in `vercel.json`
(it's in UTC, 5½ hours behind India) and `DAILY_TIME` in `src/lib/notify/channel.ts`. Resend's free plan sends up to
100 emails a day.

## A demo login (optional)

Sign up in First Light with an email just for this, then set `DEMO_LOGIN_EMAIL` to it in Vercel and redeploy. That
account always shows the sample shop with fresh dates, and can use the real Claude chat (40 questions a day,
shared by everyone who uses the login).

## Connecting Google Sheets (n8n)

See **[GOOGLE-SHEETS.md](GOOGLE-SHEETS.md)**. It needs one more database step, First Light online,
and the Supabase **secret** key (`SUPABASE_SECRET_KEY`).

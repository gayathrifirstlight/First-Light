# Connecting a seller's Google Sheet (about 30 minutes, once)

Most sellers already keep their Instagram, WhatsApp and word-of-mouth orders in a Google Sheet.
With this set up, they keep using their sheet exactly as before, and First Light picks up new
orders and changes **every 30 minutes**, all by itself.

## How it works, in plain words

```
Seller's Google Sheet  →  n8n (reads it every 30 min)  →  First Light (tidies it)  →  Supabase (saves it)
```

- **n8n** is the "pipe". It reads the sheet and hands everything to First Light. It never changes the sheet.
- **First Light** does the clever part, the same way as the spreadsheet upload: it finds the table
  (even under a title or month headings), works out what each column means (AI suggestion), reads
  messy dates and amounts, and puts a note on rows that look unclear instead of guessing.
- **Supabase** is the database where the orders are kept, next to the uploaded and (later) Shopify orders.
- Each time, First Light **replaces** that sheet's orders with a fresh copy. So new rows, edited rows
  and deleted rows are all picked up, and nothing is counted twice.

What you need: a Supabase project (see [SETUP.md](SETUP.md)), First Light online (step 2),
an n8n account, and the seller's Google login (or the sheet shared with your Google account).

---

## Step 1. Add the new database tables (2 minutes)

1. Open your project on https://supabase.com → **SQL Editor** → **New query**.
2. Open the file `supabase/migrations/20261209000000_google_sheet_sync.sql`, copy everything,
   paste it in, and click **Run**. You should see "Success. No rows returned".

## Step 2. Put First Light online (10 minutes)

n8n runs on the internet, so it can't reach First Light while it only runs on your laptop.

1. Go to https://vercel.com and sign up with your GitHub account.
2. Click **Add New… → Project**, pick the `first-light` repository and click **Import**.
3. Before clicking **Deploy**, open **Environment Variables** and add these four
   (the values are in Supabase under **Project Settings → API Keys**, and in the Claude console):

   | Name | Where to find it |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → Data API → Project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → **Publishable** key |
   | `SUPABASE_SECRET_KEY` | Supabase → Project Settings → API Keys → **Secret** key (click to reveal). **New.** Keep it private: never share it or paste it into n8n. |
   | `ANTHROPIC_API_KEY` | https://console.anthropic.com → API Keys (optional) |

4. Click **Deploy**. When it's done you get an address like `https://first-light-abc.vercel.app`.
5. In Supabase → **Authentication → URL Configuration**, set **Site URL** to that address.

## Step 3. Get a connection code from First Light (1 minute)

1. Open your First Light address, log in as the seller (or your test account), and click
   **Google Sheet** in the top menu.
2. Give the sheet a name and click **Get a connection code**.
3. Keep this page open. It shows two things you need in step 5: the **First Light address** and
   the **connection code**. The code is shown only once. If you lose it, just make a new one.

The code is what tells First Light which seller the orders belong to, so treat it like a password.

## Step 4. Create an n8n account and import the workflow (5 minutes)

1. Go to https://n8n.io and click **Get started** to make a free n8n Cloud account
   (free trial, no card needed).
2. In n8n, click **Create workflow** (or the **+** button).
3. Click the **⋯** menu at the top right → **Import from File**, and choose
   `n8n/google-sheet-to-first-light.json` from this project.
   You'll see six boxes in a row and a yellow note with the same steps as below.

## Step 5. Fill in the settings (5 minutes)

1. Double-click the box **Your settings**. Replace the two placeholder values with what the
   First Light **Google Sheet** page shows:
   - `firstLightAddress`: the **First Light address** (ends with `/api/sync/google-sheet`)
   - `connectionCode`: the **connection code** (starts with `fl_`)

   Close the box.
2. Double-click the box **Read your order sheet**.
   - Under **Credential to connect with**, choose **Create new credential** → **Sign in with Google**,
     and log in with the Google account that can open the seller's sheet. n8n only asks to read it.
   - Under **Document**, pick the spreadsheet from the list.
   - Under **Sheet**, pick the tab where the orders are.

   Close the box.

## Step 6. Test it, then switch it on (2 minutes)

1. Click **Execute workflow** (in some versions **Test workflow**) at the bottom of the screen.
   All boxes should get a green tick.
2. In First Light, open **Orders**: the sheet's orders are there. On the **Google Sheet** page you
   can see "Last sync …" and **what each column means**. If a column is matched wrong, change it
   and click **Save column choices**. Your choice is used from the next sync.
3. Back in n8n, switch the toggle at the top from **Inactive** to **Active**. Done: it now runs
   every 30 minutes on its own.

---

## Good to know

- **Every seller's sheet looks different, and that's fine.** First Light finds the header row,
  skips titles, month headings, blank rows and TOTAL rows, and suggests what each column means.
  If a seller is starting fresh, give them the template: `public/first-light-orders-template.csv` (also a download link on the Import page)
  (in Google Sheets: **File → Import → Upload**).
- **If the seller adds, removes or renames a column**, First Light matches the columns again
  automatically and the Google Sheet page says so. Have a quick look at the column choices then.
- **Rows with a note** (like "only part paid", "no date", "cancelled") are still brought in, with
  a small orange dot on the Orders page. Hover over the row to see the note. The seller fixes it
  in their sheet, and the next sync picks up the fix.
- **Use one or the other per sheet:** if a sheet is connected, don't also upload it on the Import page, or its orders will show twice.
- **More than one seller:** for now, duplicate the workflow in n8n (⋯ → Duplicate) once per
  seller, with that seller's code and sheet.
- **Cost:** the n8n Cloud free trial includes 1,000 runs. After that, the Starter plan
  (about €20/month) includes 2,500 runs a month. Every 30 minutes is about 1,450 runs a month per
  seller, so for several sellers change **Every 30 minutes** to every hour (about 730 runs each),
  or run n8n yourself for free later.
- **Disconnecting:** on the Google Sheet page, **Disconnect and remove its orders** deletes that
  sheet's synced orders from First Light (the Google Sheet itself is never touched). Also switch
  the workflow to **Inactive** in n8n.

## If something goes wrong

The Google Sheet page in First Light shows the result of the last sync in plain words. Common ones:

| What you see | What to do |
|---|---|
| "That connection code isn't recognised" | Copy the code again from First Light into **Your settings** (or make a new one). |
| "Couldn't find an order table on that tab" | In **Read your order sheet**, pick the tab that has the orders. It needs a header row like Date, Name, Product, Amount. |
| "SUPABASE_SECRET_KEY is missing" | Add it in Vercel (step 2), then click **Redeploy** in Vercel. |
| The **Send to First Light** box is red with "404" | The address in **Your settings** is wrong. It must end with `/api/sync/google-sheet`. |
| The **Read your order sheet** box is red | Sign in with Google again in that box, and check that this Google account can open the sheet. |

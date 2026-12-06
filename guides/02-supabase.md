# Guide 2 · Supabase: your private database ✦

**Time:** about 25 minutes · **Cost:** free · **You need:** Guide 1 done (your app is live on GitHub Pages).

## What is Supabase?

Supabase gives you a real database in the cloud (a "Postgres" database, the same kind big companies use) plus a login system, all from a dashboard in your browser. Stardust saves each tick, check-in and note there, so your phone and PC always match.

> 💡 Words you'll see:
> - **Project**: your own database, with its own web address.
> - **Table**: like a spreadsheet tab. Stardust uses one table, called `kv`.
> - **SQL**: the language used to give a database instructions. You'll paste one ready-made file and click Run.
> - **RLS (Row Level Security)**: rules that let each logged-in person see only their own rows.
> - **Publishable key**: a public "door handle" for your app. It's safe to share, because RLS plus your login protect the data. The **secret key** is the master key: never put it in the app or on GitHub.

Supabase's screens change from time to time. If a button has moved, look for the same words nearby.

---

## Step 1 · Create your Supabase account

1. Go to **https://supabase.com** and click **Start your project**.
2. Choose **Continue with GitHub** (easiest: you just made that account) and click **Authorize**. Signing up with email works too.

✅ **Check:** you land on the Supabase dashboard.

## Step 2 · Create an organisation and a project

1. If asked to create an **organisation**: name it `Personal`, type **Personal**, plan **Free**, then click **Create organization**.
2. Click **New project** and fill in:
   - **Project name:** `stardust`
   - **Database password:** click **Generate a password**, then **save it in your password manager**. You won't need it day to day, but keep it safe.
   - **Region:** pick the one closest to South Africa. Choose a South Africa or Cape Town option if one is listed; otherwise choose **West EU (London)** or **Central EU (Frankfurt)**.
   - Plan: **Free**
3. Click **Create new project**. Setup takes 1–2 minutes.

✅ **Check:** the project home page shows *Project status* as healthy (green), with no spinner.

## Step 3 · Create the table (paste and run)

1. In the left sidebar, click **SQL Editor** (the `>_` icon).
2. Click **+ New query** (or **New SQL snippet**).
3. On GitHub, open your repo → `supabase` → `schema.sql`. Click the **Copy raw file** button (two overlapping squares, top right of the file), or select all of the text and copy it.
4. Paste it into the big editor box in Supabase.
5. Click **Run** (bottom right), or press Ctrl + Enter.

✅ **Check:** the results panel says **Success. No rows returned**. That's the good outcome: you've created a table, so there are no rows yet.

Then open **Table Editor** in the left sidebar. You should see a table called **kv**, and it shouldn't carry a red *"RLS disabled"* or *"Unrestricted"* warning.

> If Supabase warns that the query contains "destructive operations", that refers to the `drop policy if exists` lines, which make the file safe to run again. Click **Run this query**.

## Step 4 · Create your login (just for you)

You'll create one user, yourself, then lock the door so nobody else can sign up.

1. In the left sidebar, open **Authentication** → **Users**.
2. Click **Add user** → **Create new user**.
3. Enter **your email** and a **strong password** (save it in your password manager).
4. Tick **Auto Confirm User**, so you don't have to click an email link.
5. Click **Create user**.

✅ **Check:** your email appears in the Users list.

## Step 5 · Turn off public sign-ups

1. Still in **Authentication**, open **Sign In / Providers**. (On older screens it's **Providers**, or **Settings** under Configuration.)
2. Find **Allow new users to sign up** and switch it **off**.
3. Click **Save changes**.

Now only the account you made can ever sign in. 🔒

## Step 6 · Copy your two connection values

You need your **Project URL** and your **Publishable key**.

1. Click the **Connect** button at the top of the dashboard, or go to **Project Settings** (⚙ at the bottom of the left sidebar).
2. **Project URL:** under **Data API** (or in the Connect window). It looks like `https://abcdefghijklmnop.supabase.co`. Copy it into a note.
3. **Key:** under **API Keys**, copy the **Publishable key** (it starts with `sb_publishable_`). If you only see *Legacy API keys*, copy the one labelled **anon public** instead (a long code starting with `eyJ`).

> ⚠️ Do **not** copy anything labelled **secret** or **service_role**.

## Step 7 · Paste them into the app (on GitHub)

1. On GitHub, open your repo → `js` → `config.js`.
2. Click the ✏️ pencil (*Edit this file*).
3. Paste your values **between the quotes** so it looks like this:

   ```js
   export const SUPABASE_URL = 'https://abcdefghijklmnop.supabase.co';
   export const SUPABASE_KEY = 'sb_publishable_xxxxxxxxxxxxxxxx';
   ```

   Keep the quotes and the semicolons.
4. Click **Commit changes…** → **Commit changes**.
5. Wait about a minute for Pages to update (the **Actions** tab shows a green tick when it's done).

> 💡 Want to test before editing GitHub? In the app, open **More → Settings & sync**, paste both values into the form and click **Connect**. That saves them on that device only. The `config.js` edit is what connects every device automatically.

## Step 8 · Sign in and check it's working

1. Open your site (`https://USERNAME.github.io/stardust/`) and refresh with Ctrl + F5.
2. Go to **More → Settings & sync**. The form now asks for **Email** and **Password**.
3. Sign in with the user you created in Step 4.
4. The status changes to **Synced** and the dot at the top right turns green ✦.

✅ **Check that the data really reached the database:**

1. In the app, tick a habit on Today.
2. In Supabase, open **Table Editor → kv** and click refresh.
3. You'll see rows such as `day:2026-12-06` and `settings`. That's your tick, safely in the cloud. 🎉

✅ **Check that phone and PC sync:** install the app on your phone ([Guide 3](03-install-on-phone.md)), sign in there once, and the habit you ticked on your PC is ticked on the phone too. Tick something on the phone, switch back to your PC, and it appears within a minute (or straight away when you click back into the window).

---

## Good to know

- **Free-plan pause:** Supabase pauses free projects that go unused for about a week. Opening the app daily keeps it awake. If it ever pauses, log in to supabase.com and click **Restore project**. Your data is kept, and the app keeps saving on your device in the meantime.
- **Offline:** changes save on the device and sync automatically when you're back online.
- **Backups:** **Settings → Download backup** saves everything as one file. It's worth doing once a month.
- **Two devices, same moment:** if you change the same day's data on both devices while offline, the most recent change wins. In practice this almost never matters.

## If something goes wrong

| What you see | Try this |
|---|---|
| "Invalid login credentials" | Check the email and password match Step 4 exactly. You can reset the password in Authentication → Users → ⋯ next to your user. |
| "Email not confirmed" | In Authentication → Users, open your user and confirm them, or delete the user and recreate it with **Auto Confirm User** ticked. |
| Status says "Sync problem: … permission denied" or "relation kv does not exist" | Step 3 didn't finish. Run `schema.sql` again in the SQL Editor. |
| Status stays "on device" | `config.js` may not be saved yet, or the page is showing the old version. Check the file on GitHub, then press Ctrl + F5. |
| "Could not reach Supabase" | You may be offline, or the project is paused (see above). |

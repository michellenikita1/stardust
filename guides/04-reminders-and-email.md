# Guide 4 · Phone reminders and the weekly email ✦

**Time:** about 30 minutes, once · **You need:** Guides 1–3 done (the app is online, you can sign in, and it's installed on your phone)

Stardust can tap you on the shoulder: a good-morning nudge, a gentle habit check, "book instead of a series?", your weekend list on Saturday morning, and payday. Once a week it can also email you a summary of your week.

**How it works, in plain words:** a small program called **stardust-nudges** lives in your Supabase project. Supabase runs it every 15 minutes. It looks at your reminder times, and when one is due it sends the notification to your phone. On your email day it also sends the summary through **Resend**, a free email service.

> 💡 Keep the app open on your PC in one window and Supabase in another. You'll copy things from the app into Supabase.
>
> 🔒 **Everything you copy in this guide is private.** Don't put it in GitHub, WhatsApp or email. It only goes into Supabase.

---

## Step 1 · Make your notification keys (in the app)

1. Open Stardust on your PC and sign in.
2. Go to **Today → Settings → Reminders & weekly email**. (On a PC you can also click **Settings & reminders** at the bottom of the menu on the left.)
3. Scroll to **One-time setup** and click **Make my keys**.
4. Two boxes appear: **VAPID_KEYS_JSON** and **CRON_SECRET**. Leave this page open: you need both in Step 3.

> ⚠️ The VAPID box is shown **only once** and is never saved. If you lose it, click **make new keys**, put the new values into Supabase, and turn reminders on again on each phone.

✅ **Check:** both boxes have long text in them.

## Step 2 · Add two small tables (in Supabase)

1. Open your project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. In the left menu, click **SQL Editor** → **New query**.
3. Open `supabase/stage5.sql` from the Stardust files, copy **all** of it, and paste it in.
4. Click **Run**.

✅ **Check:** it says *Success. No rows returned*. In **Table Editor** you can now see `push_subs` and `push_log`.

## Step 3 · Add the reminder program (in Supabase)

1. In the left menu, click **Edge Functions**.
2. Click **Deploy a new function** → **Via Editor**.
3. Name it exactly: `stardust-nudges`
4. Delete the sample code. Open `supabase/functions/stardust-nudges/index.ts` from the Stardust files, copy **all** of it, and paste it in.
5. Click **Deploy function**. Wait for the green "deployed" message.
6. **Turn off JWT checking.** Open the function's **Details** (or **Settings**) and switch off **Verify JWT** / **Enforce JWT verification**. Click **Save**.
   *Why:* the 15-minute timer doesn't log in. The program has its own lock instead (your CRON_SECRET).
7. **Add the secrets.** In the left menu go to **Edge Functions → Secrets** (on some screens it's under **Project Settings → Edge Functions**). Add these, one at a time, with **Add secret**:

| Name | Value |
|---|---|
| `VAPID_KEYS_JSON` | the whole VAPID box from Step 1, including the `{ }` curly brackets |
| `CRON_SECRET` | the CRON_SECRET box from Step 1 |
| `RESEND_API_KEY` | from Step 4 below (come back and add it) |
| `APP_URL` | your site address, for example `https://USERNAME.github.io/stardust/` (optional: it puts an "Open Stardust" button in the email) |

> 💡 The labels in Supabase move around now and then. If a button has a slightly different name, look for the closest match. The important bits are the function name, JWT checking off, and the secret names spelled exactly as above.

✅ **Check:** your function shows in the Edge Functions list, and the Secrets page lists `VAPID_KEYS_JSON` and `CRON_SECRET`.

## Step 4 · Set up Resend for the email (about 5 minutes)

1. Go to [resend.com](https://resend.com) and click **Get started**.
2. **Sign up with the email address you want the summary sent to.** Until you add a website domain of your own, Resend's free test sender only sends to your own account address, so this keeps things simple.
3. In Resend, go to **API Keys** → **Create API key**. Name it `Stardust`, keep **Sending access**, and click **Add**.
4. Copy the key (it starts with `re_`). It's shown only once.
5. Back in Supabase → **Edge Functions → Secrets**, add it as `RESEND_API_KEY`.

✅ **Check:** the Secrets page now lists `RESEND_API_KEY` as well.

## Step 5 · Start the 15-minute timer (in Supabase)

1. Back in Stardust → **Reminders & weekly email** → **One-time setup**, find **Step 5 · The every-15-minutes timer**. The app has written the code for you, with your own project address and CRON_SECRET in it. Click **Copy**.
   (You only see the code while you're signed in with sync connected.)
2. In Supabase → **SQL Editor** → **New query**, paste it and click **Run**.

✅ **Check:** it shows one row with a number (the job's id). After 15 minutes, **Edge Functions → stardust-nudges → Logs** (or **Invocations**) shows it running, with status **200**.

> 💡 Run the timer code again any time you make new keys. It replaces the old timer, so you never get two.

## Step 6 · Turn reminders on, on your phone

Notifications only work in the **installed** app (Guide 3), not in a browser tab.

1. Open the installed Stardust app on your phone and sign in if asked.
2. Go to **Today → Reminders** (in the row of little links under the title).
3. Tap **Turn on reminders here**. When the phone asks, tap **Allow**.
4. Tap **Send a test from Supabase** (it appears once reminders are on).

✅ **Check:** within a few seconds your phone shows *"It works ✦"*. Do the same on your PC if you want reminders there too.

**Samsung tip:** go to phone **Settings → Apps → Stardust** (or **Chrome**) **→ Battery** and choose **Unrestricted**. Otherwise the phone may hold reminders back to save battery.

## Step 7 · Choose your reminders and your email

On the same page:

- **My reminders:** switch each one on or off, change the time, and tap the day letters to choose the days. The payday reminder uses a day of the month (25 to start with). The period reminder comes the day before your next period is expected, based on your logged dates.
- **My own reminders:** type anything under **Remind me to…** ("Take my vitamins", "Call Gran"), pick a time, and choose every day, weekdays, weekends, or once on a date. Your words become the notification's title, and the optional "extra words" appear underneath.
- **Weekly email:** type the address from Step 4 into **Send it to**. Pick the day and time (Sunday 18:00 to start), and tick what you'd like it to focus on.
- Tap **Preview this week's email** to see exactly what will arrive.

✅ **Check:** on your email day, at your chosen time (give it up to 15 minutes), the summary lands in your inbox. Look in **Spam** or **Promotions** the first time, and mark it as **Not spam** so it arrives properly next week.

---

## If something goes wrong

| What you see | Try this |
|---|---|
| "Sign in to sync first" | Go to Settings and sign in. Reminders are sent from Supabase, so the app needs to be connected. |
| No **Turn on** button, or "not supported" | Open the **installed** app, not a browser tab. On iPhone you need iOS 16.4 or newer, and the app must be on your home screen. |
| The phone said "Block" by mistake | Phone Settings → Apps → Stardust (or Chrome) → Notifications → Allow. Then tap **Turn on** again. |
| The test says "No devices" | Tap **Turn on reminders here** first, on that device. |
| The test fails with an error | Check Step 3: the function name is exactly `stardust-nudges`, and `VAPID_KEYS_JSON` holds the whole box, curly brackets included. |
| The test works, but timed reminders never come | Check Step 5 ran. In the function's **Logs**: **401** means CRON_SECRET doesn't match, so copy it again from the app, update the secret, and run the timer code again. No runs at all means the timer code wasn't run. |
| Reminders arrive at the wrong time | Reminders use the time zone saved on the Reminders page (South Africa to start with). |
| No email | Check that `RESEND_API_KEY` is set, the address in the app is the one you signed up to Resend with, and the **Weekly email** switch is on. Resend's **Emails** page shows every send and any error. |
| You made new keys | Update both secrets in Supabase, run the timer code again, and tap **Turn on** again on each device. |

## Turning it all off

- **One device:** Reminders page → **Turn off here**.
- **The email:** switch off **Weekly email**.
- **Everything:** in Supabase → SQL Editor, run `select cron.unschedule('stardust-nudges');`

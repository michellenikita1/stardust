# ✦ Stardust · my goals dashboard

A calm, phone-first goals and habits app built on Atomic Habits: habit stacking, a 2-minute version of every habit, "never miss twice" chains, and small wins made visible. It's installable on your phone, works on your PC, and syncs between them through your own free Supabase database.

## How it's built (in plain words)

| Piece | What it is | Cost |
|---|---|---|
| **GitHub** | Where your app's files live (the "repo"). | Free |
| **GitHub Pages** | Turns those files into a website at `https://YOUR-NAME.github.io/stardust/`. | Free |
| **PWA** | Short for "progressive web app": a website you can install on your phone's home screen. It opens full-screen and works offline. | Free |
| **Supabase** | Your private online database. The app saves there so your phone and PC show the same data. | Free tier |

The app saves on each device first and syncs when it has signal, so it still works on a plane or in a hiking dead zone.

## Setup guides (do them in this order)

📄 **Easiest: [guides/Stardust-Setup-Guide.pdf](guides/Stardust-Setup-Guide.pdf)** has every step in one printable file, with tick boxes.

1. [GitHub: account, repo and website](guides/01-github.md) (about 20 minutes; skip Step 1 if you already have an account)
2. [Supabase: database, login and connecting the app](guides/02-supabase.md) (about 25 minutes)
3. [Install the app on your phone](guides/03-install-on-phone.md) (about 5 minutes)
4. [Phone reminders and the weekly email](guides/04-reminders-and-email.md) (about 30 minutes)

## Build stages

| Stage | What's in it | Status |
|---|---|---|
| **1. Foundation & Today** | Low/Medium/High day switch, affirmation, check-in (mood, energy, cycle day and phase, water), two morning routines (hair-wash / no-wash) you can reorder and resize, meditation timer and streak, daily tarot pull plus 3-card question spreads, habit stack, evening meditation, today's cleaning tasks, weekly habit grid, cleaning checklist that resets itself, sync, backup, installable app | ✅ Ready |
| **2. Goals & trackers** | Yearly goals (7 areas, OLAPLEX career focus), 30-day challenge, break a bad habit (days strong, urge log, inversion checklist, Rand saved, wins jar), fitness (5 sessions, body coverage, six-pack tracker), reading shelf, adventures, creativity, therapy, second income, finding love, AI learning log, tarot journal | ✅ Ready |
| **3. Food** | 30 a week (your full list plus "Other", resets Monday, auto-ticks from meals you've eaten), 4-week Mon–Fri meal plan, themed weeks (Mexican, Greek, Italian, Asian) with 24 recipes for one that share ingredients, favourites and ratings that shape future weeks, shopping list grouped like Smart Shopper, "can't get" items (leave out, swap, or change the meals) | ✅ Ready |
| **4. Plan, money & heart** | Weekly planner (week goal, 04:45–21:30 time blocks, Mon–Sun + Extra), budget in Rand (income, planned vs actual, no-spend days, impulse log), bond payoff tracker in Yearly goals, manifestation planner with look-back, dopamine menu, wins jar, weekly review, Sunday reset, brain dump. Also: night reading replaces journaling, with reading minutes; custom length for hikes | ✅ Ready |
| **5. Nudges** | Phone reminders (morning, habit check, reading, weekend list, Sunday reset and review, payday, period heads-up, water and spending, each with its own time and days), the weekly summary email with focus areas you choose, the bottom tabs grouped into sections, and a weekend to-do list on Today | ✅ **Ready to test** |

## ✅ Update 6 test checklist (Old love, new love)
- [ ] Goals → Finding love: your intention is still there. Below it, start **Old love, new love** (9 short steps, saved as you go).
- [ ] Finish it: your old pattern and new pattern show on a card. Tap "I noticed the old one" or "I did the new one", and Undo takes the last tap back.
- [ ] The small experiment shows under Do Hard Things.
- [ ] With a Therapy PIN set, the exercise is locked too. Your intention stays visible.

## ✅ Update 5 test checklist (whole packs, tap-to-add 30, nutrients tab)
- [ ] Food → Shopping: costs are whole packs. Nuts, oil, spices and rice show "already in your cupboard · R 0" in the weeks after you buy them, and the card shows all 4 weeks plus the average.
- [ ] Food → 30 a week: tap a chip to add it, double-tap if you had it again (×2), tap a dark chip to take it off, and Undo puts it back. Search filters the chips and finds other foods.
- [ ] Every different food counts as 1.
- [ ] Food → Nutrients: nutrients, activity, protein target, "To boost next week" and "Tips from your week".
- [ ] Food → Gut reset → Rebuild the week: about 30–35 different foods, a ferment every day.

## ✅ Update 4 test checklist (food log, gut reset, pattern finder, hard things)
- [ ] Food → 30 a week: search "apples", tap Red apple. It counts once, however many times you tap. Herbs and spices count ¼.
- [ ] Tick a meal as eaten on the Meal plan: its foods appear under "This week".
- [ ] Tap "show" on Nutrients & activity: 15 nutrients, your activity, protein target, and ideas for anything low.
- [ ] Food → Gut reset: start a week, open a recipe, tap an ingredient to exclude it, try "swap" and "Log this meal".
- [ ] Start a ferment jar: a "Check your jar" nudge appears in Reminders.
- [ ] Heart → Therapy: run the pattern finder. Set a PIN under Privacy & PIN, leave the app, come back: it asks for the PIN.
- [ ] Today: type a hard thing you did and tap "I did it". The wins count goes up.
- [ ] Fitness: log a hike with km; it shows in the weekly summary.

## ✅ Update 3 test checklist (food costs, my recipes, planner, AI tool)

- [ ] Food → Shopping shows **About R… this week** against your budget (R3 000 a month ≈ R692 a week). Each item says how many packs to buy (e.g. "1 × 1 kg bag") and what's left over.
- [ ] Tap a price, change it to what your till slip says, and Save. The weekly total changes, and the price is kept for next time.
- [ ] Under **Prices & budget**, switch between Checkers and Woolworths, and change your monthly food budget.
- [ ] The **Use it up** card lists leftovers with ideas, and other recipes that use them.
- [ ] **Budget week: make it cheaper** (Meal plan or Shopping tab) swaps in meals that share ingredients, and the toast shows before → after. **undo** brings back the old plan.
- [ ] **Log this shop in my budget** adds the amount under Groceries in Money → Budget.
- [ ] Food → Recipes → **Add my own recipe**. Paste an ingredient list (one per line), tap **Fill in the ingredients**, check the amounts, and save. It shows under **✦ Mine** and you can put it on the meal plan.
- [ ] The Weekly planner is now in the **Today** section (Today → Planner). Money just has money things.
- [ ] Today → **AI tool of the week** (tap its button if it's hidden). "I tried it" adds it to your AI log. "Show me another" skips it. Goals → Trackers → AI has the full list, and you can add your own tools.

## ✅ Stage 5 test checklist

- [ ] The bottom tabs are now **Today, Goals, Food, Money, Heart**. Each opens its own menu, and pages inside a section have a **‹ back** link (phone only).
- [ ] Today has a row of buttons at the top, one per box. Tap one to show or hide that box (food, fitness, tarot, cleaning and AI start tucked away). Tap **arrange** to move boxes up or down. Your order is saved and syncs to your other devices.
- [ ] Today shows a **Weekend to-do** card. Add a few things, tick one (sparkles!), and delete one. From Friday to Sunday it moves near the top. Next weekend, "Bring over" copies what you didn't finish.
- [ ] Today → **Reminders**: switch reminders on and off, change a time, and tap day letters. Leave the page and come back: your changes are still there.
- [ ] Under **My own reminders**, add one that repeats (e.g. "Take my vitamins", weekdays at 07:15) and one for a single date. Edit the words, tap day letters, and delete one.
- [ ] Follow [Guide 4](guides/04-reminders-and-email.md). **Send a test from Supabase** arrives on your phone.
- [ ] Next morning, the good-morning reminder arrives at your wake-up time (up to 15 minutes later).
- [ ] Type your email address in **Weekly email**, tap **Preview this week's email**, and on your email day the summary arrives.

## ✅ Stage 4 test checklist

- [ ] Habits: "Read at night" is there and Journaling is gone. On Today, type minutes next to a reading habit: it ticks itself, and Trackers → Reading shelf shows your reading time.
- [ ] Food → Shopping: tap **can’t get** on an item. Try "Leave it out", a swap, and "Change the meals". The Meal plan tab shows what you couldn’t get, with undo.
- [ ] Fitness → Log → Weekend → Hike: the hours and minutes boxes open. Save 3h 15m and it shows as "3h 15m".
- [ ] Yearly goals → Wealth → **Track paying off my bond**. Add the starting amount, today’s balance, monthly payment and interest rate. You see your payoff month. "Update balance" moves the bar.
- [ ] More → Weekly planner: set this week’s goal (it shows on Today), tap "Add my morning routines", type into a time slot.
- [ ] More → Budget: add your income, plan a few categories, tap "paid" on the bond, log a spend and an impulse buy, tick a no-spend day.
- [ ] More → Manifestation: write your wish and affirmation (the affirmation shows on Today all week), let go of a belief, tick an action.
- [ ] More → Dopamine menu, Wins jar, Weekly review, Sunday reset, Brain dump all open. On Sundays, Today shows a Sunday reset card.
- [ ] Food → 30 a week: add a food and pick its category. It appears in that category every week.
- [ ] Trackers → Reading: add a book and an audiobook to **Read next**. Tap **start** and it moves onto your shelf.
- [ ] Budget → **Payslip & benefits**: tap "Read my payslip" and choose your PDF (or type the numbers). Check every number, especially commission and net pay. Next month, everything is copied over except commission.
- [ ] Budget → This month: plan your categories. The 50/30/20 chart fills in, and you get called out when needs go over 50%, wants over 30%, or savings under 20%. Switch between Plan and Actual.
- [ ] Budget → **Adventure Jar**: set a yearly goal and add a deposit. A purple star drops into the jar.
- [ ] On your phone, open anything from a section menu. A **‹ back** link sits above the page title.

## ✅ Stage 1 test checklist

On your PC first, then on your phone:

- [ ] The Today page opens with today's date and an affirmation.
- [ ] Switching Low / Medium / High changes the habit and routine wording (Low = 2-minute versions).
- [ ] Ticking a habit gives a neon glow and a burst of ✦ sparkles, and the "small wins" number goes up.
- [ ] Choosing a cycle phase shows a hint. Ovulatory suggests a High day.
- [ ] The meditation timer counts down, chimes and ticks itself off.
- [ ] "Draw one for me" pulls a tarot card and shows its meaning, and your reflection is still there after a refresh.
- [ ] Habits → add a habit with three versions. It appears on Today.
- [ ] Home → tick a weekly task. Edit mode lets you rename, reorder, delete and add.
- [ ] After setting up Supabase: tick something on your PC, open the app on your phone, and the tick is there within a minute.

## About phone reminders and the weekly email

- **Reminders work in the installed app:** on Android (Chrome), on PC, and on iPhone with iOS 16.4 or newer once it's on the home screen. A small Supabase "Edge Function" (`supabase/functions/stardust-nudges/index.ts`) checks every 15 minutes and sends whatever is due. It's free, and nothing runs on your PC.
- **Weekly email:** the same function sends your summary through **Resend** (free tier). You choose the address, the day and what it focuses on under Today → Reminders. The address is saved in your private Supabase data, never in these files.
- Stage 5 files: `supabase/stage5.sql`, `supabase/functions/stardust-nudges/index.ts`, `js/reminders.js`, `js/email.js`, `js/sections.js`, `js/pages/reminders.js`.
- Your notification keys and Resend key go **only** into Supabase secrets, never into GitHub.

## Privacy

- Nothing personal is stored in these files. Your data lives only in your Supabase database, locked to your login by Row Level Security (see `supabase/schema.sql`).
- Therapy entries (pattern finder, Old love, new love, and sessions) and your body details (weight) **never leave your phone**: they are saved on the device only, not synced to Supabase, and can be locked with a PIN (Heart → Therapy → Privacy & PIN). They are included in Settings → Backup, so keep that file somewhere private. Food logs and gut check-ins sync to your private Supabase like everything else.
- The key in `js/config.js` is the **publishable** key. It's designed to be public, so it's fine for anyone to see it. Never put the *secret* / *service_role* key in this repo.

## Updating the app later

When a new stage arrives: upload the changed files to GitHub (Add file → Upload files), **but leave out `js/config.js`** so your Supabase connection isn't overwritten. Then close and reopen the app on your phone. Each stage changes `VERSION` in `sw.js` so your phone fetches the new files.

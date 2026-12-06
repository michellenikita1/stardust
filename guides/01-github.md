# Guide 1 · GitHub: account, repo and website ✦

**Time:** about 20 minutes · **Cost:** free · **You need:** a PC with Chrome or Edge, and your Stardust project folder.

## What is GitHub?

GitHub is a website for storing a project's files with a full history, so every change is saved and can be undone. Developers use it every day. You'll use two parts:

- A **repository** (or "repo"): a folder on GitHub that holds your app's files.
- **GitHub Pages**: a free feature that publishes those files as a real website.

> 💡 Words you'll see: a **commit** is a saved change, like pressing Save with a note attached. **main** is the name of your repo's main version (its "branch").

---

## Before you start: public or private repo?

You asked for a private repo. Here's the catch: **on a free GitHub account, Pages only publishes public repos.** Publishing a private repo needs GitHub Pro (about US$4 a month).

**My recommendation: make the repo public.** Here's why that's safe:

- The repo holds only the app's code: no diary entries, ticks, money or notes.
- All of your data lives in Supabase, locked behind your own login.
- The key in `js/config.js` is the *publishable* key, which Supabase designed to be public.

If you'd still rather keep it private, choose **Private** in Step 2 and upgrade to GitHub Pro before Step 4. Everything else is the same.

---

## Step 1 · Create your GitHub account

1. Go to **https://github.com/signup**.
2. Enter your email, create a password and pick a **username**. Choose it carefully: it becomes part of your app's web address (`https://USERNAME.github.io/stardust/`). Something short like `michellestars` works well.
3. Do the puzzle check, then enter the code GitHub emails you.
4. If GitHub asks questions about how you'll use it, you can skip them. If it offers plans, choose **Free**.

✅ **Check:** you can see your GitHub dashboard with your profile picture (top right).

> 🔐 Turn on two-factor authentication when GitHub asks (profile picture → **Settings** → **Password and authentication**). It keeps your account safe.

## Step 2 · Create the repository

1. Click the **+** at the top right → **New repository**.
2. Fill in the form:
   - **Repository name:** `stardust` (lowercase, no spaces)
   - **Description:** `My goals dashboard` (optional)
   - **Public** (see the note above)
   - Leave **Add a README file** *unticked*. You already have one.
3. Click the green **Create repository** button.

✅ **Check:** you see a page titled *Quick setup* with your new, empty repo.

## Step 3 · Upload the app's files

1. On that Quick setup page, click the link **uploading an existing file**. (Later on, it's **Add file → Upload files**.)
2. Open your Stardust project folder in File Explorer. Select these items:
   - `index.html`, `manifest.webmanifest`, `sw.js`, `README.md`
   - the folders `css`, `js`, `icons`, `guides`, `supabase`
   - **Skip** the `.claude` folder if you see one. It only matters on my side.
3. Drag them all onto the GitHub page, onto the box that says *Drag files here*. Wait until every file shows in the list (about 25 files).
4. Scroll down to **Commit changes**. In the first box type `Stage 1: foundation`, then click the green **Commit changes** button.

✅ **Check:** your repo page lists the folders `css`, `js` and the rest, plus `index.html`. Click into `js`: you should see `app.js`, `store.js` and a `pages` folder.

> ⚠️ If the folders came through empty or flattened, drag the folders in again on their own. Chrome and Edge both support dragging folders.

## Step 4 · Switch on GitHub Pages (your website)

1. In your repo, click **⚙ Settings** (the top tab bar, far right).
2. In the left menu, under *Code and automation*, click **Pages**.
3. Under **Build and deployment** → **Source**, choose **Deploy from a branch**.
4. Under **Branch**, choose **main**, leave the folder as **/ (root)**, then click **Save**.
5. Wait 1–2 minutes and refresh the page. A box appears at the top: **"Your site is live at https://USERNAME.github.io/stardust/"**.

✅ **Check:** click **Visit site**. You'll see Stardust's Today page with today's date and an affirmation. 🎉

> 💡 To watch it publish, open the **Actions** tab. A yellow dot means it's working, a green tick means it's live.

## Step 5 · Try it

- Tick a habit and watch it sparkle.
- Refresh the page: your tick is still there, saved on this device.
- The little dot at the top right says **on device**. Once Supabase is set up (Guide 2), it will say **synced**.

Bookmark the address. Next: **[Guide 2 · Supabase](02-supabase.md)**.

---

## Updating a file later (you'll do this in Guide 2)

1. In your repo, click the file (for example `js` → `config.js`).
2. Click the ✏️ pencil icon (*Edit this file*) at the top right of the file.
3. Make your change, then click **Commit changes…** → **Commit changes**.
4. The website updates within about a minute. On your phone, close the app fully and reopen it.

## If something goes wrong

| What you see | Try this |
|---|---|
| **404** on the site address | Wait 2 more minutes. Check the address ends in `/stardust/` and that `index.html` is in the top level of the repo, not inside another folder. |
| Blank cream page | You may have uploaded only some files. Check `js/pages/` contains five files. |
| The old version keeps showing | Refresh the page with Ctrl + F5 on PC. On your phone, close the app fully and reopen it. |

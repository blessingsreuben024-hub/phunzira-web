# Phunzira — deployment guide

This is a real, standalone website version of Phunzira. Unlike the version
that only runs inside Claude, this one has its own database and can be
hosted at a real web address that anyone (including search engines) can
eventually reach.

It's built with **React + Vite** (the app) and **Supabase** (the free
database and file storage for accounts, videos, past papers, and
uploaded files). Hosting is done for free on **Vercel**.

Budget about 30–45 minutes the first time. None of the accounts you need
(Supabase, Vercel, GitHub) require payment for this project's scale.

---

## Part 1 — Create your database and file storage (Supabase)

1. Go to **supabase.com**, sign in, and open your **Phunzira** project (or
   click **New project** to make one; pick the region nearest Malawi that
   is offered, e.g. Europe).
2. Open **SQL Editor → New query**, paste everything from the file
   `supabase-setup.sql` in this project, and click **Run**. This creates the
   `app_data` table (accounts, videos, books, papers, access, settings) and
   a storage bucket called `materials` (your uploaded files).
3. Open **Project Settings → API**. Copy the **Project URL** and the
   **anon public** key. Never copy the `service_role` key into this app.
4. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_ANON_KEY` (plus your owner login, see Part 2).
5. On Vercel add the same four variables under **Settings → Environment
   Variables**, then **Redeploy**.

Firebase is no longer used. If you had data in Firebase it does not move
across automatically; re-add it in the Owner side.

## Part 2 — Set your owner login (NOT in the code any more)

Only you can upload, set prices, and unlock or lock materials. Your login
is read from two environment variables, so it is no longer written in the
source code:

- **On your computer:** copy `.env.example` to `.env` and put your own
  username and a long private password in it.
- **On Vercel:** Project → **Settings → Environment Variables**, add
  `VITE_ADMIN_USERNAME` and `VITE_ADMIN_PASSWORD`, then **Redeploy**.

Sign in with those details on the normal Sign in screen. There is no
"teacher" button for students to see. If the variables are missing, nobody
can log in as owner.

## How it works

- **Everyone** first sees Sign in / Sign up. New accounts are always
  students and choose Form 1–4.
- **Students** only see Books, Videos and Past papers for their own form.
  Free items (price 0) are open. Paid items show a lock.
- **To pay:** the student sends money (Airtel Money / TNM Mpamba), then taps
  "Send proof on WhatsApp" which opens a chat to your number with the
  details filled in.
- **You** open the Owner side → **Student access**, choose the student and
  the material, set the number of days, and press **Unlock**. When the days
  run out the material locks by itself. You can also press **Lock now** at
  any time.
- Set your WhatsApp, Airtel and TNM numbers in **Settings**.

## Part 3 — Test it on your own computer (optional but recommended)

You'll need [Node.js](https://nodejs.org) installed (the free LTS version).

```bash
npm install
npm run dev
```

Open the local address it prints (usually `http://localhost:5173`) in your
browser and try signing up, logging in as admin, and adding a video.

## Part 4 — Put it on the internet (Vercel, free)

The easiest path, no command line required:

1. Create a free account at **github.com** if you don't have one.
2. Create a new repository and upload this whole project folder to it
   (GitHub's website lets you drag-and-drop files if you don't want to use
   git commands).
3. Create a free account at **vercel.com**, choosing "Continue with GitHub".
4. Click **Add New → Project**, select the repository you just created,
   and click **Deploy**. Vercel automatically detects it's a Vite project.
5. After a minute or two, Vercel gives you a live URL like
   `https://phunzira.vercel.app` — that's your real website.

## Part 5 — A custom domain (optional)

In your Vercel project, go to **Settings → Domains** and you can either:
- buy a domain there directly (e.g. `phunzira.com`), or
- buy one cheaply elsewhere (Namecheap, GoDaddy) and point it at Vercel
  by following the DNS instructions Vercel shows you.

A `.mw` domain, if available to you, would suit a Malawi-focused site.

## Part 6 — Getting found on Google/Chrome search

Being online doesn't mean it shows up in search results right away.
To speed that up:

1. Go to **Google Search Console** (search.google.com/search-console),
   add your site's URL, and verify ownership (Vercel/your domain provider
   will show you how).
2. Submit your homepage URL there and ask Google to crawl it.
3. Share the link a few places (WhatsApp groups, school notice boards
   with a QR code, etc.) — inbound links and traffic help search engines
   notice a new site faster.

Indexing typically takes anywhere from a few days to a few weeks, and
isn't something anyone can fully guarantee or control.

---

## Security, honestly

This project is a working prototype, not a bank-grade system. Before you
rely on it for real students and real money at any scale, be aware:

- **Student passwords are hashed**, but the check happens in the browser.
  A proper version would use Supabase Auth.
- **The database rules in `supabase-setup.sql` let anyone with your public
  anon key read and write the data and upload files.** The key is visible in
  the website's code (normal for web apps), so there is no real access
  control yet. A hardened version would use Supabase Auth and rules that
  check *who* is writing.
- **Uploaded files are in a public bucket.** Anyone who gets a file's link
  can open it, even if the app shows it as locked. Truly private paid files
  need a private bucket with signed links and logins.
- **Your owner password is inside the built website files** (that is how
  Vite environment variables work). Moving to Supabase Auth fixes this.
- **Deleting an item in the app removes it from the app, but its file stays
  in the `materials` bucket.** Delete old files in Supabase → Storage.
- **Free plans have limits** on total storage and on the size of one file.
  Check the current limits on supabase.com/pricing. Long videos may be too
  big; for those you can still paste a YouTube link instead.
- **Payments are verified manually by you**, not automatically by
  Airtel/TNM.

Start with a small trusted group of students, and treat "harden the
security" as the next project once people actually use this.

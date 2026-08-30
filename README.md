# Phunzira — deployment guide

This is a real, standalone website version of Phunzira. Unlike the version
that only runs inside Claude, this one has its own database and can be
hosted at a real web address that anyone (including search engines) can
eventually reach.

It's built with **React + Vite** (the app) and **Firebase Firestore** (the
free shared database that stores accounts, videos, past papers, and
payment requests). Hosting is done for free on **Vercel**.

Budget about 30–45 minutes the first time. None of the accounts you need
(Firebase, Vercel, GitHub) require payment for this project's scale.

---

## Part 1 — Create your database (Firebase)

1. Go to **console.firebase.google.com** and sign in with a Google account.
2. Click **Add project**, give it a name (e.g. "phunzira"), and finish the
   setup wizard (you can turn off Google Analytics, it isn't needed).
3. In the left sidebar: **Build → Firestore Database → Create database**.
   Choose **Start in production mode**, pick a location close to Malawi
   (e.g. `europe-west` or whichever is offered nearest you), and create it.
4. Still in Firestore, click the **Rules** tab and replace the contents
   with:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /phunzira/{document} {
         allow read, write: if true;
       }
     }
   }
   ```

   Click **Publish**. (This makes the app's data open to anyone who has
   your project's web address — there's no real user-level security here.
   That's fine for a small pilot with a handful of trusted students; see
   "Security, honestly" below before you scale this up.)

5. Back in the project overview page, click the **web icon (`</>`)** to
   register a web app. Give it any nickname. Firebase will show you a
   config object that looks like this:

   ```js
   const firebaseConfig = {
     apiKey: "AIza...",
     authDomain: "phunzira-xxxx.firebaseapp.com",
     projectId: "phunzira-xxxx",
     storageBucket: "phunzira-xxxx.appspot.com",
     messagingSenderId: "...",
     appId: "...",
   };
   ```

6. Open `src/firebase.js` in this project and replace the placeholder
   `firebaseConfig` values with your real ones.

## Part 2 — Change the admin password

Open `src/App.jsx`, find this near the top:

```js
const ADMIN_USERNAME = "blessings";
const ADMIN_PASSWORD = "CHANGE-ME-BEFORE-LAUNCH";
```

Change `ADMIN_PASSWORD` to something only you know. This file will be
publicly readable once deployed, so treat this the way you'd treat a
default router password — change it before anyone else can see the code.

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

This project is a solid working prototype, not a bank-grade system. Before
you rely on it for real students and real money at any scale, be aware:

- **Passwords aren't encrypted.** They sit in the database as plain text.
  A proper version would hash passwords or use Firebase Authentication.
- **The Firestore rules above allow anyone to read or write all data** if
  they find your project's public config (which is visible in the site's
  source code — that's normal for web apps, but it means there's no real
  access control here). A hardened version would add Firebase
  Authentication and rules that check *who* is writing, not just allow
  everyone.
- **Payments are verified manually by you**, not automatically by
  Airtel/TNM. That's actually the realistic option for a solo creator
  without a business merchant account — just know it doesn't scale past
  the point where you can personally check payments quickly.

None of this means don't use it — it means start with a small trusted
group of students, and treat "harden the security" as the next project
once you know people actually want to use this.

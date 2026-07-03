# Dr. Bhavesh Chaudhary — Website + Admin Panel

This project now includes a **real backend admin panel** so you can edit website
content through a secure login — no code editing required.

## What you need

- [Node.js](https://nodejs.org) version 16 or newer. That's it.
- **No `npm install` needed** — the server uses zero external packages.

## Run it

```bash
cd drbhavesh
node server.js
```

Then open:

- **Website** → http://localhost:4000
- **Admin panel** → http://localhost:4000/admin

> Tip: to use a different port, run `PORT=8080 node server.js`.

## First login

| Username | Password |
|----------|----------|
| `admin`  | `admin123` |

**Change this immediately** after signing in: open the **Account** tab and set a new password.

## What the admin can manage

- **Hero & intro** — the eyebrow line, name/title, role tags, lead paragraph,
  both button labels, and the three hero metrics on the home page.
- **Stats / metrics** — the “The impact, in numbers” section. Add, edit, or remove metrics.
- **Courses & prices** — add / edit / delete Academy courses. Prices automatically
  sync to the Razorpay checkout, so updating a price here updates it everywhere.

Changes save instantly to the database and appear live on the website on the next
page load.

## Where content is stored

Everything lives in **`data/db.json`** (created automatically on first run). It holds:

- your content (hero, stats, courses),
- the admin user with a **scrypt-hashed** password,
- a randomly generated session secret.

To back up your content, copy `data/db.json`. To start fresh, delete it and restart
(or use **Account → Reset to defaults** inside the panel).

## How it works (security)

- Passwords are hashed with Node's built-in **scrypt** (never stored in plain text).
- Login creates an **HMAC-signed, httpOnly session cookie** (12-hour expiry).
- The `data/` folder and server source are never served as static files.

## Deploying

This is a normal Node app. Host it anywhere that runs Node (Render, Railway,
a VPS, etc.). Set a `PORT` env var if your host requires it. Keep `data/db.json`
on a persistent disk so content survives restarts.

## Opening without the server

If you just double-click the HTML files (`file://`) the site still works and shows
its built-in content — the admin features simply require the server to be running.


---

## 💳 Payments & selling courses (Razorpay)

The site can take real payments and automatically send buyers to your course.

### One-time setup
1. Create a free account at **razorpay.com** and complete KYC / activation (required to accept live money). Only you can do this.
2. In the Razorpay Dashboard go to **Settings → API Keys → Generate Key**. You get a **Key ID** (starts with `rzp_live_` for real money, or `rzp_test_` to trial it) and a **Key Secret** (shown once — copy it).
3. Start the site (`node server.js`), open **/admin**, sign in, and go to the **Payments** tab.
4. Paste the **Key ID** + **Key Secret**, set the business name, tick **Accept live payments**, and Save. The status turns to **● Live**.
5. Go to **Courses & prices**, open each course, and fill in **Course access link** — the URL where a buyer should land after paying (your members area / course platform / Google Drive folder / Notion page, etc.).

### What happens when a student buys
1. They click **Enroll** on a course and enter name + email (+ phone).
2. The **server** creates a Razorpay order (the price is taken from your saved course price — it cannot be tampered with in the browser).
3. Razorpay checkout opens (UPI, cards, netbanking, wallets).
4. After paying, the **server verifies the payment signature** before granting anything.
5. The buyer is **redirected to that course's access link**, and the purchase is saved.

### Enrollments tab
Every verified purchase appears under **Enrollments** — date, student name/email/phone, course, amount, and Razorpay payment ID. Use this to grant access / email the student. You can remove a record with ✕.

### Notes
- The **Key Secret is stored only on your server** (`data/db.json`) and is never sent to the public website.
- If the server is off or payments aren't switched on, the Enroll button falls back to a polite "reserve your place" email flow, so the site never looks broken.
- For fully automated access (instead of a redirect), add a Razorpay **webhook** to your server later — the verification logic is already in place.


---

## The Reversal Academy — student learning platform (`/learn`)

This is the private members' area where people who buy a course actually watch and read it. It is built into the same Node server — no extra setup.

### How a student gets in
1. They pay for a course on the website. After Razorpay confirms the payment, the server automatically:
   - creates their student account,
   - gives them access to that course,
   - shows them a **6-character access code** on the confirmation screen, and
   - signs them straight into the platform.
2. To come back later they go to **`/learn`** and sign in with their **email + access code** (no password to remember).

### What students see
- **Dashboard** — a welcome, a "continue where you left off" card with a progress ring, and all the courses they own.
- **Course page** — the full curriculum (modules → lessons) with ticks for completed lessons and a "resume" button.
- **Lesson player** — video (YouTube / Vimeo / MP4) or written lessons, a sticky curriculum sidebar, a "mark complete" button, and next/previous navigation. Progress is saved automatically.

### Managing it from Admin
Open the admin panel (`/admin`) and use the two new areas:

- **Courses & prices → open a course → "Edit curriculum"**
  Build the modules and lessons each course contains. For every lesson you can set:
  - a title and a duration label (e.g. "8 min"),
  - the type: **Text** (written notes) or **Video** (paste a YouTube/Vimeo/MP4 link),
  - the lesson body. Text lessons support light formatting: `## heading`, `- bullet`, and `**bold**`.
  Every course already ships with a starter curriculum you can edit or replace.

- **Students & access**
  - See everyone with access, their **access code**, which courses they own, and when they joined.
  - **Grant access manually** (name + email + course) — useful for refunds, gifts, or offline sales. A code is generated instantly; share it with the student so they can sign in at `/learn`.
  - Remove a student to revoke their access.

### Good to know
- Access codes never expire; student sign-in sessions last 45 days.
- All student data lives in your own `data/db.json` — nothing leaves your server.
- The curriculum source files in `/lib` are never served to the public.


---

## Demo mode (for showcasing without real payments)

**This build ships with Demo mode ON**, so the entire journey works out of the box — no Razorpay account, keys, or KYC needed.

What happens in Demo mode:
1. A visitor clicks **Enroll** on any course.
2. They enter name + email and click **Complete enrollment** (a small “Demo mode — no real charge” note is shown).
3. They see a realistic **“Processing… → Payment confirmed!”** screen with their **access code**.
4. They’re **signed straight into the Academy at `/learn`** with the course unlocked.
5. The enrollment + student appear in the **Admin panel** (Enrollments + Students), exactly like a real sale (payment ref is tagged `DEMO-…`).

This is perfect for showing the doctor the complete experience end-to-end.

**Switching to real payments later:** Admin → Payments → add Razorpay **Key ID + Secret**, **untick Demo mode**, **tick “Accept live payments.”** Real Razorpay checkout then takes over automatically. (Demo mode only ever runs while live payments are off, so it can never interfere with real transactions.)

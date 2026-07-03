# Dr. Bhavesh Chaudhary — “VERDA” Brand Ecosystem (v2)

A fully responsive, 11-page premium website positioning Dr. Bhavesh Chaudhary as a globally respected doctor, educator, speaker, researcher and healthcare entrepreneur — built to feel like a luxury editorial brand, not a hospital or clinic site.

---

## What changed in this redesign (v2)

This is a **complete redesign** from the first version:

- **New concept & layout** — every page has a distinct, magazine-style layout. No two sections are reused.
- **New colour system (“VERDA”)** — a warm, modern palette built around **emerald / forest green + bone + honey gold** (the old ivory/copper scheme is gone, and there is deliberately no “hospital blue”).
- **New typography** — *Space Grotesk* (modern geometric display), *Fraunces* (editorial italic accent) and *Inter* (clean body).
- **Real images everywhere** — the site was looking empty, so every page now uses rich photography (loaded from the Unsplash CDN) with cinematic overlays, parallax and hover motion.
- **Luxury motion** — cinematic loader with animated monogram, custom cursor (desktop), full-screen menu reveal, scroll reveals, animated counters and smooth page transitions.

---

## The 11 pages

| # | File | Page |
|---|------|------|
| 01 | `index.html` | Home |
| 02 | `about.html` | About |
| 03 | `diabetes-reversal.html` | Diabetes Reversal |
| 04 | `success-stories.html` | Patient Success Stories |
| 05 | `academy.html` | The Academy |
| 06 | `course.html` | Individual Course — The Reversal Method™ |
| 07 | `knowledge-library.html` | Knowledge Library (magazine) |
| 08 | `media.html` | Media & Speaking |
| 09 | `research.html` | Research & Publications |
| 10 | `consultation.html` | Book a Consultation |
| 11 | `contact.html` | Contact |

Shared assets:
- `assets/css/main.css` — the VERDA design system (tokens, type, components, nav, footer, motion).
- `assets/js/main.js` — loader, cursor, navigation, menu, reveals, counters, parallax, page transitions.

---

## Colour tokens

```
--bone:#F3F1EA   --bone-2:#EBE7DC   --sand:#DBD4C4
--forest:#0E3B2E --forest-2:#124A38 --pine:#1B6048
--jade:#3E8E6B   --mint:#AAC8B5
--honey:#D39A4E  --honey-2:#C2853A
--ink:#0C1712    --muted:#5E665C    --faint:#8B9185
```

## Fonts

- Display / headings: **Space Grotesk**
- Editorial accent (italic): **Fraunces**
- Body / UI: **Inter**

All three load via a single Google Fonts `<link>` on every page.

---

## How to use

1. Unzip the folder.
2. Open `index.html` in any modern browser — no build step or server required.
3. Navigate using the top menu (the menu button opens the full-screen navigation).

The site is fully responsive (desktop, tablet, mobile).

---

## A note on images

Images are loaded directly from the **Unsplash CDN**, so they appear instantly when you open the pages with an internet connection. Every image has a graceful fallback: if an image can’t load, it degrades to an elegant coloured panel instead of a broken icon — so the layout always looks intentional.

If you’d like, these can later be swapped for **bespoke, AI-generated or professionally shot photography** of Dr. Bhavesh and the clinic for a fully owned image library.

---

## Content notes

All names, statistics, quotes, contact details and addresses are **placeholders** for demonstration. Replace them with real information before going live:
- Email: `care@drbhaveshchaudhary.com`, `press@drbhaveshchaudhary.com`
- Phone: `+91 90000 00000`
- Address: Bodakdev, Ahmedabad, Gujarat 380054, India

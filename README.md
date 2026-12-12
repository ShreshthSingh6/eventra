<div align="center">

# Eventra

**Every event, one place.**
A full event management system for colleges, clubs and communities: discover events, register in seconds, carry a QR ticket, get live updates, and check in at the door.

[Live demo](#) · [Try it in 2 minutes](#try-it-in-2-minutes) · [Design decisions](DESIGN.md) · [Pitch script](PITCH.md)

![React](https://img.shields.io/badge/React-19-1c1917?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-1c1917?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-1c1917?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-1c1917?logo=tailwindcss&logoColor=white)
![Deployed on Vercel](https://img.shields.io/badge/Deployed-Vercel-1c1917?logo=vercel&logoColor=white)

<img src="docs/screenshots/01-discover.png" alt="Eventra discover page" width="100%" />

</div>

---

## Contents

- [The problem](#the-problem)
- [The solution](#the-solution)
- [What makes it different](#what-makes-it-different)
- [Screens](#screens)
- [Try it in 2 minutes](#try-it-in-2-minutes)
- [Design](#design)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Roadmap](#roadmap)
- [Team](#team)

---

## The problem

Most campus and community events still run on scattered tools: a Google Form for sign-ups, a spreadsheet for the attendee list, a WhatsApp group for updates, and a paper list at the door.

| Who | What goes wrong |
|---|---|
| **Participants** | Miss venue or time changes, forget what they signed up for, have no ticket or proof of attendance |
| **Organisers** | Can't see live numbers, overbook or underfill, check people in slowly by hand, and lose seats to no-shows that a waitlist could have filled |

## The solution

Eventra covers the whole event lifecycle in one web app: **publish → register → update → check in → follow up**.

<table>
<tr>
<td width="50%" valign="top">

### For participants
- **Discover** events by search, category, date, format, popularity or seats left
- **Event pages** with schedule, host, live seat count and countdown
- **One-step registration**, including custom questions, which issues a **QR ticket**
- **Waitlist** with a live queue position
- **My Tickets** for upcoming, past and cancelled tickets
- **Notifications** for confirmations, changes and announcements
- **Add to calendar** (Google or `.ics`) and **share**
- **Cancel** a registration yourself, which frees the seat for the next person
- **Rate the event** and download a **participation certificate**

</td>
<td width="50%" valign="top">

### For organisers
- **Dashboard**: live KPIs and a 14-day registration trend
- **Create and edit events** with a live preview, drafts, publish, cancel and delete
- **Custom registration questions** (short text or dropdown)
- **Attendee management**: search, filter, approve from the waitlist, cancel, **export CSV**
- **Broadcast announcements** to every registrant
- **QR door check-in** with the phone camera or by typing the code
- **Insights**: colleges, answers to your questions, arrival timeline, feedback
- **Demo reset** for clean presentations

</td>
</tr>
</table>

## What makes it different

1. **Smart waitlist with auto-promotion.** When a confirmed attendee cancels, the next person in line is confirmed and notified straight away. No seat goes empty and nobody has to manage the queue by hand.
2. **Automatic change alerts.** If an organiser edits the time or venue, or cancels the event, every registrant is notified without anyone typing a message.
3. **Fraud-resistant check-in.** Each ticket works once. The scanner rejects duplicates, cancelled tickets, waitlisted tickets and tickets for a different event, with a full-screen colour result and phone vibration that a volunteer can read from arm's length.
4. **Codes you can read aloud.** Ticket codes like `EVT-YEM2WN` leave out the lookalike characters `0/O` and `1/I`, which avoids mistakes at a noisy door.
5. **Clash detection.** Registration warns you if the event overlaps with one you're already attending.
6. **Personal recommendations** based on the categories you register for.
7. **Certificates** that unlock only after you've been checked in, with a QR code to verify them.
8. **Live sync across devices.** Publish an event on a laptop and it appears on every phone within seconds. Announcements, registrations and check-ins sync the same way.

## Screens

| Event page | QR ticket |
|---|---|
| <img src="docs/screenshots/03-event-page.png" alt="Event page" /> | <img src="docs/screenshots/04-ticket.png" alt="QR ticket" /> |
| **Live notifications** | **My tickets** |
| <img src="docs/screenshots/06-notifications.png" alt="Notifications" /> | <img src="docs/screenshots/05-my-tickets.png" alt="My tickets" /> |
| **Organiser dashboard** | **Attendee management** |
| <img src="docs/screenshots/10-dashboard.png" alt="Organiser dashboard" /> | <img src="docs/screenshots/11-manage-attendees.png" alt="Attendee management" /> |
| **Door check-in** | **Insights and feedback** |
| <img src="docs/screenshots/14-checkin.png" alt="Check-in" /> | <img src="docs/screenshots/12-insights.png" alt="Insights" /> |
| **Create an event** | **Participation certificate** |
| <img src="docs/screenshots/15-create-event.png" alt="Create event" /> | <img src="docs/screenshots/07-certificate.png" alt="Certificate" /> |

<p align="center">
  <img src="docs/screenshots/20-mobile-discover.png" alt="Mobile discover" width="30%" />
  &nbsp;
  <img src="docs/screenshots/21-mobile-event.png" alt="Mobile event page" width="30%" />
  &nbsp;
  <img src="docs/screenshots/22-mobile-ticket.png" alt="Mobile ticket" width="30%" />
</p>
<p align="center"><sub>Designed mobile-first: the ticket and the check-in scanner are both used on phones.</sub></p>

## Try it in 2 minutes

> **Organiser demo login:** `organiser@eventra.app` / `eventra2026`, or click **"Use demo account"** on the sign-in screen.

1. **Discover** → open **Cloud Build Sprint 2026** → **Register**. You get a QR ticket immediately.
2. Open the same site in a **second tab** → **Host an event** → sign in with the demo account.
3. In the organiser tab: **Manage → Announcements**, then send an update. It appears in the first tab's bell instantly.
4. **Check-in**: type your ticket code, then submit it again to see duplicate protection.
5. Open **Hands-on GenAI** (it's full) and join the **waitlist**. As the organiser, cancel one confirmed attendee and watch the waitlist move up.
6. Use **Reset demo data** at the bottom of the dashboard to start over.

## Design

Eventra deliberately avoids the generic gradient template look. Event apps sell an *invitation*, so the interface looks like a well-printed invite: warm paper, ink-black type, a display serif, and **one accent colour that appears only when something needs attention** (few seats left, starting soon, today).

Patterns are borrowed from products people already know: **Luma** (event page layout), **Partiful** (typographic posters), **Apple Wallet** (ticket), **Apple Calendar** (date tile), **Linear** (event list), **Stripe** (KPIs and charts) and **Airbnb** (category bar). All text meets **WCAG AA** contrast, and every status has a text label as well as a colour.

Read the full reasoning in **[DESIGN.md](DESIGN.md)**.

## Architecture

```
api/
└─ db.js          Shared database API: Upstash Redis, atomic compare-and-swap saves
src/
├─ lib/
│  ├─ types.ts     Data model: EventItem, Registration, Announcement, Notice
│  ├─ store.ts     All business rules: register, waitlist promotion, check-in,
│  │               change alerts, announcements, feedback, sessions
│  ├─ seed.ts      Realistic demo data with dates relative to today
│  └─ utils.ts     Poster themes, dates, .ics / Google Calendar, CSV, ticket codes
├─ components/
│  ├─ ui.tsx       Design-system primitives: Button, Badge, Field, Modal, Stat, Toast
│  ├─ Layout.tsx   Navigation, notification inbox, sign-in
│  └─ EventCard.tsx  Poster, EventCard, QR
└─ pages/
   ├─ Explore · EventDetail · MyTickets · TicketView · Certificate   (participant)
   └─ org/ Login · Dashboard · EventForm · ManageEvent · CheckIn     (organiser)
```

**State.** One shared database (Upstash Redis on Vercel) behind a small API, `api/db.js`. In the browser, a reactive store built on React's `useSyncExternalStore` runs every action instantly, then saves it to the server. Saves use an atomic compare-and-swap: if someone else saved first, the app replays its change on the newer data, so two people registering at the same second never overwrite each other. Every device checks for changes every 3 seconds and when the tab regains focus, so an event published on one laptop appears on every phone within seconds. If the network drops, the app keeps working locally and syncs when it's back. Every write goes through a named function in `store.ts`, such as `register()`, `cancelRegistration()`, `checkIn()` and `postAnnouncement()`.

**Main flows**

```
register()            → capacity check → confirmed (QR ticket) or waitlisted (queue position) → notification
cancelRegistration()  → seat released → promote(): first waitlisted → confirmed → notification
saveEvent()           → time / venue / status changed? → announcement + notification to every registrant
checkIn(code)         → valid / already checked in / wrong event / waitlisted / cancelled
```

**Tech stack:** React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, `qrcode` (generating tickets), `html5-qrcode` (scanning with the camera), Upstash Redis (shared data), Lucide icons, Geist and Instrument Serif fonts. Deployed on Vercel; `vercel.json` rewrites every path to the single-page app.

## Getting started

```bash
git clone https://github.com/ShreshthSingh6/eventra.git
cd eventra
npm install
npm run dev          # http://localhost:5173
```

```bash
npm run build        # type-check + production build into dist/
npm run preview      # serve the production build locally
```

**Deploy:** import the repo at [vercel.com/new](https://vercel.com/new); it's detected as Vite with no settings needed. Or run `npx vercel --prod`.

## Roadmap

- [x] Shared database across devices (Upstash Redis on Vercel)
- [ ] Real accounts and roles per club (organiser and participant sign-in)
- [ ] Email and WhatsApp notifications (Amazon SES or Twilio)
- [ ] Paid tickets through a payment gateway
- [ ] Team registration for hackathons
- [ ] Offline-first check-in (PWA) for venues with poor signal
- [ ] AI assistant to draft event descriptions and answer attendee FAQs

## Team

Built during the Build Sprint by



**[@ShreshthSingh6](https://github.com/ShreshthSingh6)**.

# 4-minute demo script (judging)

**Before you start:** open two browser tabs. Tab A is the participant view (`/`). Tab B is the organiser view (`/organiser`, signed in with the demo account). If the data looks messy, click "Reset demo data" at the bottom of the dashboard.

---

### 0:00 – 0:30 · The problem (Problem Understanding & Research)
> "Today a college event runs on a Google Form, an Excel sheet, a WhatsApp group and a paper list at the door. Updates get missed, seats get wasted, and check-in turns into a queue. Eventra puts the whole lifecycle in one place, for both participants and organisers."

### 0:30 – 1:30 · Participant flow (Tab A)
1. Show the **Explore** page: search, category chips, filters, live seat bars and the featured countdown.
2. Open **Cloud Build Sprint**. Point out the schedule, the live updates feed, and the Google Calendar / .ics buttons.
3. Click **Register**. Mention the custom questions (team name, experience level). You get an instant **QR ticket**.
4. Point to the **bell icon**: the confirmation notification is already there.

### 1:30 – 2:45 · Organiser flow (Tab B)
1. Show the **Dashboard**: KPIs, the 14-day registration trend and per-event fill bars.
2. Open the event's **Manage** page. Search an attendee, then click **Export CSV**.
3. Open **Announcements** and send "Hall changed to Seminar Hall 3". **Switch to Tab A**: it has appeared live and in the bell. ⚡
4. Open **Check-in** and type or scan the ticket code. Green: "Welcome!" Scan the same code again. Amber: "Already checked in" (duplicate protection).

### 2:45 – 3:30 · USPs (Creativity)
- **Smart waitlist:** open *GenAI Workshop*, which is full. In the organiser view, cancel one attendee. The first person on the waitlist is confirmed and notified automatically.
- **Automatic change alerts:** edit an event's time. Every registrant is notified without the organiser doing anything else.
- **Clash detection, recommendations, feedback and certificates:** show a past event, then *Certificate → Print*.

### Design talking points (30 seconds, use them while clicking around)
> "We deliberately avoided the usual gradient template look. Event apps sell an *invitation*, so Eventra looks like a printed invite: warm paper, ink-black type, and **colour only when it means something**. Orange appears only when you should act: few seats left, starting soon, today."

Point at these as you go:
- **Poster covers** (inspired by Luma and Partiful): any organiser gets a good cover just by picking a colour. No designer, no stock photos.
- **Calendar tile** (Apple Calendar) and **boarding-pass ticket** (Apple Wallet): patterns everyone already knows.
- **Dashboard** (Linear and Stripe): grey bars with today in orange, so your eye goes straight to what's live.
- **Ticket codes skip 0/O and 1/I**, so they can be read aloud at a noisy door without mistakes.
- **Status always has a text label as well as a colour**, so it works for colour-blind users.

Full rationale: `DESIGN.md`.

### 3:30 – 4:00 · Tech & close (Development / Practical Implementation)
> "It's built with React, TypeScript, Vite and Tailwind, deployed on Vercel. Data lives in one shared database on Vercel, so what the organiser publishes shows up on every phone within seconds, and saves are atomic, so two people grabbing the last seat never overwrite each other. It works on phones, so any volunteer's phone can be the check-in scanner. Eventra: discover, register, run, check in."

---

## Likely judge questions
- **"Where is the data stored?"** In a shared Upstash Redis database on Vercel, behind our own `/api/db` endpoint. Every device syncs within about 3 seconds. Saves use compare-and-swap, so simultaneous registrations or check-ins never overwrite each other, and if the network drops the app keeps working and syncs later.
- **"How do you prevent ticket fraud?"** Each ticket code is random and single-use. The scanner rejects duplicates, cancelled tickets, waitlisted tickets and tickets for other events.
- **"Why would a college use this instead of Google Forms?"** Forms can't do capacity limits, waitlists, check-in, change alerts, analytics or certificates. Eventra does all of these in one place.

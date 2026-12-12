# Eventra: Full Event Management System

**Discover. Register. Run. Check in.** One app that handles the whole event lifecycle for both **participants** and **organisers**, from publishing an event to scanning QR tickets at the door to collecting feedback afterwards.

🔗 **Live demo:** _add your Vercel URL here_
🔑 **Organiser demo login:** `organiser@eventra.app` / `eventra2026` (or click "Demo account" on the login screen)

---

## 1. The problem

Colleges, clubs and communities still run events on scattered tools: a Google Form for sign-ups, a spreadsheet for the attendee list, WhatsApp for updates, and a paper list at the door. This causes:

- **Participants** miss updates (venue or time changes), lose track of what they signed up for, and have no proof of attendance.
- **Organisers** can't see live numbers, overbook or underfill seats, check people in slowly by hand, and lose no-show seats that someone on a waitlist could have used.

## 2. Our solution

| Participant side | Organiser side |
|---|---|
| Browse events with search, category, date, format and sort filters | Create, edit, save as draft, publish, cancel and delete events |
| Event pages with schedule, live seat counter and countdown | Custom registration questions (text or dropdown) for each event |
| One-click registration that issues a **QR ticket** | Searchable, filterable attendee table with **CSV export** |
| **My Tickets**: upcoming, past and cancelled tickets in one place | **QR check-in scanner** using the phone camera, plus manual code entry |
| **Notification inbox** for every update that affects you | **Broadcast announcements** to all registrants |
| Add to Google Calendar or download an `.ics` file; share link | **Live analytics**: registration trend, colleges, answers, arrival timeline |
| Cancel your own registration (frees the seat) | Approve people from the waitlist; undo a check-in |
| **Rate the event** and download a **participation certificate** | **Feedback dashboard** with average rating, rating spread and comments |

## 3. What makes it stand out (USPs)

1. **Smart waitlist with auto-promotion.** When an event is full, people join a waitlist. When someone cancels, the next person in line is confirmed and notified automatically. No seat goes to waste.
2. **Automatic change alerts.** If an organiser edits the time or venue, or cancels the event, every registrant is notified. No one turns up at the wrong hall.
3. **QR tickets with a door scanner.** Any phone becomes a check-in device. The scanner flags duplicates ("already checked in"), tickets for the wrong event, waitlisted tickets and cancelled tickets.
4. **Clash detection.** You get a warning if a new registration overlaps with an event you're already attending.
5. **Personalised recommendations** based on the categories you've registered for.
6. **Participation certificates** that unlock after check-in, with a QR code to verify them.
7. **Live sync across tabs.** Open the organiser dashboard in one tab and the participant view in another, and changes appear instantly in both.

## 4. Design

The UI deliberately avoids the generic gradient template look. It's based on proven patterns from Luma, Partiful, Apple Wallet, Linear and Stripe: warm paper, ink-black type, a display serif, typographic event posters, and **one accent colour that appears only when something needs attention**. Every choice is explained in [`DESIGN.md`](DESIGN.md).

## 5. Tech stack

- **React 19 + TypeScript + Vite**: fast, type-safe single-page app
- **Tailwind CSS v4** with custom design tokens (paper, ink, accent; Geist, Geist Mono, Instrument Serif)
- **React Router**: client-side routing (`vercel.json` rewrites every path to the SPA)
- **qrcode** to generate tickets, **html5-qrcode** to scan them with the camera
- **State**: a small reactive store (`useSyncExternalStore`) saved to `localStorage`, with cross-tab sync through the `storage` event
- **Deployment**: Vercel; source on GitHub

### Architecture

```
src/
  lib/
    types.ts     data model: EventItem, Registration, Announcement, Notice
    store.ts     every business rule: register, waitlist promotion, check-in,
                 change alerts, announcements, feedback (one place to swap for an API)
    seed.ts      realistic demo data, with dates relative to today
    utils.ts     calendar/.ics, CSV, dates, ticket codes
  pages/         participant pages: Explore, EventDetail, MyTickets, TicketView, Certificate
  pages/org/     organiser pages: Login, Dashboard, EventForm, ManageEvent, CheckIn
  components/    UI kit, Layout and navigation, EventCard, QR
```

All business logic is in `store.ts`, behind plain functions. Moving to a real backend (Supabase, Postgres or DynamoDB) means rewriting that one file. None of the UI changes.

## 6. Run locally

```bash
npm install
npm run dev
```

## 7. Deploy

```bash
npx vercel --prod
```

## 8. Roadmap

- A real database and authentication (Supabase or AWS Amplify) so data is shared across devices
- Email and WhatsApp notifications (SES or Twilio)
- Paid tickets through a payment gateway
- Team registration for hackathons
- An AI assistant that writes event descriptions and answers FAQs

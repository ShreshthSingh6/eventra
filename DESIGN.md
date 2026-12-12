# Eventra design decisions

**In one line:** event apps sell an *invitation*, not a dashboard. So Eventra looks like a well-printed invite: warm paper, ink-black type, and colour only where it means something.

Every decision below borrows a pattern from a product people already use, so nothing has to be learned. Each one also has a reason that comes from how the app is actually used.

---

## 1. Why it doesn't look like a typical template

Many generated and template sites share the same look: purple-to-pink gradients, glowing shadows, gradient text, emoji in buttons, and a large icon in every card. It looks impressive at first, but none of it carries information, so it ends up as noise.

| We removed | Because | Replaced it with |
|---|---|---|
| Indigo and pink gradients everywhere | Colour that means nothing teaches users to ignore colour | Neutral paper and ink; colour **only** for status |
| A large watermark icon on every card | Decoration that competes with the title | A typographic poster: the title *is* the design |
| Gradient headline text | Harder to read and looks dated | A serif display face with one italic accent word |
| Emoji in toasts and alerts | Inconsistent across devices and feels unserious | Plain sentences and one small coloured dot |
| Heavy shadows and floating cards | Visual weight with no hierarchy | 1px borders, dividers and whitespace |

## 2. Product references

| Area of Eventra | Inspired by | What we took and why |
|---|---|---|
| Event cards and event page | **Luma** (lu.ma) | Poster on the left; what, when and where on the right; one registration box. It's the current standard for modern event pages, so attendees already know where to look. |
| Typographic posters | **Partiful** invites, printed gig posters | Organisers rarely have a designer or a photo. Choosing a colour gives a good-looking cover every time, with no stock photos and no AI images, and it works offline. |
| Category tabs | **Airbnb** category bar | A small icon plus a label with an underline, scrollable on phones. Icons help you scan; the label avoids guessing. |
| Date block (DEC / 15) | **Apple Calendar** | Everyone recognises a calendar tile, so the date reads before the time. |
| QR ticket with notches | **Apple Wallet** boarding pass | Door volunteers already know what a ticket looks like. The perforation shows "tear here, this is yours". |
| Dashboard event list | **Linear** issue list | One container with dividers, the whole row is clickable, and actions appear on hover. You can scan 20 events without card clutter. |
| KPI tiles and chart | **Stripe** dashboard | Label, then a large number, then context. Neutral bars with **today highlighted in the accent colour**, so your eye lands on the only bar that's still changing. |
| Attendee table | **Stripe** payments table | Dense rows, monospace ticket codes, and actions on the right. |
| Modals on mobile | **iOS sheets** | Dialogs slide up from the bottom on phones, within thumb reach. |
| Toasts | **Vercel** and Linear | A small ink pill at the bottom centre that disappears on its own and never blocks the screen. |

## 3. The design system

### Colour: neutral first, colour means something
- **Paper `#FAF9F7`** background, warmer than pure white and easier on the eyes in a dark hall.
- **Ink `#1C1917`** for text and the **one primary button per screen**. Black buttons are what Luma, Linear and Vercel use, and they always mark "the next step".
- **One accent, ticket orange `#C2410C`.** It appears only when something needs attention: *only 22 seats left*, *starts in 2d*, *unread*, *today*. The fewer places colour appears, the more it is noticed.
- **Status colours follow traffic-light conventions**, muted: green for confirmed or checked in, amber for waitlist or schedule change, red for cancelled or entry denied. They are **always paired with text**, so the meaning survives colour-blindness and black-and-white printing.

### Type: editorial plus functional
- **Instrument Serif** for display text (page titles and poster titles). Events are invitations, and a serif feels like an invite, not a SaaS admin panel.
- **Geist** for everything else: a neutral sans that stays readable at 13px in dense tables.
- **Geist Mono** for ticket codes and schedule times, so every character has the same width and is easy to read aloud at the door.
- Numbers use `tabular-nums`, so counts don't shift sideways as they update live.

### Icons: thin and only where they help
- **Lucide outline icons at a 1.75 stroke**, thin enough to sit next to text without looking heavier than the words.
- We only use icons with a **universal meaning**: map pin = place, calendar = date, bell = updates, scan frame = check-in, pencil = edit, eye = preview.
- An icon never appears **without a label**, except where the meaning is universal and a tooltip is provided.
- Category icons (trophy = hackathon, music = cultural, briefcase = career) appear **only in the category bar**, where they make a 7-item list quicker to scan.

### Shape and space
- 8–12px corner radius (calm, not bubbly), 1px borders instead of shadows, and generous whitespace between sections.
- Section headings are small grey labels with a hairline rule (Luma and Notion style), so the **content** stands out, not the chrome.

## 4. Details judges can try

1. **Ticket codes avoid 0/O and 1/I.** The code alphabet leaves out these lookalike characters, so `EVT-E7YGW9` can be typed or read aloud at a noisy door without mistakes.
2. **The capacity bar stays neutral until it matters.** It is grey-black normally and turns orange only when fewer than 20% of seats remain. That creates urgency (like BookMyShow's "filling fast") without crying wolf.
3. **Check-in results are designed to be read from arm's length.** A full-width green, amber or red banner shows the attendee's name, and the phone vibrates. Volunteers don't need to read small text in a crowd.
4. **The bell shows a dot, not a red number.** A calm "something new" signal (as in Linear and iOS Mail) instead of anxiety-inducing counters.
5. **The waitlist message explains what happens next** ("We'll confirm you automatically if a seat opens"). Status labels alone don't tell people what to expect.
6. **Empty states always offer an action** ("No events match → Clear filters").
7. **Printing works:** tickets and certificates hide the navigation and print cleanly to PDF.

## 5. Accessibility
- All text meets **WCAG AA (≥ 4.5:1)**: secondary grey is 4.6:1 and the accent is 4.9:1 on paper. Every poster theme is between 5.3:1 and 15.6:1. These were checked with the WCAG contrast formula, and the accent and clay colours were darkened to pass.
- Keyboard focus rings on every control; Escape closes dialogs; dialogs use `role="dialog"`.
- Status is never shown by colour alone.
- Toasts are announced to screen readers (`aria-live="polite"`).

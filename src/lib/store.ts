import { useSyncExternalStore } from 'react'
import { buildSeed } from './seed'
import type { Announcement, DB, EventItem, Participant, Registration } from './types'
import { fmtDateTime, ticketCode, uid } from './utils'

const KEY = 'eventra-db-v1'
const USER_KEY = 'eventra-user'
const ORG_KEY = 'eventra-organiser'

/* ------------------------------------------------------------------ *
 * Tiny reactive store persisted to localStorage, synced across tabs.  *
 * Swap `persist()` / `load()` for an API to move to a real backend.   *
 * ------------------------------------------------------------------ */

const listeners = new Set<() => void>()

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as DB
  } catch {
    /* corrupted — reseed */
  }
  const seed = buildSeed()
  localStorage.setItem(KEY, JSON.stringify(seed))
  return seed
}

let db: DB = load()

function persist(next: DB) {
  db = next
  localStorage.setItem(KEY, JSON.stringify(db))
  listeners.forEach((l) => l())
}

// live sync: organiser tab and participant tab update each other instantly
window.addEventListener('storage', (e) => {
  if (e.key === KEY && e.newValue) {
    db = JSON.parse(e.newValue)
    listeners.forEach((l) => l())
  }
  if (e.key === USER_KEY || e.key === ORG_KEY) listeners.forEach((l) => l())
})

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useDB = () => useSyncExternalStore(subscribe, () => db)

/* ----------------------------- sessions ---------------------------- */

let userCache: { raw: string | null; val: Participant | null } = { raw: null, val: null }
const getUser = () => {
  const raw = localStorage.getItem(USER_KEY)
  if (raw !== userCache.raw) userCache = { raw, val: raw ? JSON.parse(raw) : null }
  return userCache.val
}
export const useParticipant = () => useSyncExternalStore(subscribe, getUser)
export const signInParticipant = (p: Participant) => {
  localStorage.setItem(USER_KEY, JSON.stringify({ name: p.name.trim(), email: p.email.trim().toLowerCase() }))
  listeners.forEach((l) => l())
}
export const signOutParticipant = () => {
  localStorage.removeItem(USER_KEY)
  listeners.forEach((l) => l())
}

export const ORGANISER_DEMO = { email: 'organiser@eventra.app', password: 'eventra2026' }
export const useOrganiser = () => useSyncExternalStore(subscribe, () => localStorage.getItem(ORG_KEY))
export const signInOrganiser = (email: string, password: string) => {
  if (email.trim().toLowerCase() !== ORGANISER_DEMO.email || password !== ORGANISER_DEMO.password) return false
  localStorage.setItem(ORG_KEY, email.trim().toLowerCase())
  listeners.forEach((l) => l())
  return true
}
export const signOutOrganiser = () => {
  localStorage.removeItem(ORG_KEY)
  listeners.forEach((l) => l())
}

/* ----------------------------- queries ----------------------------- */

export const getEvent = (id: string) => db.events.find((e) => e.id === id)
export const regsFor = (d: DB, eventId: string) => d.registrations.filter((r) => r.eventId === eventId)
export const confirmedCount = (d: DB, eventId: string) =>
  d.registrations.filter((r) => r.eventId === eventId && r.status === 'confirmed').length
export const waitlistFor = (d: DB, eventId: string) =>
  d.registrations
    .filter((r) => r.eventId === eventId && r.status === 'waitlisted')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))

/* ----------------------------- actions ----------------------------- */

const notify = (next: DB, email: string, eventId: string, message: string) => {
  next.notices.unshift({ id: uid(), email, eventId, message, createdAt: new Date().toISOString() })
}

export function saveEvent(e: EventItem) {
  const next = structuredClone(db)
  const i = next.events.findIndex((x) => x.id === e.id)
  if (i === -1) {
    next.events.unshift(e)
  } else {
    const prev = next.events[i]
    next.events[i] = e
    // Smart change alerts: tell every registrant when time/venue changes
    const changes: string[] = []
    if (prev.startsAt !== e.startsAt) changes.push(`new time ${fmtDateTime(e.startsAt)}`)
    if (prev.venue !== e.venue) changes.push(`new venue ${e.venue}`)
    if (prev.status !== 'cancelled' && e.status === 'cancelled') changes.push('this event has been cancelled')
    if (changes.length && prev.status !== 'draft') {
      const msg = `Update: ${changes.join(' · ')}`
      next.announcements.unshift({ id: uid(), eventId: e.id, kind: e.status === 'cancelled' ? 'urgent' : 'change', message: msg, createdAt: new Date().toISOString() })
      for (const r of next.registrations) if (r.eventId === e.id && r.status !== 'cancelled') notify(next, r.email, e.id, `${e.title} — ${msg}`)
    }
    // capacity increased → promote from waitlist
    promote(next, e.id)
  }
  persist(next)
}

export function deleteEvent(id: string) {
  const next = structuredClone(db)
  next.events = next.events.filter((e) => e.id !== id)
  next.registrations = next.registrations.filter((r) => r.eventId !== id)
  next.announcements = next.announcements.filter((a) => a.eventId !== id)
  persist(next)
}

function promote(next: DB, eventId: string) {
  const ev = next.events.find((e) => e.id === eventId)
  if (!ev) return
  let free = ev.capacity - next.registrations.filter((r) => r.eventId === eventId && r.status === 'confirmed').length
  const queue = next.registrations
    .filter((r) => r.eventId === eventId && r.status === 'waitlisted')
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  for (const r of queue) {
    if (free <= 0) break
    r.status = 'confirmed'
    free--
    notify(next, r.email, eventId, `🎉 A seat opened up! You're confirmed for ${ev.title}. Your QR ticket is ready.`)
  }
}

export type RegisterResult = { ok: true; reg: Registration } | { ok: false; error: string; reg?: Registration }

export function register(eventId: string, data: Omit<Registration, 'id' | 'eventId' | 'ticketCode' | 'status' | 'createdAt'>): RegisterResult {
  const next = structuredClone(db)
  const ev = next.events.find((e) => e.id === eventId)
  if (!ev) return { ok: false, error: 'Event not found' }
  const email = data.email.trim().toLowerCase()
  const existing = next.registrations.find((r) => r.eventId === eventId && r.email === email && r.status !== 'cancelled')
  if (existing) return { ok: false, error: 'This email is already registered for this event.', reg: existing }
  const confirmed = next.registrations.filter((r) => r.eventId === eventId && r.status === 'confirmed').length
  const full = confirmed >= ev.capacity
  if (full && !ev.waitlist) return { ok: false, error: 'Sorry, this event is full.' }
  const reg: Registration = {
    ...data,
    email,
    id: uid(),
    eventId,
    ticketCode: ticketCode(),
    status: full ? 'waitlisted' : 'confirmed',
    createdAt: new Date().toISOString(),
  }
  next.registrations.push(reg)
  notify(
    next,
    email,
    eventId,
    full ? `You're on the waitlist for ${ev.title}. We'll confirm you automatically if a seat opens.` : `You're registered for ${ev.title}! Show your QR ticket at the entry.`,
  )
  persist(next)
  return { ok: true, reg }
}

export function cancelRegistration(regId: string, byOrganiser = false) {
  const next = structuredClone(db)
  const r = next.registrations.find((x) => x.id === regId)
  if (!r) return
  const ev = next.events.find((e) => e.id === r.eventId)
  r.status = 'cancelled'
  if (byOrganiser && ev) notify(next, r.email, r.eventId, `Your registration for ${ev.title} was cancelled by the organiser.`)
  promote(next, r.eventId)
  persist(next)
}

export function setStatus(regId: string, status: 'confirmed' | 'waitlisted') {
  const next = structuredClone(db)
  const r = next.registrations.find((x) => x.id === regId)
  if (!r) return
  const ev = next.events.find((e) => e.id === r.eventId)
  r.status = status
  if (ev && status === 'confirmed') notify(next, r.email, r.eventId, `You're confirmed for ${ev.title}!`)
  persist(next)
}

export type CheckInResult =
  | { kind: 'ok'; reg: Registration; event: EventItem }
  | { kind: 'already'; reg: Registration; event: EventItem }
  | { kind: 'invalid'; message: string; reg?: Registration; event?: EventItem }

export function checkIn(code: string, eventId?: string): CheckInResult {
  const next = structuredClone(db)
  const clean = code.trim().toUpperCase()
  const r = next.registrations.find((x) => x.ticketCode === clean)
  if (!r) return { kind: 'invalid', message: 'No ticket found with this code.' }
  const ev = next.events.find((e) => e.id === r.eventId)!
  if (eventId && r.eventId !== eventId) return { kind: 'invalid', message: `This ticket is for "${ev.title}", not this event.`, reg: r, event: ev }
  if (r.status === 'cancelled') return { kind: 'invalid', message: 'This registration was cancelled.', reg: r, event: ev }
  if (r.status === 'waitlisted') return { kind: 'invalid', message: 'This attendee is still on the waitlist.', reg: r, event: ev }
  if (r.checkedInAt) return { kind: 'already', reg: r, event: ev }
  r.checkedInAt = new Date().toISOString()
  notify(next, r.email, r.eventId, `Checked in to ${ev.title}. Enjoy the event! 🎟️`)
  persist(next)
  return { kind: 'ok', reg: r, event: ev }
}

export function undoCheckIn(regId: string) {
  const next = structuredClone(db)
  const r = next.registrations.find((x) => x.id === regId)
  if (r) delete r.checkedInAt
  persist(next)
}

export function postAnnouncement(eventId: string, message: string, kind: Announcement['kind']) {
  const next = structuredClone(db)
  const ev = next.events.find((e) => e.id === eventId)
  next.announcements.unshift({ id: uid(), eventId, message, kind, createdAt: new Date().toISOString() })
  if (ev) for (const r of next.registrations) if (r.eventId === eventId && r.status !== 'cancelled') notify(next, r.email, eventId, `📣 ${ev.title}: ${message}`)
  persist(next)
}

export function deleteAnnouncement(id: string) {
  const next = structuredClone(db)
  next.announcements = next.announcements.filter((a) => a.id !== id)
  persist(next)
}

export function submitFeedback(regId: string, rating: number, comment: string) {
  const next = structuredClone(db)
  const r = next.registrations.find((x) => x.id === regId)
  if (r) r.feedback = { rating, comment, at: new Date().toISOString() }
  persist(next)
}

export function markNoticesRead(email: string) {
  if (!db.notices.some((n) => n.email === email && !n.read)) return
  const next = structuredClone(db)
  for (const n of next.notices) if (n.email === email) n.read = true
  persist(next)
}

export function resetDemo() {
  persist(buildSeed())
}

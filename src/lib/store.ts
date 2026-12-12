import { useSyncExternalStore } from 'react'
import { buildSeed } from './seed'
import type { Announcement, DB, EventItem, Participant, Registration } from './types'
import { fmtDateTime, ticketCode, uid } from './utils'

const CACHE_KEY = 'eventra-cache-v2'
const USER_KEY = 'eventra-user'
const ORG_KEY = 'eventra-organiser'
const API = '/api/db'
const POLL_MS = 3000

/* ------------------------------------------------------------------ *
 * Reactive store backed by a shared server database (/api/db).        *
 *                                                                     *
 * - Every action runs instantly on the local copy (optimistic UI)     *
 *   and is queued for the server.                                     *
 * - Saves use compare-and-swap: if someone else saved first, we take  *
 *   their version and replay our pending actions on top of it, so     *
 *   simultaneous registrations or check-ins never overwrite each other.*
 * - Every few seconds (and when the tab regains focus) we pull the    *
 *   latest version, so all devices see the same events within ~3 s.   *
 * - If the server can't be reached the app keeps working locally and *
 *   syncs once it's back.                                             *
 * ------------------------------------------------------------------ */

type Op = (d: DB) => unknown

const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function readCache(): { db: DB; version: number } | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {
    /* ignore corrupted cache */
  }
  return null
}

const cached = readCache()
let base: DB = cached?.db ?? buildSeed() // last state confirmed by the server
let version = cached?.version ?? -1 // server version of `base` (-1 = never synced)
let queue: Op[] = [] // local actions not yet saved on the server
let db: DB = base // what the UI shows: base + queued actions
let busy = false
let online = false

function setView(next: DB) {
  db = next
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ db: base, version }))
  } catch {
    /* storage full — not critical */
  }
  emit()
}

const replayQueue = () => {
  const next = structuredClone(base)
  for (const op of queue) op(next)
  return next
}

/** Run an action locally right away and queue it for the server. */
function mutate<R>(fn: (d: DB) => R): R {
  const next = structuredClone(db)
  const before = JSON.stringify(next)
  const result = fn(next)
  if (JSON.stringify(next) !== before) {
    queue.push(fn)
    setView(next)
    void sync()
  }
  return result
}

async function request(init?: RequestInit, since?: number) {
  const url = since === undefined ? API : `${API}?since=${since}`
  const res = await fetch(url, { cache: 'no-store', ...init, headers: { 'content-type': 'application/json' } })
  const type = res.headers.get('content-type') ?? ''
  if (!type.includes('application/json')) throw new Error('API unavailable')
  return { status: res.status, body: await res.json() }
}

/** Pull the latest server state, then push any queued actions. */
async function sync() {
  if (busy) return
  busy = true
  let changed = false
  try {
    // 1. pull
    const pulled = await request(undefined, queue.length ? undefined : version)
    if (pulled.status >= 400) throw new Error(pulled.body?.error ?? 'API error')
    online = true
    if (pulled.body.db) {
      changed = true
      base = pulled.body.db
      version = pulled.body.version
    } else if (pulled.body.version === 0) {
      // brand-new database: publish the demo data as the first version
      changed = true
      base = buildSeed()
      version = 0
      const seeded = await request({ method: 'POST', body: JSON.stringify({ base: 0, db: base }) })
      if (seeded.body.ok) version = seeded.body.version
      else if (seeded.body.db) ((base = seeded.body.db), (version = seeded.body.version))
    }

    // 2. push queued actions with compare-and-swap, replaying on conflict
    while (queue.length) {
      const sending = queue.length
      changed = true
      const next = replayQueue()
      const saved = await request({ method: 'POST', body: JSON.stringify({ base: version, db: next }) })
      if (saved.body.ok) {
        base = next
        version = saved.body.version
        queue = queue.slice(sending)
      } else if (saved.status === 409 && saved.body.db) {
        base = saved.body.db // someone saved first: replay our actions on their version
        version = saved.body.version
      } else {
        throw new Error(saved.body?.error ?? 'Save failed')
      }
    }
    if (changed) setView(replayQueue())
  } catch {
    online = false // offline or API missing (e.g. plain `vite` dev): keep working locally
  } finally {
    busy = false
  }
}

void sync()
setInterval(() => {
  if (!document.hidden) void sync()
}, POLL_MS)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) void sync()
})
window.addEventListener('online', () => void sync())

// same-browser tabs: sign-in changes apply instantly
window.addEventListener('storage', (e) => {
  if (e.key === USER_KEY || e.key === ORG_KEY) emit()
})

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export const useDB = () => useSyncExternalStore(subscribe, () => db)
export const isOnline = () => online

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
  emit()
}
export const signOutParticipant = () => {
  localStorage.removeItem(USER_KEY)
  emit()
}

export const ORGANISER_DEMO = { email: 'organiser@eventra.app', password: 'eventra2026' }
export const useOrganiser = () => useSyncExternalStore(subscribe, () => localStorage.getItem(ORG_KEY))
export const signInOrganiser = (email: string, password: string) => {
  if (email.trim().toLowerCase() !== ORGANISER_DEMO.email || password !== ORGANISER_DEMO.password) return false
  localStorage.setItem(ORG_KEY, email.trim().toLowerCase())
  emit()
  return true
}
export const signOutOrganiser = () => {
  localStorage.removeItem(ORG_KEY)
  emit()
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
/* Each action is a pure change to a draft DB. Anything random (ids,    */
/* ticket codes) is created outside the change, so replaying it after a */
/* conflict gives the same ticket the user already saw.                 */

const notify = (next: DB, email: string, eventId: string, message: string) => {
  next.notices.unshift({ id: uid(), email, eventId, message, createdAt: new Date().toISOString() })
}

export function saveEvent(e: EventItem) {
  const announcementId = uid()
  const at = new Date().toISOString()
  mutate((next) => {
    const i = next.events.findIndex((x) => x.id === e.id)
    if (i === -1) {
      next.events.unshift(e)
      return
    }
    const prev = next.events[i]
    next.events[i] = e
    // Smart change alerts: tell every registrant when time/venue changes
    const changes: string[] = []
    if (prev.startsAt !== e.startsAt) changes.push(`new time ${fmtDateTime(e.startsAt)}`)
    if (prev.venue !== e.venue) changes.push(`new venue ${e.venue}`)
    if (prev.status !== 'cancelled' && e.status === 'cancelled') changes.push('this event has been cancelled')
    if (changes.length && prev.status !== 'draft') {
      const msg = `Update: ${changes.join(' · ')}`
      next.announcements.unshift({ id: announcementId, eventId: e.id, kind: e.status === 'cancelled' ? 'urgent' : 'change', message: msg, createdAt: at })
      for (const r of next.registrations) if (r.eventId === e.id && r.status !== 'cancelled') notify(next, r.email, e.id, `${e.title} — ${msg}`)
    }
    // capacity increased → promote from waitlist
    promote(next, e.id)
  })
}

export function deleteEvent(id: string) {
  mutate((next) => {
    next.events = next.events.filter((e) => e.id !== id)
    next.registrations = next.registrations.filter((r) => r.eventId !== id)
    next.announcements = next.announcements.filter((a) => a.eventId !== id)
  })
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
    notify(next, r.email, eventId, `A seat opened up! You're confirmed for ${ev.title}. Your QR ticket is ready.`)
  }
}

export type RegisterResult = { ok: true; reg: Registration } | { ok: false; error: string; reg?: Registration }

export function register(eventId: string, data: Omit<Registration, 'id' | 'eventId' | 'ticketCode' | 'status' | 'createdAt'>): RegisterResult {
  const email = data.email.trim().toLowerCase()
  const id = uid()
  const code = ticketCode()
  const createdAt = new Date().toISOString()
  return mutate((next): RegisterResult => {
    const ev = next.events.find((e) => e.id === eventId)
    if (!ev) return { ok: false, error: 'Event not found' }
    const existing = next.registrations.find((r) => r.eventId === eventId && r.email === email && r.status !== 'cancelled' && r.id !== id)
    if (existing) return { ok: false, error: 'This email is already registered for this event.', reg: existing }
    const confirmed = next.registrations.filter((r) => r.eventId === eventId && r.status === 'confirmed').length
    const full = confirmed >= ev.capacity
    if (full && !ev.waitlist) return { ok: false, error: 'Sorry, this event is full.' }
    const reg: Registration = { ...data, email, id, eventId, ticketCode: code, status: full ? 'waitlisted' : 'confirmed', createdAt }
    next.registrations.push(reg)
    notify(
      next,
      email,
      eventId,
      full ? `You're on the waitlist for ${ev.title}. We'll confirm you automatically if a seat opens.` : `You're registered for ${ev.title}! Show your QR ticket at the entry.`,
    )
    return { ok: true, reg }
  })
}

export function cancelRegistration(regId: string, byOrganiser = false) {
  mutate((next) => {
    const r = next.registrations.find((x) => x.id === regId)
    if (!r || r.status === 'cancelled') return
    const ev = next.events.find((e) => e.id === r.eventId)
    r.status = 'cancelled'
    if (byOrganiser && ev) notify(next, r.email, r.eventId, `Your registration for ${ev.title} was cancelled by the organiser.`)
    promote(next, r.eventId)
  })
}

export function setStatus(regId: string, status: 'confirmed' | 'waitlisted') {
  mutate((next) => {
    const r = next.registrations.find((x) => x.id === regId)
    if (!r || r.status === status) return
    const ev = next.events.find((e) => e.id === r.eventId)
    r.status = status
    if (ev && status === 'confirmed') notify(next, r.email, r.eventId, `You're confirmed for ${ev.title}!`)
  })
}

export type CheckInResult =
  | { kind: 'ok'; reg: Registration; event: EventItem }
  | { kind: 'already'; reg: Registration; event: EventItem }
  | { kind: 'invalid'; message: string; reg?: Registration; event?: EventItem }

export function checkIn(code: string, eventId?: string): CheckInResult {
  const clean = code.trim().toUpperCase()
  const at = new Date().toISOString()
  return mutate((next): CheckInResult => {
    const r = next.registrations.find((x) => x.ticketCode === clean)
    if (!r) return { kind: 'invalid', message: 'No ticket found with this code.' }
    const ev = next.events.find((e) => e.id === r.eventId)!
    if (eventId && r.eventId !== eventId) return { kind: 'invalid', message: `This ticket is for "${ev.title}", not this event.`, reg: r, event: ev }
    if (r.status === 'cancelled') return { kind: 'invalid', message: 'This registration was cancelled.', reg: r, event: ev }
    if (r.status === 'waitlisted') return { kind: 'invalid', message: 'This attendee is still on the waitlist.', reg: r, event: ev }
    if (r.checkedInAt) return { kind: 'already', reg: r, event: ev }
    r.checkedInAt = at
    notify(next, r.email, r.eventId, `Checked in to ${ev.title}. Enjoy the event!`)
    return { kind: 'ok', reg: r, event: ev }
  })
}

export function undoCheckIn(regId: string) {
  mutate((next) => {
    const r = next.registrations.find((x) => x.id === regId)
    if (r) delete r.checkedInAt
  })
}

export function postAnnouncement(eventId: string, message: string, kind: Announcement['kind']) {
  const id = uid()
  const at = new Date().toISOString()
  mutate((next) => {
    const ev = next.events.find((e) => e.id === eventId)
    next.announcements.unshift({ id, eventId, message, kind, createdAt: at })
    if (ev) for (const r of next.registrations) if (r.eventId === eventId && r.status !== 'cancelled') notify(next, r.email, eventId, `${ev.title}: ${message}`)
  })
}

export function deleteAnnouncement(id: string) {
  mutate((next) => {
    next.announcements = next.announcements.filter((a) => a.id !== id)
  })
}

export function submitFeedback(regId: string, rating: number, comment: string) {
  const at = new Date().toISOString()
  mutate((next) => {
    const r = next.registrations.find((x) => x.id === regId)
    if (r) r.feedback = { rating, comment, at }
  })
}

export function markNoticesRead(email: string) {
  if (!db.notices.some((n) => n.email === email && !n.read)) return
  mutate((next) => {
    for (const n of next.notices) if (n.email === email) n.read = true
  })
}

export function resetDemo() {
  const seed = buildSeed()
  mutate((next) => {
    Object.assign(next, structuredClone(seed))
  })
}

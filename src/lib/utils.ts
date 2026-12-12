import type { EventItem, Registration } from './types'

export const uid = (n = 10) =>
  Array.from(crypto.getRandomValues(new Uint8Array(n)))
    .map((b) => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36])
    .join('')

export const ticketCode = () =>
  'EVT-' +
  Array.from(crypto.getRandomValues(new Uint8Array(6)))
    .map((b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32])
    .join('')

export const cn = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

export const COVERS: Record<string, string> = {
  indigo: 'linear-gradient(135deg,#4f46e5 0%,#7c3aed 55%,#c026d3 100%)',
  sunset: 'linear-gradient(135deg,#f97316 0%,#ef4444 50%,#db2777 100%)',
  ocean: 'linear-gradient(135deg,#0ea5e9 0%,#2563eb 55%,#4338ca 100%)',
  forest: 'linear-gradient(135deg,#10b981 0%,#059669 50%,#0f766e 100%)',
  gold: 'linear-gradient(135deg,#f59e0b 0%,#ea580c 60%,#b91c1c 100%)',
  night: 'linear-gradient(135deg,#0f172a 0%,#1e293b 50%,#4338ca 100%)',
  candy: 'linear-gradient(135deg,#ec4899 0%,#a855f7 50%,#6366f1 100%)',
  mint: 'linear-gradient(135deg,#2dd4bf 0%,#22c55e 60%,#84cc16 100%)',
}

export const coverStyle = (cover: string): React.CSSProperties =>
  cover.startsWith('http')
    ? { backgroundImage: `linear-gradient(180deg,rgba(0,0,0,.05),rgba(0,0,0,.45)),url(${cover})`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { backgroundImage: COVERS[cover] ?? COVERS.indigo }

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

export const fmtDateTime = (iso: string) => `${fmtDate(iso)} · ${fmtTime(iso)}`

export const timeAgo = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

export const countdown = (iso: string) => {
  const ms = new Date(iso).getTime() - Date.now()
  if (ms <= 0) return null
  const d = Math.floor(ms / 86400000)
  const h = Math.floor((ms % 86400000) / 3600000)
  if (d > 0) return `in ${d}d ${h}h`
  const m = Math.floor((ms % 3600000) / 60000)
  return `in ${h}h ${m}m`
}

export type Phase = 'upcoming' | 'live' | 'past'
export const phaseOf = (e: EventItem): Phase => {
  const now = Date.now()
  if (now < new Date(e.startsAt).getTime()) return 'upcoming'
  if (now <= new Date(e.endsAt).getTime()) return 'live'
  return 'past'
}

export const regOpen = (e: EventItem) =>
  e.status === 'published' && Date.now() < new Date(e.regDeadline).getTime() && phaseOf(e) !== 'past'

/** local value for <input type="datetime-local"> */
export const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  const off = d.getTimezoneOffset()
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 16)
}
export const fromLocalInput = (v: string) => new Date(v).toISOString()

const icsDate = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

export const googleCalUrl = (e: EventItem) =>
  'https://calendar.google.com/calendar/render?' +
  new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${icsDate(e.startsAt)}/${icsDate(e.endsAt)}`,
    details: `${e.tagline}\n\n${location.origin}/event/${e.id}`,
    location: e.venue,
  }).toString()

export const downloadIcs = (e: EventItem) => {
  const body = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Eventra//EN',
    'BEGIN:VEVENT',
    `UID:${e.id}@eventra`,
    `DTSTAMP:${icsDate(new Date().toISOString())}`,
    `DTSTART:${icsDate(e.startsAt)}`,
    `DTEND:${icsDate(e.endsAt)}`,
    `SUMMARY:${e.title}`,
    `DESCRIPTION:${e.tagline.replace(/\n/g, ' ')}`,
    `LOCATION:${e.venue}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
  download(`${slug(e.title)}.ics`, body, 'text/calendar')
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export const download = (name: string, content: string, type = 'text/plain') => {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const toCsv = (e: EventItem, regs: Registration[]) => {
  const esc = (v: string) => `"${(v ?? '').replace(/"/g, '""')}"`
  const head = ['Ticket', 'Name', 'Email', 'Phone', 'College', 'Status', 'Checked in', 'Registered at', ...e.questions.map((q) => q.label)]
  const rows = regs.map((r) => [
    r.ticketCode,
    r.name,
    r.email,
    r.phone,
    r.college,
    r.status,
    r.checkedInAt ? new Date(r.checkedInAt).toLocaleString() : '',
    new Date(r.createdAt).toLocaleString(),
    ...e.questions.map((q) => r.answers[q.id] ?? ''),
  ])
  return [head, ...rows].map((row) => row.map(esc).join(',')).join('\n')
}

export const overlaps = (a: EventItem, b: EventItem) =>
  new Date(a.startsAt) < new Date(b.endsAt) && new Date(b.startsAt) < new Date(a.endsAt)

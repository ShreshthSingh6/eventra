import { AlertTriangle, ArrowLeft, CalendarDays, CalendarPlus, CheckCircle2, Download, Hourglass, Mail, MapPin, Share2, Wifi } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CAT_ICON, PhaseBadge, Poster, QR } from '../components/EventCard'
import { SignInModal } from '../components/Layout'
import { Button, Card, Empty, Field, Input, Modal, Progress, Select, useToast } from '../components/ui'
import { confirmedCount, register, signInParticipant, useDB, useParticipant, waitlistFor } from '../lib/store'
import type { EventItem, Registration } from '../lib/types'
import { countdown, downloadIcs, fmtDate, fmtDateTime, fmtTime, googleCalUrl, overlaps, phaseOf, regOpen, timeAgo } from '../lib/utils'

export default function EventDetail() {
  const { id } = useParams()
  const db = useDB()
  const user = useParticipant()
  const toast = useToast()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const [signIn, setSignIn] = useState(false)
  const e = db.events.find((x) => x.id === id)

  if (!e || e.status === 'draft')
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <Empty icon={<CalendarDays />} title="Event not found" text="It may have been removed or not published yet." action={<Link to="/"><Button>Browse events</Button></Link>} />
      </div>
    )

  const taken = confirmedCount(db, e.id)
  const left = Math.max(0, e.capacity - taken)
  const wl = waitlistFor(db, e.id)
  const mine = user ? db.registrations.find((r) => r.eventId === e.id && r.email === user.email && r.status !== 'cancelled') : undefined
  const anns = db.announcements.filter((a) => a.eventId === e.id)
  const Icon = CAT_ICON[e.category]
  const phase = phaseOf(e)
  const open_ = regOpen(e)
  const cd = countdown(e.startsAt)

  const share = async () => {
    const url = location.href
    if (navigator.share) await navigator.share({ title: e.title, text: e.tagline, url }).catch(() => {})
    else {
      await navigator.clipboard.writeText(url)
      toast('Link copied to clipboard', 'info')
    }
  }

  const mon = new Date(e.startsAt).toLocaleString('en', { month: 'short' }).toUpperCase()
  const dd = new Date(e.startsAt).getDate()

  return (
    <div className="mx-auto max-w-5xl px-4 pb-20 pt-6 sm:px-6">
      <button onClick={() => nav(-1)} className="mb-6 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-900">
        <ArrowLeft size={15} /> Back
      </button>

      <div className="grid gap-8 md:grid-cols-[minmax(0,380px)_1fr] md:gap-12">
        {/* left column: poster + host (Luma-style event page) */}
        <div className="space-y-6 md:sticky md:top-20 md:self-start">
          <div className="overflow-hidden rounded-xl ring-1 ring-stone-900/5">
            <Poster e={e} />
          </div>
          <div className="hidden md:block">
            <h2 className="border-b border-stone-200 pb-2 text-[13px] font-medium text-stone-500">Hosted by</h2>
            <div className="mt-3 flex items-center gap-3">
              <Poster e={{ ...e, title: e.organiser }} size="thumb" className="h-9 w-9 text-lg" />
              <div className="min-w-0">
                <div className="text-sm font-medium">{e.organiser}</div>
                <a href={`mailto:${e.contactEmail}`} className="text-[13px] text-stone-500 hover:text-stone-900">
                  {e.contactEmail}
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* right column: what / when / where / register */}
        <div>
          <div className="flex flex-wrap items-center gap-2 text-[13px] text-stone-500">
            <Icon size={14} strokeWidth={1.75} /> {e.category}
            <span className="text-stone-300">·</span>
            {e.mode}
            <PhaseBadge e={e} />
          </div>
          <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{e.title}</h1>
          <p className="mt-2 text-[17px] text-stone-600">{e.tagline}</p>

          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3">
              {/* calendar tile — same mental model as Apple Calendar / Luma */}
              <div className="w-11 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-white text-center">
                <div className="bg-stone-100 py-0.5 text-[9px] font-medium tracking-wider text-stone-500">{mon}</div>
                <div className="py-0.5 text-[17px] font-semibold leading-tight">{dd}</div>
              </div>
              <div>
                <div className="text-[15px] font-medium">{fmtDate(e.startsAt)}</div>
                <div className="text-[13px] text-stone-500">
                  {fmtTime(e.startsAt)} – {fmtTime(e.endsAt)}
                  {cd && phase === 'upcoming' && <span className="text-accent"> · starts {cd}</span>}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-stone-200 bg-white text-stone-500">
                {e.mode === 'Online' ? <Wifi size={18} strokeWidth={1.75} /> : <MapPin size={18} strokeWidth={1.75} />}
              </div>
              <div>
                <div className="text-[15px] font-medium">{e.venue}</div>
                <div className="text-[13px] text-stone-500">{e.mode === 'Online' ? 'Joining link appears on your ticket' : e.mode === 'Hybrid' ? 'In person, also streamed online' : 'In person'}</div>
              </div>
            </div>
          </div>

          {/* registration card */}
          <Card className="mt-8">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-3 text-[13px]">
              <span className="font-medium text-stone-700">Registration</span>
              <span className="text-stone-500">
                {taken} / {e.capacity} seats · {left ? <span className={left <= e.capacity * 0.2 ? 'font-medium text-accent' : ''}>{left} left</span> : <span className="font-medium text-accent">full</span>}
                {wl.length > 0 && <> · {wl.length} waiting</>}
              </span>
            </div>
            <div className="p-5">
              <Progress value={taken} max={e.capacity} className="mb-5" />
              {mine ? (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className={`grid h-9 w-9 place-items-center rounded-full ${mine.status === 'confirmed' ? 'bg-[#e8f1ea] text-[#2f6b3f]' : 'bg-[#fbf1dc] text-[#8a5a00]'}`}>
                      {mine.status === 'confirmed' ? <CheckCircle2 size={18} /> : <Hourglass size={18} />}
                    </span>
                    <div>
                      <div className="font-medium">{mine.status === 'confirmed' ? (mine.checkedInAt ? "You're checked in" : "You're going") : `You're #${wl.findIndex((r) => r.id === mine.id) + 1} on the waitlist`}</div>
                      <div className="text-[13px] text-stone-500">{mine.status === 'confirmed' ? 'Your QR ticket is ready.' : "We'll confirm you automatically if a seat opens."}</div>
                    </div>
                  </div>
                  <Link to={`/ticket/${mine.ticketCode}`}>
                    <Button variant="secondary">View ticket</Button>
                  </Link>
                </div>
              ) : open_ ? (
                <>
                  <p className="mb-4 text-sm text-stone-600">{left === 0 ? 'This event is full. Join the waitlist and we’ll move you up automatically if someone cancels.' : 'Free entry. Register to get your QR ticket.'}</p>
                  <Button size="lg" className="w-full" onClick={() => setOpen(true)}>
                    {left === 0 ? 'Join waitlist' : 'Register'}
                  </Button>
                  <p className="mt-3 text-center text-xs text-stone-500">Registration closes {fmtDateTime(e.regDeadline)}</p>
                </>
              ) : (
                <Button size="lg" className="w-full" disabled>
                  {e.status === 'cancelled' ? 'Event cancelled' : phase === 'past' ? 'This event has ended' : left === 0 ? 'Sold out' : 'Registration closed'}
                </Button>
              )}
            </div>
          </Card>

          <div className="mt-3 flex flex-wrap gap-2">
            <a href={googleCalUrl(e)} target="_blank" rel="noreferrer">
              <Button variant="ghost" size="sm">
                <CalendarPlus size={15} strokeWidth={1.75} /> Google Calendar
              </Button>
            </a>
            <Button variant="ghost" size="sm" onClick={() => downloadIcs(e)}>
              <Download size={15} strokeWidth={1.75} /> Apple / Outlook (.ics)
            </Button>
            <Button variant="ghost" size="sm" onClick={share}>
              <Share2 size={15} strokeWidth={1.75} /> Share
            </Button>
          </div>

          {anns.length > 0 && (
            <section className="mt-10">
              <h2 className="border-b border-stone-200 pb-2 text-[13px] font-medium text-stone-500">Updates from the host</h2>
              <ul className="divide-y divide-stone-100">
                {anns.map((a) => (
                  <li key={a.id} className="flex gap-3 py-3">
                    <span className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${a.kind === 'urgent' ? 'bg-[#a8321f]' : a.kind === 'change' ? 'bg-accent' : 'bg-stone-400'}`} />
                    <div className="flex-1">
                      <p className="text-[15px] text-stone-800">
                        {a.kind !== 'info' && <span className="font-medium">{a.kind === 'change' ? 'Schedule change: ' : 'Important: '}</span>}
                        {a.message}
                      </p>
                      <span className="text-xs text-stone-500">{timeAgo(a.createdAt)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mt-10">
            <h2 className="border-b border-stone-200 pb-2 text-[13px] font-medium text-stone-500">About</h2>
            <div className="mt-4 space-y-3 whitespace-pre-line text-[15px] leading-relaxed text-stone-700">{e.description}</div>
            {e.tags.length > 0 && <p className="mt-4 text-[13px] text-stone-500">{e.tags.map((t) => `#${t}`).join('  ')}</p>}
          </section>

          {e.agenda.length > 0 && (
            <section className="mt-10">
              <h2 className="border-b border-stone-200 pb-2 text-[13px] font-medium text-stone-500">Schedule</h2>
              <ol className="divide-y divide-stone-100">
                {e.agenda.map((a, i) => (
                  <li key={i} className="grid grid-cols-[64px_1fr] gap-4 py-3">
                    <span className="font-mono text-[13px] text-stone-500">{a.time}</span>
                    <div>
                      <div className="text-[15px] font-medium">{a.title}</div>
                      {a.speaker && <div className="text-[13px] text-stone-500">{a.speaker}</div>}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section className="mt-10 md:hidden">
            <h2 className="border-b border-stone-200 pb-2 text-[13px] font-medium text-stone-500">Hosted by</h2>
            <div className="mt-3 text-sm font-medium">{e.organiser}</div>
            <a href={`mailto:${e.contactEmail}`} className="inline-flex items-center gap-1 text-[13px] text-stone-500">
              <Mail size={13} /> {e.contactEmail}
            </a>
          </section>
        </div>
      </div>

      <RegisterModal e={e} open={open} onClose={() => setOpen(false)} />
      <SignInModal open={signIn} onClose={() => setSignIn(false)} />
    </div>
  )
}

function RegisterModal({ e, open, onClose }: { e: EventItem; open: boolean; onClose: () => void }) {
  const db = useDB()
  const user = useParticipant()
  const toast = useToast()
  const [form, setForm] = useState({ name: user?.name ?? '', email: user?.email ?? '', phone: '', college: '' })
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [done, setDone] = useState<Registration | null>(null)

  const email = form.email.trim().toLowerCase()
  const conflicts = db.registrations
    .filter((r) => r.email === email && r.status !== 'cancelled' && r.eventId !== e.id)
    .map((r) => db.events.find((x) => x.id === r.eventId))
    .filter((x): x is EventItem => !!x && overlaps(x, e))

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault()
    const err: Record<string, string> = {}
    if (form.name.trim().length < 2) err.name = 'Please enter your full name'
    if (!/^\S+@\S+\.\S+$/.test(form.email)) err.email = 'Enter a valid email'
    if (!/^[0-9+\-\s]{8,15}$/.test(form.phone)) err.phone = 'Enter a valid phone number'
    if (!form.college.trim()) err.college = 'Required'
    for (const q of e.questions) if (q.required && !answers[q.id]?.trim()) err[q.id] = 'Required'
    setErrors(err)
    if (Object.keys(err).length) return
    const res = register(e.id, { ...form, answers })
    if (!res.ok) {
      toast(res.error, 'error')
      if (res.reg) setDone(res.reg)
      return
    }
    if (!user || user.email !== email) signInParticipant({ name: form.name, email })
    setDone(res.reg)
    toast(res.reg.status === 'confirmed' ? 'Registration confirmed ' : 'Added to waitlist', res.reg.status === 'confirmed' ? 'success' : 'info')
  }

  const close = () => {
    onClose()
    setTimeout(() => setDone(null), 200)
  }

  return (
    <Modal open={open} onClose={close} title={done ? undefined : `Register · ${e.title}`}>
      {done ? (
        <div className="text-center">
          {done.status === 'confirmed' ? (
            <>
              <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#e8f1ea] text-[#2f6b3f]">
                <CheckCircle2 size={22} />
              </div>
              <h2 className="font-display text-4xl">You're in, {done.name.split(' ')[0]}.</h2>
              <p className="mt-1 text-sm text-stone-500">Show this QR code at the entrance. It's also saved under My Tickets.</p>
              <div className="my-5 inline-block rounded-xl border border-dashed border-stone-300 p-4">
                <QR value={done.ticketCode} size={180} />
                <div className="mt-2 font-mono tracking-[.18em]">{done.ticketCode}</div>
              </div>
            </>
          ) : (
            <>
              <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#fbf1dc] text-[#8a5a00]">
                <Hourglass size={22} />
              </div>
              <h2 className="font-display text-4xl">You're on the waitlist.</h2>
              <p className="mt-1 text-sm text-stone-500">If someone cancels, you'll be confirmed automatically and notified instantly.</p>
            </>
          )}
          <div className="mt-4 flex gap-2">
            <a href={googleCalUrl(e)} target="_blank" rel="noreferrer" className="flex-1">
              <Button variant="secondary" className="w-full">
                <CalendarPlus size={16} /> Add to calendar
              </Button>
            </a>
            <Link to={`/ticket/${done.ticketCode}`} className="flex-1">
              <Button className="w-full">Open ticket</Button>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" required error={errors.name}>
              <Input value={form.name} onChange={(x) => setForm({ ...form, name: x.target.value })} placeholder="Aarav Sharma" />
            </Field>
            <Field label="Email" required error={errors.email}>
              <Input type="email" value={form.email} onChange={(x) => setForm({ ...form, email: x.target.value })} placeholder="you@college.edu" />
            </Field>
            <Field label="Phone" required error={errors.phone}>
              <Input value={form.phone} onChange={(x) => setForm({ ...form, phone: x.target.value })} placeholder="98765 43210" inputMode="tel" />
            </Field>
            <Field label="College / Organisation" required error={errors.college}>
              <Input value={form.college} onChange={(x) => setForm({ ...form, college: x.target.value })} placeholder="Your institute" />
            </Field>
          </div>
          {e.questions.map((q) => (
            <Field key={q.id} label={q.label} required={q.required} error={errors[q.id]}>
              {q.type === 'select' ? (
                <Select value={answers[q.id] ?? ''} onChange={(x) => setAnswers({ ...answers, [q.id]: x.target.value })}>
                  <option value="">Select…</option>
                  {q.options?.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </Select>
              ) : (
                <Input value={answers[q.id] ?? ''} onChange={(x) => setAnswers({ ...answers, [q.id]: x.target.value })} />
              )}
            </Field>
          ))}
          {conflicts.length > 0 && (
            <div className="flex gap-2 rounded-xl bg-[#fbf1dc] p-3 text-sm text-[#8a5a00]">
              <AlertTriangle size={18} className="shrink-0" />
              <span>
                Heads up: this overlaps with <b>{conflicts[0].title}</b>, which you're already registered for.
              </span>
            </div>
          )}
          <Button size="lg" className="w-full">
            {confirmedCount(db, e.id) >= e.capacity ? 'Join waitlist' : 'Confirm registration'}
          </Button>
          <p className="text-center text-xs text-stone-500">Your details are shared only with the organiser of this event.</p>
        </form>
      )}
    </Modal>
  )
}

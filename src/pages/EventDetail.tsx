import { AlertTriangle, ArrowLeft, CalendarDays, CalendarPlus, CheckCircle2, Clock, Download, Hourglass, Mail, MapPin, Megaphone, Share2, Users, Wifi } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CAT_ICON, PhaseBadge, QR } from '../components/EventCard'
import { SignInModal } from '../components/Layout'
import { Badge, Button, Card, Empty, Field, Input, Modal, Progress, Select, useToast } from '../components/ui'
import { confirmedCount, register, signInParticipant, useDB, useParticipant, waitlistFor } from '../lib/store'
import type { EventItem, Registration } from '../lib/types'
import { countdown, coverStyle, downloadIcs, fmtDate, fmtDateTime, fmtTime, googleCalUrl, overlaps, phaseOf, regOpen, timeAgo } from '../lib/utils'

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

  return (
    <div>
      <div className="relative h-64 sm:h-80" style={coverStyle(e.cover)}>
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
        <Icon className="absolute right-10 top-10 hidden text-white/10 sm:block" size={220} strokeWidth={1.2} />
        <div className="relative mx-auto flex h-full max-w-6xl flex-col justify-between px-4 py-5 sm:px-6">
          <button onClick={() => nav(-1)} className="flex w-fit items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium text-white backdrop-blur hover:bg-white/25">
            <ArrowLeft size={16} /> Back
          </button>
          <div className="text-white">
            <div className="mb-3 flex flex-wrap gap-2">
              <Badge color="white">
                <Icon size={12} /> {e.category}
              </Badge>
              <Badge color="white">{e.mode === 'Online' ? <Wifi size={12} /> : <MapPin size={12} />} {e.mode}</Badge>
              <PhaseBadge e={e} />
            </div>
            <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl">{e.title}</h1>
            <p className="mt-2 max-w-2xl text-white/85">{e.tagline}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-8">
          <div className="grid gap-3 sm:grid-cols-3">
            <Info icon={<CalendarDays size={18} />} label="Date" value={fmtDate(e.startsAt)} />
            <Info icon={<Clock size={18} />} label="Time" value={`${fmtTime(e.startsAt)} – ${fmtTime(e.endsAt)}`} />
            <Info icon={e.mode === 'Online' ? <Wifi size={18} /> : <MapPin size={18} />} label="Where" value={e.venue} />
          </div>

          {anns.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
                <Megaphone size={18} className="text-indigo-600" /> Live updates
              </h2>
              <div className="space-y-2">
                {anns.map((a) => (
                  <div key={a.id} className={`rounded-xl border-l-4 bg-white p-4 shadow-sm ${a.kind === 'urgent' ? 'border-rose-500' : a.kind === 'change' ? 'border-amber-500' : 'border-indigo-500'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <Badge color={a.kind === 'urgent' ? 'red' : a.kind === 'change' ? 'amber' : 'indigo'}>{a.kind === 'change' ? 'Schedule change' : a.kind === 'urgent' ? 'Important' : 'Update'}</Badge>
                      <span className="text-xs text-slate-400">{timeAgo(a.createdAt)}</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-700">{a.message}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-lg font-bold">About this event</h2>
            <div className="space-y-3 whitespace-pre-line leading-relaxed text-slate-600">{e.description}</div>
            {e.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {e.tags.map((t) => (
                  <Badge key={t}>#{t}</Badge>
                ))}
              </div>
            )}
          </section>

          {e.agenda.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-bold">Schedule</h2>
              <ol className="relative space-y-4 border-l-2 border-indigo-100 pl-6">
                {e.agenda.map((a, i) => (
                  <li key={i} className="relative">
                    <span className="absolute -left-[31px] top-1 h-4 w-4 rounded-full border-4 border-white bg-indigo-500 ring-2 ring-indigo-100" />
                    <div className="text-sm font-bold text-indigo-600">{a.time}</div>
                    <div className="font-semibold text-slate-900">{a.title}</div>
                    {a.speaker && <div className="text-sm text-slate-500">{a.speaker}</div>}
                  </li>
                ))}
              </ol>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-lg font-bold">Organised by</h2>
            <Card className="flex items-center gap-4 p-4">
              <div className="grid h-12 w-12 place-items-center rounded-xl text-lg font-bold text-white" style={coverStyle(e.cover)}>
                {e.organiser[0]}
              </div>
              <div className="flex-1">
                <div className="font-semibold">{e.organiser}</div>
                <a href={`mailto:${e.contactEmail}`} className="flex items-center gap-1 text-sm text-indigo-600 hover:underline">
                  <Mail size={14} /> {e.contactEmail}
                </a>
              </div>
            </Card>
          </section>
        </div>

        {/* sidebar */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <Card className="overflow-hidden">
            <div className="p-5">
              {cd && phase === 'upcoming' && <div className="mb-3 text-sm font-semibold text-indigo-600">⏳ Starts {cd}</div>}
              <div className="mb-1.5 flex justify-between text-sm">
                <span className="flex items-center gap-1 font-semibold">
                  <Users size={14} /> {taken} / {e.capacity} registered
                </span>
                <span className={left ? 'text-emerald-600' : 'text-rose-600'}>{left ? `${left} left` : 'Full'}</span>
              </div>
              <Progress value={taken} max={e.capacity} />
              {wl.length > 0 && <p className="mt-2 text-xs text-slate-500">{wl.length} on the waitlist</p>}

              <div className="mt-5">
                {mine ? (
                  <div className={`rounded-xl p-4 ${mine.status === 'confirmed' ? 'bg-emerald-50' : 'bg-amber-50'}`}>
                    <div className={`flex items-center gap-2 font-semibold ${mine.status === 'confirmed' ? 'text-emerald-700' : 'text-amber-700'}`}>
                      {mine.status === 'confirmed' ? <CheckCircle2 size={18} /> : <Hourglass size={18} />}
                      {mine.status === 'confirmed' ? (mine.checkedInAt ? "You're checked in!" : "You're going!") : `Waitlist #${wl.findIndex((r) => r.id === mine.id) + 1}`}
                    </div>
                    <Link to={`/ticket/${mine.ticketCode}`}>
                      <Button className="mt-3 w-full" variant={mine.status === 'confirmed' ? 'success' : 'secondary'}>
                        View my ticket
                      </Button>
                    </Link>
                  </div>
                ) : open_ ? (
                  <Button size="lg" className="w-full" onClick={() => setOpen(true)}>
                    {left === 0 ? 'Join waitlist' : 'Register now — free'}
                  </Button>
                ) : (
                  <Button size="lg" className="w-full" disabled>
                    {e.status === 'cancelled' ? 'Event cancelled' : phase === 'past' ? 'Event ended' : left === 0 ? 'Sold out' : 'Registration closed'}
                  </Button>
                )}
                {open_ && !mine && <p className="mt-2 text-center text-xs text-slate-500">Registration closes {fmtDateTime(e.regDeadline)}</p>}
              </div>
            </div>
            <div className="grid grid-cols-3 border-t border-slate-100 text-xs font-semibold text-slate-600">
              <a href={googleCalUrl(e)} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 py-3 hover:bg-slate-50">
                <CalendarPlus size={18} /> Google Cal
              </a>
              <button onClick={() => downloadIcs(e)} className="flex flex-col items-center gap-1 border-x border-slate-100 py-3 hover:bg-slate-50">
                <Download size={18} /> .ics file
              </button>
              <button onClick={share} className="flex flex-col items-center gap-1 py-3 hover:bg-slate-50">
                <Share2 size={18} /> Share
              </button>
            </div>
          </Card>
        </aside>
      </div>

      <RegisterModal e={e} open={open} onClose={() => setOpen(false)} />
      <SignInModal open={signIn} onClose={() => setSignIn(false)} />
    </div>
  )
}

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Card className="flex items-start gap-3 p-4">
      <span className="rounded-xl bg-indigo-50 p-2 text-indigo-600">{icon}</span>
      <div className="min-w-0">
        <div className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</div>
        <div className="text-sm font-semibold text-slate-800">{value}</div>
      </div>
    </Card>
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
    toast(res.reg.status === 'confirmed' ? 'Registration confirmed 🎉' : 'Added to waitlist', res.reg.status === 'confirmed' ? 'success' : 'info')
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
              <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 size={30} />
              </div>
              <h2 className="text-2xl font-bold">You're in, {done.name.split(' ')[0]}!</h2>
              <p className="mt-1 text-sm text-slate-500">Show this QR code at the entrance. It's also saved under My Tickets.</p>
              <div className="my-5 inline-block rounded-2xl border-2 border-dashed border-slate-200 p-4">
                <QR value={done.ticketCode} size={180} />
                <div className="mt-2 font-mono text-lg font-bold tracking-widest">{done.ticketCode}</div>
              </div>
            </>
          ) : (
            <>
              <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-amber-100 text-amber-600">
                <Hourglass size={28} />
              </div>
              <h2 className="text-2xl font-bold">You're on the waitlist</h2>
              <p className="mt-1 text-sm text-slate-500">If someone cancels, you'll be confirmed automatically and notified instantly.</p>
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
            <div className="flex gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle size={18} className="shrink-0" />
              <span>
                Heads up: this overlaps with <b>{conflicts[0].title}</b>, which you're already registered for.
              </span>
            </div>
          )}
          <Button size="lg" className="w-full">
            {confirmedCount(db, e.id) >= e.capacity ? 'Join waitlist' : 'Confirm registration'}
          </Button>
          <p className="text-center text-xs text-slate-400">Your details are shared only with the organiser of this event.</p>
        </form>
      )}
    </Modal>
  )
}

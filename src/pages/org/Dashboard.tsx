import { Eye, Pencil, Plus, RotateCcw, ScanLine } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PhaseBadge, Poster } from '../../components/EventCard'
import { Button, Card, Progress, Stat, useToast } from '../../components/ui'
import { confirmedCount, resetDemo, useDB, waitlistFor } from '../../lib/store'
import { fmtDateTime, phaseOf } from '../../lib/utils'

export default function Dashboard() {
  const db = useDB()
  const toast = useToast()
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past' | 'draft'>('all')

  const active = db.registrations.filter((r) => r.status !== 'cancelled')
  const confirmed = active.filter((r) => r.status === 'confirmed')
  const checkedIn = confirmed.filter((r) => r.checkedInAt)
  const ratings = db.registrations.filter((r) => r.feedback).map((r) => r.feedback!.rating)
  const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0
  const upcoming = db.events.filter((e) => e.status === 'published' && phaseOf(e) !== 'past')

  // registrations per day, last 14 days
  const days = useMemo(() => {
    const out: { label: string; n: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date()
      d.setHours(0, 0, 0, 0)
      d.setDate(d.getDate() - i)
      const next = d.getTime() + 86400000
      out.push({
        label: d.toLocaleDateString('en', { day: 'numeric', month: 'short' }),
        n: db.registrations.filter((r) => {
          const t = new Date(r.createdAt).getTime()
          return t >= d.getTime() && t < next
        }).length,
      })
    }
    return out
  }, [db])
  const maxDay = Math.max(1, ...days.map((d) => d.n))

  const events = db.events
    .filter((e) => (filter === 'all' ? true : filter === 'draft' ? e.status === 'draft' : e.status !== 'draft' && (filter === 'past' ? phaseOf(e) === 'past' : phaseOf(e) !== 'past')))
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-5xl tracking-tight">Dashboard</h1>
          <p className="mt-1 text-stone-500">Everything about your events, updating live.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/organiser/checkin">
            <Button variant="secondary">
              <ScanLine size={15} strokeWidth={1.75} /> Check-in
            </Button>
          </Link>
          <Link to="/organiser/new">
            <Button>
              <Plus size={15} /> New event
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Live events" value={upcoming.length} sub={`${db.events.length} total · ${db.events.filter((e) => e.status === 'draft').length} draft`} />
        <Stat label="Confirmed registrations" value={confirmed.length.toLocaleString()} sub={`${active.length - confirmed.length} on waitlists`} />
        <Stat label="Checked in" value={checkedIn.length} sub="across all events" />
        <Stat label="Average rating" value={avg ? avg.toFixed(1) : '—'} sub={`from ${ratings.length} reviews`} />
      </div>

      <Card className="mt-3 p-5">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 className="text-sm font-medium">Registrations, last 14 days</h2>
          <span className="text-[13px] text-stone-500">
            <span className="font-medium text-stone-900 tabular-nums">{days.reduce((a, d) => a + d.n, 0)}</span> total · <span className="font-medium text-accent tabular-nums">{days[days.length - 1].n}</span> today
          </span>
        </div>
        <div className="flex h-36 gap-2 border-b border-stone-200">
          {days.map((d, i) => (
            <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end" title={`${d.label}: ${d.n}`}>
              <span className="mb-1 text-[10px] tabular-nums text-stone-500 opacity-0 transition group-hover:opacity-100">{d.n}</span>
              <div className={`w-full max-w-7 rounded-t-[3px] transition ${i === days.length - 1 ? 'bg-accent' : 'bg-stone-300 group-hover:bg-stone-400'}`} style={{ height: `${(d.n / maxDay) * 85}%`, minHeight: d.n ? 3 : 1 }} />
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          {days.map((d, i) => (
            <span key={i} className="flex-1 text-center text-[10px] text-stone-500">{i % 3 === 1 || i === days.length - 1 ? (i === days.length - 1 ? 'Today' : d.label) : ''}</span>
          ))}
        </div>
      </Card>

      <div className="mb-3 mt-12 flex flex-wrap items-end justify-between gap-3 border-b border-stone-200">
        <h2 className="pb-3 font-display text-3xl">Your events</h2>
        <div className="-mb-px flex gap-5">
          {(['all', 'upcoming', 'past', 'draft'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`border-b-2 pb-3 text-sm capitalize ${filter === f ? 'border-ink font-medium text-stone-900' : 'border-transparent text-stone-500 hover:text-stone-900'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Linear-style list: one container, dividers, whole row is the click target */}
      <Card className="divide-y divide-stone-100 overflow-hidden">
        <div className="hidden grid-cols-[1fr_150px_80px_90px_72px] gap-4 px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-stone-500 md:grid">
          <span>Event</span>
          <span>Registered</span>
          <span className="text-right">Waitlist</span>
          <span className="text-right">Checked in</span>
          <span />
        </div>
        {events.map((e) => {
          const n = confirmedCount(db, e.id)
          const ci = db.registrations.filter((r) => r.eventId === e.id && r.checkedInAt).length
          const wl = waitlistFor(db, e.id).length
          return (
            <div key={e.id} className="group relative grid items-center gap-3 px-4 py-3 transition hover:bg-stone-50 md:grid-cols-[1fr_150px_80px_90px_72px] md:gap-4">
              <Link to={`/organiser/event/${e.id}`} className="flex min-w-0 items-center gap-3 after:absolute after:inset-0">
                <Poster e={e} size="thumb" className="h-10 w-10 text-xl" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium">{e.title}</span>
                    <PhaseBadge e={e} />
                  </div>
                  <div className="truncate text-[13px] text-stone-500">
                    {fmtDateTime(e.startsAt)} · {e.venue}
                  </div>
                </div>
              </Link>
              <div className="text-[13px]">
                <div className="tabular-nums">
                  <span className="font-medium">{n}</span>
                  <span className="text-stone-500"> / {e.capacity}</span>
                </div>
                <Progress value={n} max={e.capacity} className="mt-1.5" />
              </div>
              <div className="hidden text-right text-[13px] tabular-nums md:block">{wl || <span className="text-stone-300">—</span>}</div>
              <div className="hidden text-right text-[13px] tabular-nums md:block">{ci || <span className="text-stone-300">—</span>}</div>
              <div className="relative z-10 flex justify-end gap-0.5 opacity-60 transition group-hover:opacity-100">
                <Link to={`/organiser/edit/${e.id}`} title="Edit event" className="grid h-8 w-8 place-items-center rounded-md text-stone-500 hover:bg-stone-200 hover:text-stone-900">
                  <Pencil size={14} strokeWidth={1.75} />
                </Link>
                {e.status !== 'draft' && (
                  <Link to={`/event/${e.id}`} title="View public page" className="grid h-8 w-8 place-items-center rounded-md text-stone-500 hover:bg-stone-200 hover:text-stone-900">
                    <Eye size={14} strokeWidth={1.75} />
                  </Link>
                )}
              </div>
            </div>
          )
        })}
        {events.length === 0 && <p className="p-10 text-center text-sm text-stone-500">No events here yet.</p>}
      </Card>

      <div className="mt-10 text-center">
        <button
          onClick={() => {
            if (confirm('Reset all demo data? This restores the original sample events.')) {
              resetDemo()
              toast('Demo data restored', 'info')
            }
          }}
          className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-600"
        >
          <RotateCcw size={12} /> Reset demo data
        </button>
      </div>
    </div>
  )
}

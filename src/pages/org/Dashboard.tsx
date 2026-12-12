import { CalendarDays, CheckCircle2, Eye, Pencil, Plus, RotateCcw, ScanLine, Star, Ticket, TrendingUp, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CAT_ICON, PhaseBadge } from '../../components/EventCard'
import { Badge, Button, Card, Progress, Stat, useToast } from '../../components/ui'
import { confirmedCount, resetDemo, useDB, waitlistFor } from '../../lib/store'
import { coverStyle, fmtDateTime, phaseOf } from '../../lib/utils'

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
          <h1 className="text-3xl font-extrabold tracking-tight">Organiser dashboard</h1>
          <p className="text-slate-500">Everything about your events, live.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/organiser/checkin">
            <Button variant="secondary">
              <ScanLine size={16} /> Check-in scanner
            </Button>
          </Link>
          <Link to="/organiser/new">
            <Button>
              <Plus size={16} /> Create event
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Live events" value={upcoming.length} sub={`${db.events.length} total · ${db.events.filter((e) => e.status === 'draft').length} drafts`} icon={<CalendarDays size={18} />} />
        <Stat label="Registrations" value={confirmed.length.toLocaleString()} sub={`${active.length - confirmed.length} on waitlists`} icon={<Ticket size={18} />} tone="sky" />
        <Stat label="Checked in" value={checkedIn.length} sub="across all events" icon={<CheckCircle2 size={18} />} tone="green" />
        <Stat label="Avg. rating" value={avg ? avg.toFixed(1) : '—'} sub={`${ratings.length} reviews`} icon={<Star size={18} />} tone="amber" />
      </div>

      <Card className="mt-6 p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold">
            <TrendingUp size={18} className="text-indigo-600" /> Registrations — last 14 days
          </h2>
          <span className="text-sm text-slate-500">{days.reduce((a, d) => a + d.n, 0)} total</span>
        </div>
        <div className="flex h-44 gap-1.5">
          {days.map((d, i) => (
            <div key={i} className="group flex h-full flex-1 flex-col items-center gap-1">
              <div className="flex w-full flex-1 flex-col items-center justify-end">
                <span className="mb-1 text-[10px] font-semibold text-slate-500 opacity-0 transition group-hover:opacity-100">{d.n}</span>
                <div className="w-full rounded-t-md bg-gradient-to-t from-indigo-500 to-fuchsia-400 transition group-hover:from-indigo-600" style={{ height: `${(d.n / maxDay) * 85}%`, minHeight: d.n ? 4 : 2 }} />
              </div>
              <span className="hidden h-3 text-[10px] text-slate-400 sm:block">{i % 2 === 0 ? d.label : ''}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="mb-4 mt-10 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Your events</h2>
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {(['all', 'upcoming', 'past', 'draft'] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold capitalize ${filter === f ? 'bg-white shadow-sm' : 'text-slate-500'}`}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {events.map((e) => {
          const n = confirmedCount(db, e.id)
          const ci = db.registrations.filter((r) => r.eventId === e.id && r.checkedInAt).length
          const wl = waitlistFor(db, e.id).length
          const Icon = CAT_ICON[e.category]
          return (
            <Card key={e.id} className="flex flex-col gap-4 p-4 transition hover:shadow-md md:flex-row md:items-center">
              <Link to={`/organiser/event/${e.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl text-white" style={coverStyle(e.cover)}>
                  <Icon size={24} />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-bold hover:text-indigo-700">{e.title}</h3>
                    <PhaseBadge e={e} />
                    {e.status === 'published' && phaseOf(e) === 'upcoming' && <Badge color="green">Published</Badge>}
                  </div>
                  <div className="text-sm text-slate-500">
                    {fmtDateTime(e.startsAt)} · {e.venue}
                  </div>
                </div>
              </Link>
              <div className="grid grid-cols-3 gap-4 text-center text-sm md:w-80">
                <div>
                  <div className="font-bold">
                    {n}/{e.capacity}
                  </div>
                  <div className="text-xs text-slate-500">registered</div>
                  <Progress value={n} max={e.capacity} className="mt-1 h-1.5" />
                </div>
                <div>
                  <div className="font-bold">{wl}</div>
                  <div className="text-xs text-slate-500">waitlist</div>
                </div>
                <div>
                  <div className="font-bold">{ci}</div>
                  <div className="text-xs text-slate-500">checked in</div>
                </div>
              </div>
              <div className="flex gap-1">
                <Link to={`/organiser/event/${e.id}`}>
                  <Button size="sm">
                    <Users size={14} /> Manage
                  </Button>
                </Link>
                <Link to={`/organiser/edit/${e.id}`} title="Edit">
                  <Button size="sm" variant="secondary">
                    <Pencil size={14} />
                  </Button>
                </Link>
                {e.status !== 'draft' && (
                  <Link to={`/event/${e.id}`} title="View public page">
                    <Button size="sm" variant="secondary">
                      <Eye size={14} />
                    </Button>
                  </Link>
                )}
              </div>
            </Card>
          )
        })}
      </div>

      <div className="mt-10 text-center">
        <button
          onClick={() => {
            if (confirm('Reset all demo data? This restores the original sample events.')) {
              resetDemo()
              toast('Demo data restored', 'info')
            }
          }}
          className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600"
        >
          <RotateCcw size={12} /> Reset demo data
        </button>
      </div>
    </div>
  )
}

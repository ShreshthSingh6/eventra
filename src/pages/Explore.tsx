import { ArrowRight, CalendarDays, QrCode, Search, Sparkles, Ticket, Users, Zap } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CAT_ICON, EventCard } from '../components/EventCard'
import { Badge, Button, Empty, Select } from '../components/ui'
import { confirmedCount, useDB, useParticipant } from '../lib/store'
import { CATEGORIES, type Category } from '../lib/types'
import { coverStyle, countdown, fmtDateTime, phaseOf } from '../lib/utils'

type When = 'all' | 'week' | 'month' | 'past'

export default function Explore() {
  const db = useDB()
  const user = useParticipant()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState<Category | 'All'>('All')
  const [when, setWhen] = useState<When>('all')
  const [mode, setMode] = useState('any')
  const [sort, setSort] = useState('soonest')

  const published = db.events.filter((e) => e.status !== 'draft')

  const list = useMemo(() => {
    const now = Date.now()
    let l = published.filter((e) => {
      const p = phaseOf(e)
      if (when === 'past') { if (p !== 'past') return false }
      else if (p === 'past') return false
      const t = new Date(e.startsAt).getTime()
      if (when === 'week' && t - now > 7 * 86400000) return false
      if (when === 'month' && t - now > 31 * 86400000) return false
      if (cat !== 'All' && e.category !== cat) return false
      if (mode !== 'any' && e.mode !== mode) return false
      if (q) {
        const hay = `${e.title} ${e.tagline} ${e.venue} ${e.organiser} ${e.tags.join(' ')} ${e.category}`.toLowerCase()
        if (!q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false
      }
      return true
    })
    if (sort === 'soonest') l = l.sort((a, b) => a.startsAt.localeCompare(b.startsAt) * (when === 'past' ? -1 : 1))
    if (sort === 'popular') l = l.sort((a, b) => confirmedCount(db, b.id) - confirmedCount(db, a.id))
    if (sort === 'seats') l = l.sort((a, b) => b.capacity - confirmedCount(db, b.id) - (a.capacity - confirmedCount(db, a.id)))
    return l
  }, [published, q, cat, when, mode, sort, db])

  // personalised picks: categories the user has registered for
  const recommended = useMemo(() => {
    if (!user) return []
    const mine = db.registrations.filter((r) => r.email === user.email && r.status !== 'cancelled')
    const cats = new Set(mine.map((r) => db.events.find((e) => e.id === r.eventId)?.category))
    const ids = new Set(mine.map((r) => r.eventId))
    return published.filter((e) => cats.has(e.category) && !ids.has(e.id) && phaseOf(e) === 'upcoming').slice(0, 3)
  }, [user, db, published])

  const featured = published.find((e) => e.featured && phaseOf(e) === 'upcoming')
  const upcoming = published.filter((e) => phaseOf(e) !== 'past').length
  const totalRegs = db.registrations.filter((r) => r.status !== 'cancelled').length

  return (
    <div>
      {/* hero */}
      <section className="relative overflow-hidden bg-slate-950">
        <div className="absolute inset-0 opacity-60" style={{ backgroundImage: 'radial-gradient(60% 80% at 15% 10%,#4f46e5 0,transparent 60%),radial-gradient(50% 70% at 90% 30%,#c026d3 0,transparent 60%)' }} />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:py-20">
          <div>
            <Badge color="white" className="mb-5">
              <Sparkles size={12} className="text-fuchsia-500" /> {upcoming} events open · {totalRegs.toLocaleString()} registrations
            </Badge>
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Every event,{' '}
              <span className="bg-gradient-to-r from-indigo-300 via-fuchsia-300 to-pink-300 bg-clip-text text-transparent">one place.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-300">Discover what's happening, grab a QR ticket in seconds, and get live updates the moment anything changes. Organisers run the whole thing — from publishing to door check-in.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' })}>
                Explore events <ArrowRight size={18} />
              </Button>
              <Link to="/organiser">
                <Button size="lg" variant="secondary" className="border-white/20 bg-white/10 text-white hover:bg-white/20">
                  Host an event
                </Button>
              </Link>
            </div>
            <div className="mt-10 grid max-w-lg grid-cols-3 gap-4 text-slate-300">
              {[
                [Ticket, 'QR tickets'],
                [Zap, 'Live updates'],
                [Users, 'Smart waitlist'],
              ].map(([I, t]) => {
                const Ico = I as typeof Ticket
                return (
                  <div key={t as string} className="flex items-center gap-2 text-sm">
                    <Ico size={16} className="text-indigo-300" /> {t as string}
                  </div>
                )
              })}
            </div>
          </div>
          {featured && (
            <Link to={`/event/${featured.id}`} className="group relative hidden overflow-hidden rounded-3xl border border-white/10 shadow-2xl lg:block" style={coverStyle(featured.cover)}>
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
              <QrCode className="absolute right-6 top-6 text-white/20" size={110} />
              <div className="relative flex h-full min-h-80 flex-col justify-end p-7 text-white">
                <Badge color="white" className="mb-3 w-fit">
                  ⭐ Featured · starts {countdown(featured.startsAt)}
                </Badge>
                <h2 className="text-2xl font-bold">{featured.title}</h2>
                <p className="mt-1 text-white/80">{featured.tagline}</p>
                <div className="mt-4 flex items-center gap-2 text-sm text-white/90">
                  <CalendarDays size={16} /> {fmtDateTime(featured.startsAt)}
                </div>
                <div className="mt-4 flex items-center gap-1 text-sm font-semibold group-hover:gap-2">
                  View & register <ArrowRight size={16} className="transition-all" />
                </div>
              </div>
            </Link>
          )}
        </div>
      </section>

      <section id="events" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-10 sm:px-6">
        {recommended.length > 0 && (
          <div className="mb-10">
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
              <Sparkles size={20} className="text-fuchsia-500" /> Recommended for you, {user!.name.split(' ')[0]}
            </h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recommended.map((e) => (
                <EventCard key={e.id} e={e} />
              ))}
            </div>
          </div>
        )}

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{when === 'past' ? 'Past events' : 'Upcoming events'}</h2>
            <p className="text-sm text-slate-500">{list.length} result{list.length !== 1 && 's'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-64 flex-1">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search events, clubs, tags…"
                className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/15"
              />
            </div>
            <Select value={when} onChange={(e) => setWhen(e.target.value as When)} className="w-auto">
              <option value="all">Any time</option>
              <option value="week">Next 7 days</option>
              <option value="month">Next 30 days</option>
              <option value="past">Past events</option>
            </Select>
            <Select value={mode} onChange={(e) => setMode(e.target.value)} className="w-auto">
              <option value="any">Any format</option>
              <option>Offline</option>
              <option>Online</option>
              <option>Hybrid</option>
            </Select>
            <Select value={sort} onChange={(e) => setSort(e.target.value)} className="w-auto">
              <option value="soonest">Soonest</option>
              <option value="popular">Most popular</option>
              <option value="seats">Most seats left</option>
            </Select>
          </div>
        </div>

        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {(['All', ...CATEGORIES] as const).map((c) => {
            const Icon = c === 'All' ? Sparkles : CAT_ICON[c]
            return (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${cat === c ? 'bg-slate-900 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}
              >
                <Icon size={14} /> {c}
              </button>
            )
          })}
        </div>

        {list.length === 0 ? (
          <Empty icon={<Search size={22} />} title="No events match" text="Try another category or clear your search." action={<Button variant="secondary" onClick={() => (setQ(''), setCat('All'), setWhen('all'), setMode('any'))}>Clear filters</Button>} />
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {list.map((e) => (
              <EventCard key={e.id} e={e} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

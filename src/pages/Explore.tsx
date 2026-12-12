import { ArrowRight, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CAT_ICON, EventCard, Poster } from '../components/EventCard'
import { Button, Empty, Select } from '../components/ui'
import { confirmedCount, useDB, useParticipant } from '../lib/store'
import { CATEGORIES, type Category } from '../lib/types'
import { cn, countdown, fmtDate, fmtTime, phaseOf } from '../lib/utils'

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
      if (when === 'past') {
        if (p !== 'past') return false
      } else if (p === 'past') return false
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

  const recommended = useMemo(() => {
    if (!user) return []
    const mine = db.registrations.filter((r) => r.email === user.email && r.status !== 'cancelled')
    const cats = new Set(mine.map((r) => db.events.find((e) => e.id === r.eventId)?.category))
    const ids = new Set(mine.map((r) => r.eventId))
    return published.filter((e) => cats.has(e.category) && !ids.has(e.id) && phaseOf(e) === 'upcoming').slice(0, 3)
  }, [user, db, published])

  const featured = published.find((e) => e.featured && phaseOf(e) === 'upcoming')
  const upcoming = published.filter((e) => phaseOf(e) !== 'past').length
  const people = new Set(db.registrations.filter((r) => r.status !== 'cancelled').map((r) => r.email)).size
  const filtered = q || cat !== 'All' || when !== 'all' || mode !== 'any'

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      {/* intro — plain, confident, no hero gradient */}
      <section className="pb-10 pt-14 sm:pt-20">
        <p className="text-[13px] text-stone-500">
          {upcoming} events open · {people.toLocaleString()} people registered
        </p>
        <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[1] tracking-[-.015em] text-stone-900 sm:text-7xl">
          Find something worth <em className="text-accent">showing up</em> for.
        </h1>
        <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-stone-600">Workshops, hackathons, fests and talks happening around campus. Register in seconds, keep your ticket on your phone, and hear about changes the moment they happen.</p>
        <div className="mt-8 flex max-w-xl gap-2">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' })}
              placeholder="Search events, clubs or topics"
              aria-label="Search events"
              className="h-11 w-full rounded-lg border border-stone-300 bg-white pl-9 pr-3 text-[15px] outline-none placeholder:text-stone-400 focus:border-ink focus:ring-2 focus:ring-ink/10"
            />
          </div>
          <Button size="lg" onClick={() => document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' })}>
            Browse
          </Button>
        </div>
      </section>

      {/* featured — a wide editorial card */}
      {featured && !filtered && (
        <Link to={`/event/${featured.id}`} className="group mb-14 grid overflow-hidden rounded-xl border border-stone-200 bg-white md:grid-cols-[1.15fr_1fr]">
          <Poster e={featured} size="hero" />
          <div className="flex flex-col p-6 sm:p-8">
            <span className="text-[11px] font-medium uppercase tracking-[.14em] text-accent">Featured · starts {countdown(featured.startsAt)}</span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight">{featured.title}</h2>
            <p className="mt-2 text-stone-600">{featured.tagline}</p>
            <dl className="mt-6 grid grid-cols-[72px_1fr] gap-y-2 text-sm">
              <dt className="text-stone-500">When</dt>
              <dd>
                {fmtDate(featured.startsAt)}, {fmtTime(featured.startsAt)}
              </dd>
              <dt className="text-stone-500">Where</dt>
              <dd>{featured.venue}</dd>
              <dt className="text-stone-500">Hosted by</dt>
              <dd>{featured.organiser}</dd>
            </dl>
            <div className="mt-auto flex items-center justify-between pt-8">
              <span className="text-sm text-stone-500">
                {confirmedCount(db, featured.id)} of {featured.capacity} seats taken
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-medium group-hover:gap-2 transition-all">
                View event <ArrowRight size={15} />
              </span>
            </div>
          </div>
        </Link>
      )}

      {recommended.length > 0 && !filtered && (
        <section className="mb-14">
          <h2 className="mb-5 text-lg font-semibold tracking-tight">Picked for you</h2>
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map((e) => (
              <EventCard key={e.id} e={e} />
            ))}
          </div>
        </section>
      )}

      <section id="events" className="scroll-mt-16 pb-20">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-200">
          {/* category tabs, Airbnb-style: icon + label, underline for active */}
          <div className="-mb-px flex gap-5 overflow-x-auto">
            {(['All', ...CATEGORIES] as const).map((c) => {
              const Icon = c === 'All' ? null : CAT_ICON[c]
              return (
                <button
                  key={c}
                  onClick={() => setCat(c)}
                  className={cn('flex shrink-0 items-center gap-1.5 border-b-2 pb-3 text-sm transition-colors', cat === c ? 'border-ink font-medium text-stone-900' : 'border-transparent text-stone-500 hover:text-stone-900')}
                >
                  {Icon && <Icon size={15} strokeWidth={1.75} />}
                  {c}
                </button>
              )
            })}
          </div>
          <div className="flex gap-2 pb-2.5">
            <Select value={when} onChange={(e) => setWhen(e.target.value as When)} className="h-8 w-auto text-[13px]" aria-label="When">
              <option value="all">Any date</option>
              <option value="week">Next 7 days</option>
              <option value="month">Next 30 days</option>
              <option value="past">Past events</option>
            </Select>
            <Select value={mode} onChange={(e) => setMode(e.target.value)} className="h-8 w-auto text-[13px]" aria-label="Format">
              <option value="any">Any format</option>
              <option>Offline</option>
              <option>Online</option>
              <option>Hybrid</option>
            </Select>
            <Select value={sort} onChange={(e) => setSort(e.target.value)} className="h-8 w-auto text-[13px]" aria-label="Sort">
              <option value="soonest">Soonest</option>
              <option value="popular">Most popular</option>
              <option value="seats">Most seats left</option>
            </Select>
          </div>
        </div>

        <p className="my-6 text-[13px] text-stone-500">
          {list.length} {when === 'past' ? 'past' : 'upcoming'} event{list.length !== 1 && 's'}
          {q && <> matching “{q}”</>}
        </p>

        {list.length === 0 ? (
          <Empty
            icon={<Search size={22} />}
            title="No events match"
            text="Try another category or clear your search."
            action={
              <Button variant="secondary" onClick={() => (setQ(''), setCat('All'), setWhen('all'), setMode('any'))}>
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((e) => (
              <EventCard key={e.id} e={e} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

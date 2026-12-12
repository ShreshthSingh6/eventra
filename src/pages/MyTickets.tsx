import { Award, CalendarDays, Hourglass, MapPin, Star, Ticket } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { QR } from '../components/EventCard'
import { SignInModal } from '../components/Layout'
import { Badge, Button, Card, Empty } from '../components/ui'
import { useDB, useParticipant, waitlistFor } from '../lib/store'
import { countdown, coverStyle, fmtDateTime, phaseOf } from '../lib/utils'

type Tab = 'upcoming' | 'past' | 'cancelled'

export default function MyTickets() {
  const db = useDB()
  const user = useParticipant()
  const [signIn, setSignIn] = useState(false)
  const [tab, setTab] = useState<Tab>('upcoming')

  if (!user)
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <Empty icon={<Ticket />} title="Sign in to see your tickets" text="Use the email you registered with. All your QR tickets and live updates live here." action={<Button onClick={() => setSignIn(true)}>Sign in</Button>} />
        <SignInModal open={signIn} onClose={() => setSignIn(false)} />
      </div>
    )

  const mine = db.registrations
    .filter((r) => r.email === user.email)
    .map((r) => ({ r, e: db.events.find((x) => x.id === r.eventId)! }))
    .filter((x) => x.e)
    .sort((a, b) => a.e.startsAt.localeCompare(b.e.startsAt))

  const groups: Record<Tab, typeof mine> = {
    upcoming: mine.filter((x) => x.r.status !== 'cancelled' && phaseOf(x.e) !== 'past'),
    past: mine.filter((x) => x.r.status !== 'cancelled' && phaseOf(x.e) === 'past').reverse(),
    cancelled: mine.filter((x) => x.r.status === 'cancelled'),
  }
  const list = groups[tab]
  const attended = mine.filter((x) => x.r.checkedInAt).length

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">My Tickets</h1>
          <p className="text-slate-500">
            Signed in as <b>{user.email}</b>
          </p>
        </div>
        <div className="flex gap-3">
          <Card className="px-4 py-2 text-center">
            <div className="text-xl font-bold">{groups.upcoming.length}</div>
            <div className="text-xs text-slate-500">Upcoming</div>
          </Card>
          <Card className="px-4 py-2 text-center">
            <div className="text-xl font-bold">{attended}</div>
            <div className="text-xs text-slate-500">Attended</div>
          </Card>
        </div>
      </div>

      <div className="mb-6 inline-flex rounded-xl bg-slate-100 p-1">
        {(['upcoming', 'past', 'cancelled'] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`rounded-lg px-4 py-1.5 text-sm font-semibold capitalize transition ${tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>
            {t} ({groups[t].length})
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty icon={<Ticket />} title={tab === 'upcoming' ? 'No upcoming tickets' : `No ${tab} tickets`} text="Find something you'll love on the Explore page." action={<Link to="/"><Button>Explore events</Button></Link>} />
      ) : (
        <div className="space-y-4">
          {list.map(({ r, e }) => {
            const pos = r.status === 'waitlisted' ? waitlistFor(db, e.id).findIndex((x) => x.id === r.id) + 1 : 0
            return (
              <Link key={r.id} to={`/ticket/${r.ticketCode}`} className="group flex overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-lg">
                <div className="hidden w-3 sm:block" style={coverStyle(e.cover)} />
                <div className="flex flex-1 flex-col gap-2 p-5">
                  <div className="flex flex-wrap gap-2">
                    {r.status === 'cancelled' ? (
                      <Badge color="red">Cancelled</Badge>
                    ) : r.checkedInAt ? (
                      <Badge color="green">✓ Attended</Badge>
                    ) : r.status === 'waitlisted' ? (
                      <Badge color="amber">
                        <Hourglass size={12} /> Waitlist #{pos}
                      </Badge>
                    ) : (
                      <Badge color="green">Confirmed</Badge>
                    )}
                    {phaseOf(e) === 'upcoming' && r.status !== 'cancelled' && <Badge color="indigo">Starts {countdown(e.startsAt)}</Badge>}
                    {e.status === 'cancelled' && <Badge color="red">Event cancelled</Badge>}
                  </div>
                  <h3 className="text-lg font-bold group-hover:text-indigo-700">{e.title}</h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                    <span className="flex items-center gap-1">
                      <CalendarDays size={14} /> {fmtDateTime(e.startsAt)}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={14} /> {e.venue}
                    </span>
                  </div>
                  {tab === 'past' && r.checkedInAt && (
                    <div className="mt-1 flex flex-wrap gap-2 text-sm font-semibold">
                      <span className="flex items-center gap-1 text-indigo-600">
                        <Award size={14} /> Certificate ready
                      </span>
                      {!r.feedback && (
                        <span className="flex items-center gap-1 text-amber-600">
                          <Star size={14} /> Rate this event
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="hidden items-center border-l-2 border-dashed border-slate-200 p-4 sm:flex">
                  {r.status === 'confirmed' ? <QR value={r.ticketCode} size={96} /> : <div className="grid h-24 w-24 place-items-center text-slate-300"><Ticket size={40} /></div>}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

import { Award, CalendarDays, Hourglass, MapPin, Star, Ticket } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Poster, QR } from '../components/EventCard'
import { SignInModal } from '../components/Layout'
import { Badge, Button, Empty } from '../components/ui'
import { useDB, useParticipant, waitlistFor } from '../lib/store'
import { countdown, fmtDateTime, phaseOf } from '../lib/utils'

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
          <h1 className="font-display text-5xl tracking-tight">My tickets</h1>
          <p className="text-stone-500">
            Signed in as <b>{user.email}</b>
          </p>
        </div>
        <p className="text-sm text-stone-500">
          <span className="font-medium text-stone-900">{groups.upcoming.length}</span> upcoming · <span className="font-medium text-stone-900">{attended}</span> attended
        </p>
      </div>

      <div className="mb-6 flex gap-5 border-b border-stone-200">
        {(['upcoming', 'past', 'cancelled'] as Tab[]).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`-mb-px border-b-2 pb-3 text-sm capitalize transition ${tab === t ? 'border-ink font-medium text-stone-900' : 'border-transparent text-stone-500 hover:text-stone-900'}`}>
            {t} ({groups[t].length})
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Empty icon={<Ticket />} title={tab === 'upcoming' ? 'No upcoming tickets' : `No ${tab} tickets`} text="Find something you'll love on the Explore page." action={<Link to="/"><Button>Explore events</Button></Link>} />
      ) : (
        <div className="space-y-3">
          {list.map(({ r, e }) => {
            const pos = r.status === 'waitlisted' ? waitlistFor(db, e.id).findIndex((x) => x.id === r.id) + 1 : 0
            return (
              <Link key={r.id} to={`/ticket/${r.ticketCode}`} className="group flex items-stretch overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:border-stone-300">
                <div className="hidden p-4 pr-0 sm:block"><Poster e={e} size="thumb" className="h-16 w-16 text-3xl" /></div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-4">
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
                    {phaseOf(e) === 'upcoming' && r.status !== 'cancelled' && <Badge color="slate">Starts {countdown(e.startsAt)}</Badge>}
                    {e.status === 'cancelled' && <Badge color="red">Event cancelled</Badge>}
                  </div>
                  <h3 className="font-medium group-hover:underline group-hover:decoration-stone-300 group-hover:underline-offset-4">{e.title}</h3>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-stone-500">
                    <span className="flex items-center gap-1">
                      <CalendarDays size={14} /> {fmtDateTime(e.startsAt)}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin size={14} /> {e.venue}
                    </span>
                  </div>
                  {tab === 'past' && r.checkedInAt && (
                    <div className="mt-1 flex flex-wrap gap-3 text-[13px] font-medium">
                      <span className="flex items-center gap-1 text-stone-900">
                        <Award size={14} /> Certificate ready
                      </span>
                      {!r.feedback && (
                        <span className="flex items-center gap-1 text-[#8a5a00]">
                          <Star size={14} /> Rate this event
                        </span>
                      )}
                    </div>
                  )}
                </div>
                <div className="hidden items-center border-l border-dashed border-stone-300 p-4 sm:flex">
                  {r.status === 'confirmed' ? <QR value={r.ticketCode} size={80} /> : <div className="grid h-20 w-20 place-items-center text-stone-300"><Ticket size={28} strokeWidth={1.5} /></div>}
                </div>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

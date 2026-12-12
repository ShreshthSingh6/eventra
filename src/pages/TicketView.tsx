import { ArrowLeft, Award, CalendarPlus, CheckCircle2, Hourglass, MapPin, Printer, Star, XCircle } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QR } from '../components/EventCard'
import { Button, Card, Empty, Modal, Textarea, useToast } from '../components/ui'
import { cancelRegistration, submitFeedback, useDB, waitlistFor } from '../lib/store'
import { coverStyle, fmtDate, fmtTime, googleCalUrl, phaseOf, timeAgo } from '../lib/utils'

export default function TicketView() {
  const { code } = useParams()
  const db = useDB()
  const toast = useToast()
  const [confirm, setConfirm] = useState(false)
  const r = db.registrations.find((x) => x.ticketCode === code)
  const e = r && db.events.find((x) => x.id === r.eventId)
  if (!r || !e)
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <Empty icon={<XCircle />} title="Ticket not found" action={<Link to="/tickets"><Button>My tickets</Button></Link>} />
      </div>
    )

  const phase = phaseOf(e)
  const pos = r.status === 'waitlisted' ? waitlistFor(db, e.id).findIndex((x) => x.id === r.id) + 1 : 0
  const anns = db.announcements.filter((a) => a.eventId === e.id).slice(0, 3)

  return (
    <div className="mx-auto max-w-lg px-4 py-8">
      <Link to="/tickets" className="no-print mb-4 flex w-fit items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeft size={16} /> My tickets
      </Link>

      {/* ticket */}
      <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-slate-900/10 ring-1 ring-slate-200">
        <div className="p-6 text-white" style={coverStyle(e.cover)}>
          <div className="text-xs font-semibold uppercase tracking-widest text-white/80">{e.organiser} presents</div>
          <h1 className="mt-1 text-2xl font-extrabold leading-tight">{e.title}</h1>
          <div className="mt-4 grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-white/70">Date</div>
              <div className="font-semibold">{fmtDate(e.startsAt)}</div>
            </div>
            <div>
              <div className="text-white/70">Time</div>
              <div className="font-semibold">{fmtTime(e.startsAt)}</div>
            </div>
            <div className="col-span-2">
              <div className="text-white/70">Venue</div>
              <div className="flex items-center gap-1 font-semibold">
                <MapPin size={14} /> {e.venue}
              </div>
            </div>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -left-4 -top-4 h-8 w-8 rounded-full bg-slate-50" />
          <div className="absolute -right-4 -top-4 h-8 w-8 rounded-full bg-slate-50" />
          <div className="mx-6 border-t-2 border-dashed border-slate-200" />
        </div>
        <div className="flex flex-col items-center p-6">
          {r.status === 'cancelled' ? (
            <div className="py-8 text-center text-rose-600">
              <XCircle size={48} className="mx-auto" />
              <div className="mt-2 text-lg font-bold">Registration cancelled</div>
            </div>
          ) : r.status === 'waitlisted' ? (
            <div className="py-8 text-center text-amber-600">
              <Hourglass size={48} className="mx-auto" />
              <div className="mt-2 text-lg font-bold">You're #{pos} on the waitlist</div>
              <p className="mt-1 max-w-xs text-sm text-slate-500">This page turns into a QR ticket automatically when a seat opens up.</p>
            </div>
          ) : (
            <>
              <div className={r.checkedInAt ? 'opacity-40' : ''}>
                <QR value={r.ticketCode} size={220} />
              </div>
              {r.checkedInAt && (
                <div className="-mt-32 mb-24 rotate-[-8deg] rounded-xl border-4 border-emerald-500 bg-white/90 px-4 py-2 text-xl font-black uppercase text-emerald-600">Checked in</div>
              )}
              <div className="mt-3 font-mono text-2xl font-bold tracking-[.2em]">{r.ticketCode}</div>
            </>
          )}
          <div className="mt-4 w-full rounded-xl bg-slate-50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Attendee</span>
              <span className="font-semibold">{r.name}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-slate-500">Email</span>
              <span className="font-semibold">{r.email}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-slate-500">Status</span>
              <span className="font-semibold capitalize">{r.checkedInAt ? `Checked in ${timeAgo(r.checkedInAt)}` : r.status}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="no-print mt-5 space-y-4">
        {r.status !== 'cancelled' && (
          <div className="grid grid-cols-2 gap-2">
            <a href={googleCalUrl(e)} target="_blank" rel="noreferrer">
              <Button variant="secondary" className="w-full">
                <CalendarPlus size={16} /> Calendar
              </Button>
            </a>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer size={16} /> Print / PDF
            </Button>
          </div>
        )}

        {r.checkedInAt && (phase !== 'upcoming') && (
          <Link to={`/certificate/${r.ticketCode}`}>
            <Button className="w-full" size="lg">
              <Award size={18} /> Download participation certificate
            </Button>
          </Link>
        )}

        {r.checkedInAt && phase === 'past' && <Feedback regId={r.id} existing={r.feedback} onDone={() => toast('Thanks for the feedback!')} />}

        {anns.length > 0 && (
          <Card className="p-4">
            <div className="mb-2 text-sm font-bold">Latest from the organiser</div>
            {anns.map((a) => (
              <p key={a.id} className="border-t border-slate-100 py-2 text-sm text-slate-600 first:border-0">
                {a.message} <span className="text-xs text-slate-400">· {timeAgo(a.createdAt)}</span>
              </p>
            ))}
          </Card>
        )}

        <Link to={`/event/${e.id}`} className="block text-center text-sm font-semibold text-indigo-600 hover:underline">
          View event page
        </Link>

        {r.status !== 'cancelled' && !r.checkedInAt && phase === 'upcoming' && (
          <button onClick={() => setConfirm(true)} className="mx-auto block text-sm font-medium text-rose-600 hover:underline">
            Can't make it? Cancel registration
          </button>
        )}
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Cancel registration?">
        <p className="text-sm text-slate-600">Your seat will be released and automatically offered to the next person on the waitlist. This can't be undone.</p>
        <div className="mt-5 flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setConfirm(false)}>
            Keep my seat
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={() => {
              cancelRegistration(r.id)
              setConfirm(false)
              toast('Registration cancelled', 'info')
            }}
          >
            Cancel registration
          </Button>
        </div>
      </Modal>
    </div>
  )
}

function Feedback({ regId, existing, onDone }: { regId: string; existing?: { rating: number; comment: string }; onDone: () => void }) {
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState(existing?.comment ?? '')
  if (existing)
    return (
      <Card className="flex items-center gap-3 p-4 text-sm">
        <CheckCircle2 className="text-emerald-600" size={20} /> You rated this event {existing.rating}/5. Thank you!
      </Card>
    )
  return (
    <Card className="p-5">
      <div className="font-bold">How was the event?</div>
      <div className="my-3 flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)} aria-label={`${n} stars`}>
            <Star size={30} className={(hover || rating) >= n ? 'fill-amber-400 text-amber-400' : 'text-slate-300'} />
          </button>
        ))}
      </div>
      <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="What did you love? What could be better?" />
      <Button
        className="mt-3 w-full"
        disabled={!rating}
        onClick={() => {
          submitFeedback(regId, rating, comment)
          onDone()
        }}
      >
        Submit feedback
      </Button>
    </Card>
  )
}

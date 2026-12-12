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
      <Link to="/tickets" className="no-print mb-4 flex w-fit items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-900">
        <ArrowLeft size={16} /> My tickets
      </Link>

      {/* ticket */}
      <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-stone-200">
        <div className="relative overflow-hidden p-6" style={coverStyle(e.cover)}>
          <div className="dots pointer-events-none absolute -right-6 -top-6 h-32 w-40 opacity-[.13]" />
          <div className="relative text-[11px] font-medium uppercase tracking-[.14em] opacity-70">{e.organiser} presents</div>
          <h1 className="relative mt-2 font-display text-[34px] leading-[1.02]">{e.title}</h1>
          <div className="relative mt-6 grid grid-cols-2 gap-4 text-sm">
            <div>
              <div className="opacity-60">Date</div>
              <div className="font-semibold">{fmtDate(e.startsAt)}</div>
            </div>
            <div>
              <div className="opacity-60">Time</div>
              <div className="font-semibold">{fmtTime(e.startsAt)}</div>
            </div>
            <div className="col-span-2">
              <div className="opacity-60">Venue</div>
              <div className="flex items-center gap-1 font-semibold">
                <MapPin size={14} /> {e.venue}
              </div>
            </div>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -left-4 -top-4 h-8 w-8 rounded-full bg-paper" />
          <div className="absolute -right-4 -top-4 h-8 w-8 rounded-full bg-paper" />
          <div className="mx-6 border-t-2 border-dashed border-stone-200" />
        </div>
        <div className="flex flex-col items-center p-6">
          {r.status === 'cancelled' ? (
            <div className="py-8 text-center text-[#a8321f]">
              <XCircle size={36} strokeWidth={1.5} className="mx-auto" />
              <div className="mt-2 text-lg font-semibold">Registration cancelled</div>
            </div>
          ) : r.status === 'waitlisted' ? (
            <div className="py-8 text-center text-[#8a5a00]">
              <Hourglass size={36} strokeWidth={1.5} className="mx-auto" />
              <div className="mt-2 text-lg font-semibold">You're #{pos} on the waitlist</div>
              <p className="mt-1 max-w-xs text-sm text-stone-500">This page turns into a QR ticket automatically when a seat opens up.</p>
            </div>
          ) : (
            <>
              <div className={r.checkedInAt ? 'opacity-40' : ''}>
                <QR value={r.ticketCode} size={220} />
              </div>
              {r.checkedInAt && (
                <div className="-mt-32 mb-24 rotate-[-6deg] rounded-md border-2 border-[#2f6b3f] bg-white px-3 py-1 text-lg font-semibold uppercase tracking-wider text-[#2f6b3f]">Checked in</div>
              )}
              <div className="mt-3 font-mono text-xl tracking-[.18em]">{r.ticketCode}</div>
            </>
          )}
          <div className="mt-4 w-full rounded-xl bg-stone-50 p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-stone-500">Attendee</span>
              <span className="font-semibold">{r.name}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-stone-500">Email</span>
              <span className="font-semibold">{r.email}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-stone-500">Status</span>
              <span className="font-medium first-letter:uppercase">{r.checkedInAt ? `Checked in ${timeAgo(r.checkedInAt)}` : r.status}</span>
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
            <div className="mb-2 text-sm font-semibold">Latest from the organiser</div>
            {anns.map((a) => (
              <p key={a.id} className="border-t border-stone-100 py-2 text-sm text-stone-600 first:border-0">
                {a.message} <span className="text-xs text-stone-500">· {timeAgo(a.createdAt)}</span>
              </p>
            ))}
          </Card>
        )}

        <Link to={`/event/${e.id}`} className="block text-center text-sm font-semibold text-stone-900 hover:underline">
          View event page
        </Link>

        {r.status !== 'cancelled' && !r.checkedInAt && phase === 'upcoming' && (
          <button onClick={() => setConfirm(true)} className="mx-auto block text-sm font-medium text-[#a8321f] hover:underline">
            Can't make it? Cancel registration
          </button>
        )}
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Cancel registration?">
        <p className="text-sm text-stone-600">Your seat will be released and automatically offered to the next person on the waitlist. This can't be undone.</p>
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
        <CheckCircle2 className="text-[#2f6b3f]" size={20} /> You rated this event {existing.rating}/5. Thank you!
      </Card>
    )
  return (
    <Card className="p-5">
      <div className="font-semibold">How was the event?</div>
      <div className="my-3 flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onMouseEnter={() => setHover(n)} onClick={() => setRating(n)} aria-label={`${n} stars`}>
            <Star size={30} className={(hover || rating) >= n ? 'fill-amber-400 text-amber-400' : 'text-stone-300'} />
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

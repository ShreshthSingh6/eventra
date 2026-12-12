import { ArrowLeft, BarChart3, CheckCircle2, Download, Eye, Hourglass, Megaphone, Pencil, ScanLine, Search, Send, Star, Trash2, Undo2, UserCheck, Users, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PhaseBadge, Poster } from '../../components/EventCard'
import { Badge, Button, Card, Empty, Modal, Progress, Select, Stat, Textarea, useToast } from '../../components/ui'
import { cancelRegistration, checkIn, deleteAnnouncement, postAnnouncement, setStatus, undoCheckIn, useDB, waitlistFor } from '../../lib/store'
import type { Announcement, Registration } from '../../lib/types'
import { download, fmtDateTime, slug, timeAgo, toCsv } from '../../lib/utils'

type Tab = 'attendees' | 'updates' | 'insights'

export default function ManageEvent() {
  const { id } = useParams()
  const db = useDB()
  const [tab, setTab] = useState<Tab>('attendees')
  const e = db.events.find((x) => x.id === id)
  if (!e)
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <Empty icon={<XCircle />} title="Event not found" action={<Link to="/organiser"><Button>Dashboard</Button></Link>} />
      </div>
    )
  const regs = db.registrations.filter((r) => r.eventId === e.id)
  const confirmed = regs.filter((r) => r.status === 'confirmed')
  const ci = confirmed.filter((r) => r.checkedInAt).length
  const wl = waitlistFor(db, e.id)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link to="/organiser" className="mb-4 flex w-fit items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-900">
        <ArrowLeft size={16} /> Dashboard
      </Link>
      <div className="mb-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Poster e={e} size="thumb" className="h-14 w-14 text-3xl" />
            <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-4xl leading-tight tracking-tight">{e.title}</h1>
              <PhaseBadge e={e} />
            </div>
            <p className="text-sm text-stone-500">
              {fmtDateTime(e.startsAt)} · {e.venue}
            </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to={`/organiser/checkin?event=${e.id}`}>
              <Button>
                <ScanLine size={15} strokeWidth={1.75} /> Open check-in
              </Button>
            </Link>
            <Link to={`/organiser/edit/${e.id}`}>
              <Button variant="secondary">
                <Pencil size={15} strokeWidth={1.75} /> Edit
              </Button>
            </Link>
            {e.status !== 'draft' && (
              <Link to={`/event/${e.id}`}>
                <Button variant="secondary">
                  <Eye size={15} strokeWidth={1.75} /> Public page
                </Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Confirmed" value={`${confirmed.length}/${e.capacity}`} sub={<Progress value={confirmed.length} max={e.capacity} className="mt-1" />} icon={<Users size={18} />} />
        <Stat label="Waitlist" value={wl.length} sub={e.waitlist ? 'auto-promotion on' : 'waitlist disabled'} icon={<Hourglass size={18} />} />
        <Stat label="Checked in" value={ci} sub={confirmed.length ? `${Math.round((ci / confirmed.length) * 100)}% attendance` : '—'} icon={<UserCheck size={18} />} />
        <Stat label="Cancelled" value={regs.filter((r) => r.status === 'cancelled').length} sub="seats released" icon={<XCircle size={18} />} />
      </div>

      <div className="mb-5 mt-8 flex gap-5 border-b border-stone-200">
        {(
          [
            ['attendees', Users, 'Attendees'],
            ['updates', Megaphone, 'Announcements'],
            ['insights', BarChart3, 'Insights'],
          ] as const
        ).map(([k, I, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`-mb-px flex items-center gap-1.5 border-b-2 pb-3 text-sm ${tab === k ? 'border-ink font-medium text-stone-900' : 'border-transparent text-stone-500 hover:text-stone-900'}`}>
            <I size={14} /> {l}
          </button>
        ))}
      </div>

      {tab === 'attendees' && <Attendees regs={regs} eventId={e.id} />}
      {tab === 'updates' && <Updates eventId={e.id} anns={db.announcements.filter((a) => a.eventId === e.id)} reach={regs.filter((r) => r.status !== 'cancelled').length} />}
      {tab === 'insights' && <Insights regs={regs} eventId={e.id} />}
    </div>
  )
}

function Attendees({ regs, eventId }: { regs: Registration[]; eventId: string }) {
  const db = useDB()
  const toast = useToast()
  const e = db.events.find((x) => x.id === eventId)!
  const [q, setQ] = useState('')
  const [status, setStatusF] = useState('all')
  const [view, setView] = useState<Registration | null>(null)
  const wl = waitlistFor(db, eventId)

  const list = regs
    .filter((r) => {
      if (status === 'checkedin') return !!r.checkedInAt
      if (status === 'notcheckedin') return r.status === 'confirmed' && !r.checkedInAt
      if (status !== 'all' && r.status !== status) return false
      return true
    })
    .filter((r) => !q || `${r.name} ${r.email} ${r.ticketCode} ${r.college} ${r.phone}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <Card>
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-100 p-4">
        <div className="relative min-w-56 flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-500" />
          <input value={q} onChange={(x) => setQ(x.target.value)} placeholder="Search name, email, ticket, college…" className="h-9 w-full rounded-lg border border-stone-300 pl-9 pr-3 text-sm outline-none focus:border-ink focus:ring-2 focus:ring-ink/10" />
        </div>
        <Select value={status} onChange={(x) => setStatusF(x.target.value)} className="w-auto py-2">
          <option value="all">All ({regs.length})</option>
          <option value="confirmed">Confirmed</option>
          <option value="waitlisted">Waitlisted</option>
          <option value="checkedin">Checked in</option>
          <option value="notcheckedin">Not checked in</option>
          <option value="cancelled">Cancelled</option>
        </Select>
        <Button
          variant="secondary"
          onClick={() => {
            download(`${slug(e.title)}-attendees.csv`, toCsv(e, list), 'text/csv')
            toast(`Exported ${list.length} rows`)
          }}
        >
          <Download size={16} /> Export CSV
        </Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-xs uppercase tracking-wider text-stone-500">
            <tr>
              <th className="px-4 py-3">Attendee</th>
              <th className="hidden px-4 py-3 md:table-cell">College</th>
              <th className="px-4 py-3">Ticket</th>
              <th className="px-4 py-3">Status</th>
              <th className="hidden px-4 py-3 lg:table-cell">Registered</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {list.slice(0, 200).map((r) => (
              <tr key={r.id} className="hover:bg-stone-50/70">
                <td className="px-4 py-3">
                  <button onClick={() => setView(r)} className="text-left">
                    <div className="font-semibold text-stone-900 hover:text-stone-900">{r.name}</div>
                    <div className="text-xs text-stone-500">{r.email}</div>
                  </button>
                </td>
                <td className="hidden px-4 py-3 text-stone-600 md:table-cell">{r.college}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.ticketCode}</td>
                <td className="px-4 py-3">
                  {r.status === 'cancelled' ? (
                    <Badge color="red">Cancelled</Badge>
                  ) : r.checkedInAt ? (
                    <Badge color="green">✓ Checked in</Badge>
                  ) : r.status === 'waitlisted' ? (
                    <Badge color="amber">Waitlist #{wl.findIndex((x) => x.id === r.id) + 1}</Badge>
                  ) : (
                    <Badge color="slate">Confirmed</Badge>
                  )}
                </td>
                <td className="hidden px-4 py-3 text-stone-500 lg:table-cell">{timeAgo(r.createdAt)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    {r.status === 'confirmed' && !r.checkedInAt && (
                      <Button size="sm" variant="secondary" onClick={() => (checkIn(r.ticketCode, eventId), toast(`${r.name} checked in`))}>
                        <CheckCircle2 size={14} /> Check in
                      </Button>
                    )}
                    {r.checkedInAt && (
                      <Button size="sm" variant="ghost" onClick={() => undoCheckIn(r.id)} title="Undo check-in">
                        <Undo2 size={14} />
                      </Button>
                    )}
                    {r.status === 'waitlisted' && (
                      <Button size="sm" variant="secondary" onClick={() => (setStatus(r.id, 'confirmed'), toast(`${r.name} confirmed & notified`))}>
                        Approve
                      </Button>
                    )}
                    {r.status !== 'cancelled' && !r.checkedInAt && (
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Cancel registration"
                        onClick={() => {
                          if (confirm(`Cancel ${r.name}'s registration? The next waitlisted person will be promoted.`)) {
                            cancelRegistration(r.id, true)
                            toast('Registration cancelled', 'info')
                          }
                        }}
                      >
                        <XCircle size={14} className="text-[#a8321f]" />
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="py-12 text-center text-sm text-stone-500">No attendees match.</p>}
        {list.length > 200 && <p className="py-3 text-center text-xs text-stone-500">Showing 200 of {list.length} — refine search or export CSV for all.</p>}
      </div>

      <Modal open={!!view} onClose={() => setView(null)} title={view?.name}>
        {view && (
          <dl className="grid grid-cols-[120px_1fr] gap-y-2 text-sm">
            {(
              [
                ['Email', view.email],
                ['Phone', view.phone],
                ['College', view.college],
                ['Ticket', view.ticketCode],
                ['Status', view.status],
                ['Registered', fmtDateTime(view.createdAt)],
                ['Checked in', view.checkedInAt ? fmtDateTime(view.checkedInAt) : '—'],
                ...e.questions.map((q) => [q.label, view.answers[q.id] || '—']),
                ...(view.feedback ? [['Feedback', `${'★'.repeat(view.feedback.rating)} ${view.feedback.comment}`]] : []),
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k} className="contents">
                <dt className="text-stone-500">{k}</dt>
                <dd className="font-medium capitalize-first">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Modal>
    </Card>
  )
}

function Updates({ eventId, anns, reach }: { eventId: string; anns: Announcement[]; reach: number }) {
  const toast = useToast()
  const [msg, setMsg] = useState('')
  const [kind, setKind] = useState<Announcement['kind']>('info')
  const templates = ['Reminder: the event starts tomorrow — see you there!', 'Doors open 15 minutes early. Please keep your QR ticket ready.', 'Slides and resources are now available.']
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <Card className="p-5">
        <h2 className="font-semibold">Broadcast an update</h2>
        <p className="mb-4 text-sm text-stone-500">Shows on the event page and lands in the notification inbox of {reach} registered attendees.</p>
        <Textarea rows={4} value={msg} onChange={(x) => setMsg(x.target.value)} placeholder="e.g. Hall changed to Seminar Hall 3 — same time." />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {templates.map((t) => (
            <button key={t} onClick={() => setMsg(t)} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-600 hover:bg-stone-200">
              {t.slice(0, 32)}…
            </button>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <Select value={kind} onChange={(x) => setKind(x.target.value as Announcement['kind'])} className="w-40">
            <option value="info">Update</option>
            <option value="change">Schedule change</option>
            <option value="urgent">Important</option>
          </Select>
          <Button
            className="flex-1"
            disabled={!msg.trim()}
            onClick={() => {
              postAnnouncement(eventId, msg.trim(), kind)
              setMsg('')
              toast(`Sent to ${reach} attendees `)
            }}
          >
            <Send size={16} /> Send to all attendees
          </Button>
        </div>
      </Card>
      <div className="space-y-2">
        {anns.length === 0 && <Empty icon={<Megaphone />} title="No announcements yet" text="Keep attendees in the loop — updates appear instantly on their side." />}
        {anns.map((a) => (
          <Card key={a.id} className="flex items-start gap-3 p-4">
            <Badge color={a.kind === 'urgent' ? 'red' : a.kind === 'change' ? 'amber' : 'slate'}>{a.kind}</Badge>
            <div className="flex-1">
              <p className="text-sm">{a.message}</p>
              <p className="mt-1 text-xs text-stone-500">{timeAgo(a.createdAt)}</p>
            </div>
            <button onClick={() => deleteAnnouncement(a.id)} className="text-stone-300 hover:text-[#a8321f]" aria-label="Delete">
              <Trash2 size={16} />
            </button>
          </Card>
        ))}
      </div>
    </div>
  )
}

function Bars({ data, color = 'bg-stone-800' }: { data: [string, number][]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d[1]))
  return (
    <div className="space-y-2">
      {data.map(([k, v]) => (
        <div key={k} className="flex items-center gap-3 text-sm">
          <span className="w-36 truncate text-stone-600">{k}</span>
          <div className="h-6 flex-1 overflow-hidden rounded-md bg-stone-100">
            <div className={`h-full rounded-md ${color}`} style={{ width: `${(v / max) * 100}%` }} />
          </div>
          <span className="w-8 text-right font-semibold">{v}</span>
        </div>
      ))}
    </div>
  )
}

function Insights({ regs, eventId }: { regs: Registration[]; eventId: string }) {
  const db = useDB()
  const e = db.events.find((x) => x.id === eventId)!
  const active = regs.filter((r) => r.status !== 'cancelled')
  const count = (f: (r: Registration) => string) => {
    const m = new Map<string, number>()
    for (const r of active) m.set(f(r), (m.get(f(r)) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)
  }
  const colleges = useMemo(() => count((r) => r.college), [regs])
  const fb = regs.filter((r) => r.feedback)
  const avg = fb.length ? fb.reduce((a, r) => a + r.feedback!.rating, 0) / fb.length : 0
  const dist = [5, 4, 3, 2, 1].map((n) => [`${n} ★`, fb.filter((r) => r.feedback!.rating === n).length] as [string, number])

  // check-in timeline (by 15-minute buckets)
  const ciTimes = regs.filter((r) => r.checkedInAt).map((r) => new Date(r.checkedInAt!))
  const buckets = new Map<string, number>()
  for (const t of ciTimes.sort((a, b) => a.getTime() - b.getTime())) {
    const d = new Date(t)
    d.setMinutes(Math.floor(d.getMinutes() / 15) * 15, 0, 0)
    const k = d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
    buckets.set(k, (buckets.get(k) ?? 0) + 1)
  }

  if (active.length === 0) return <Empty icon={<BarChart3 />} title="No data yet" text="Insights appear once people start registering." />

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="p-5">
        <h3 className="mb-4 font-semibold">Top colleges / organisations</h3>
        <Bars data={colleges} />
      </Card>
      {e.questions
        .filter((q) => q.type === 'select')
        .map((q) => (
          <Card key={q.id} className="p-5">
            <h3 className="mb-4 font-semibold">{q.label}</h3>
            <Bars data={count((r) => r.answers[q.id] || '—')} color="bg-accent" />
          </Card>
        ))}
      {buckets.size > 0 && (
        <Card className="p-5">
          <h3 className="mb-4 font-semibold">Arrival timeline (check-ins / 15 min)</h3>
          <Bars data={[...buckets.entries()]} color="bg-[#2f6b3f]" />
        </Card>
      )}
      <Card className="p-5">
        <h3 className="mb-1 font-semibold">Attendee feedback</h3>
        {fb.length === 0 ? (
          <p className="text-sm text-stone-500">Feedback opens to checked-in attendees after the event ends.</p>
        ) : (
          <>
            <div className="mb-4 flex items-center gap-2">
              <span className="text-4xl font-semibold">{avg.toFixed(1)}</span>
              <div>
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star key={n} size={16} className={avg >= n - 0.25 ? 'fill-amber-400 text-amber-400' : 'text-stone-300'} />
                  ))}
                </div>
                <div className="text-xs text-stone-500">{fb.length} reviews</div>
              </div>
            </div>
            <Bars data={dist} color="bg-amber-400" />
            <div className="mt-4 space-y-2">
              {fb
                .filter((r) => r.feedback!.comment)
                .slice(0, 5)
                .map((r) => (
                  <p key={r.id} className="rounded-lg bg-stone-50 p-2 text-sm text-stone-600">
                    “{r.feedback!.comment}” <span className="text-xs text-stone-500">— {r.name}</span>
                  </p>
                ))}
            </div>
          </>
        )}
      </Card>
    </div>
  )
}

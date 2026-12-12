import { ArrowLeft, Award, Printer } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { QR } from '../components/EventCard'
import { Button, Empty } from '../components/ui'
import { useDB } from '../lib/store'
import { fmtDate } from '../lib/utils'

export default function Certificate() {
  const { code } = useParams()
  const db = useDB()
  const r = db.registrations.find((x) => x.ticketCode === code)
  const e = r && db.events.find((x) => x.id === r.eventId)
  if (!r || !e || !r.checkedInAt)
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <Empty icon={<Award />} title="Certificate not available" text="Certificates unlock after you're checked in at the event." />
      </div>
    )
  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="no-print mb-4 flex items-center justify-between">
        <Link to={`/ticket/${r.ticketCode}`} className="flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-slate-900">
          <ArrowLeft size={16} /> Back to ticket
        </Link>
        <Button onClick={() => window.print()}>
          <Printer size={16} /> Print / Save as PDF
        </Button>
      </div>
      <div className="relative aspect-[1.414] overflow-hidden rounded-xl bg-white p-3 shadow-2xl print:shadow-none">
        <div className="flex h-full flex-col items-center justify-center rounded-lg border-[6px] border-double border-indigo-200 p-8 text-center" style={{ backgroundImage: 'radial-gradient(circle at 0 0,#eef2ff 0,transparent 35%),radial-gradient(circle at 100% 100%,#fae8ff 0,transparent 35%)' }}>
          <Award size={52} className="text-indigo-600" />
          <div className="mt-3 text-xs font-bold uppercase tracking-[.4em] text-indigo-600">Certificate of Participation</div>
          <p className="mt-6 text-slate-500">This is proudly presented to</p>
          <h1 className="mt-2 font-serif text-4xl font-bold text-slate-900 sm:text-5xl">{r.name}</h1>
          <div className="mx-auto mt-3 h-px w-64 bg-slate-300" />
          <p className="mt-5 max-w-xl text-slate-600">
            for participating in <b className="text-slate-900">{e.title}</b>, organised by {e.organiser} on {fmtDate(e.startsAt)}.
          </p>
          <div className="mt-auto flex w-full items-end justify-between pt-6 text-left text-xs text-slate-500">
            <div>
              <div className="font-semibold text-slate-700">{e.organiser}</div>
              <div>Issued via Eventra</div>
            </div>
            <div className="flex items-center gap-2">
              <div className="text-right">
                <div>Verify ID</div>
                <div className="font-mono font-semibold text-slate-700">{r.ticketCode}</div>
              </div>
              <QR value={`${location.origin}/certificate/${r.ticketCode}`} size={64} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

import { Briefcase, Calendar, Code2, Dumbbell, GraduationCap, MapPin, Music, Presentation, Trophy, Users, Wifi } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { confirmedCount, useDB } from '../lib/store'
import type { Category, EventItem } from '../lib/types'
import { coverStyle, fmtDate, fmtTime, phaseOf } from '../lib/utils'
import { Badge, Progress } from './ui'

export const CAT_ICON: Record<Category, typeof Code2> = {
  Tech: Code2,
  Workshop: GraduationCap,
  Hackathon: Trophy,
  Cultural: Music,
  Sports: Dumbbell,
  Career: Briefcase,
  Seminar: Presentation,
}

export function PhaseBadge({ e }: { e: EventItem }) {
  if (e.status === 'draft') return <Badge color="slate">Draft</Badge>
  if (e.status === 'cancelled') return <Badge color="red">Cancelled</Badge>
  const p = phaseOf(e)
  if (p === 'live')
    return (
      <Badge color="red">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-500" /> Live now
      </Badge>
    )
  if (p === 'past') return <Badge color="slate">Ended</Badge>
  return null
}

export function EventCard({ e }: { e: EventItem }) {
  const db = useDB()
  const taken = confirmedCount(db, e.id)
  const left = Math.max(0, e.capacity - taken)
  const Icon = CAT_ICON[e.category]
  const p = phaseOf(e)
  return (
    <Link to={`/event/${e.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10">
      <div className="relative h-40 overflow-hidden" style={coverStyle(e.cover)}>
        <Icon className="absolute -bottom-6 -right-6 text-white/15 transition group-hover:scale-110" size={150} strokeWidth={1.5} />
        <div className="absolute left-3 top-3 flex gap-2">
          <Badge color="white">
            <Icon size={12} /> {e.category}
          </Badge>
          <PhaseBadge e={e} />
        </div>
        <div className="absolute bottom-3 left-3 rounded-xl bg-white/95 px-3 py-1.5 text-center shadow">
          <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">{new Date(e.startsAt).toLocaleString('en', { month: 'short' })}</div>
          <div className="text-lg font-extrabold leading-none text-slate-900">{new Date(e.startsAt).getDate()}</div>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="line-clamp-2 font-bold leading-snug text-slate-900 group-hover:text-indigo-700">{e.title}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-slate-500">{e.tagline}</p>
        <div className="mt-3 space-y-1.5 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar size={14} className="text-slate-400" /> {fmtDate(e.startsAt)} · {fmtTime(e.startsAt)}
          </div>
          <div className="flex items-center gap-2">
            {e.mode === 'Online' ? <Wifi size={14} className="text-slate-400" /> : <MapPin size={14} className="text-slate-400" />}
            <span className="truncate">{e.venue}</span>
          </div>
        </div>
        <div className="mt-auto pt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
            <span className="flex items-center gap-1 text-slate-500">
              <Users size={12} /> {taken} going
            </span>
            {p !== 'past' && <span className={left === 0 ? 'text-rose-600' : left <= e.capacity * 0.2 ? 'text-amber-600' : 'text-emerald-600'}>{left === 0 ? (e.waitlist ? 'Full · waitlist open' : 'Sold out') : `${left} seats left`}</span>}
          </div>
          <Progress value={taken} max={e.capacity} />
        </div>
      </div>
    </Link>
  )
}

export function QR({ value, size = 200 }: { value: string; size?: number }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let alive = true
    QRCode.toDataURL(value, { width: size * 2, margin: 1, color: { dark: '#0f172a', light: '#ffffff' } }).then((u) => {
      if (alive) setSrc(u)
    })
    return () => {
      alive = false
    }
  }, [value, size])
  return src ? <img src={src} width={size} height={size} alt={`QR code for ${value}`} className="rounded-lg" /> : <div style={{ width: size, height: size }} className="animate-pulse rounded-lg bg-slate-100" />
}

import { Briefcase, Code2, Dumbbell, GraduationCap, Music, Presentation, Trophy } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import QRCode from 'qrcode'
import { confirmedCount, useDB } from '../lib/store'
import type { Category, EventItem } from '../lib/types'
import { cn, coverStyle, fmtTime, phaseOf } from '../lib/utils'
import { Badge } from './ui'

/* Category icons are only used as small labels next to text, never as decoration. */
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
      <Badge color="accent" dot>
        Live now
      </Badge>
    )
  if (p === 'past') return <Badge color="slate">Ended</Badge>
  return null
}

const mon = (iso: string) => new Date(iso).toLocaleString('en', { month: 'short' }).toUpperCase()
const day = (iso: string) => new Date(iso).getDate()
const wk = (iso: string) => new Date(iso).toLocaleString('en', { weekday: 'short' })

/**
 * Typographic event poster. Title set in a display serif, like a printed gig
 * poster or a Luma/Partiful invite. Every organiser gets a good-looking cover
 * by just picking a colour — no stock photos, no AI images.
 */
export function Poster({ e, size = 'card', className }: { e: EventItem; size?: 'card' | 'hero' | 'thumb'; className?: string }) {
  const style = coverStyle(e.cover)
  if (size === 'thumb')
    return (
      <div className={cn('grid h-12 w-12 shrink-0 place-items-center rounded-lg font-display text-2xl leading-none', className)} style={style}>
        {e.title.trim()[0]}
      </div>
    )
  return (
    <div className={cn('relative flex flex-col justify-between overflow-hidden', size === 'card' ? 'aspect-[4/3] p-4' : 'min-h-72 p-6 sm:p-8', className)} style={style}>
      {!e.cover.startsWith('http') && <div className="dots pointer-events-none absolute -right-4 -top-4 h-2/3 w-1/2 opacity-[.13]" />}
      <div className="relative flex items-start justify-between text-[11px] font-medium uppercase tracking-[.14em] opacity-80">
        <span>{e.category}</span>
        <span className="text-right leading-tight">
          {mon(e.startsAt)}
          <br />
          <span className={cn('font-display normal-case tracking-normal', size === 'card' ? 'text-2xl' : 'text-4xl')}>{day(e.startsAt)}</span>
        </span>
      </div>
      <h3 className={cn('relative font-display leading-[1.02] tracking-[-.01em]', size === 'card' ? 'line-clamp-3 text-[28px]' : 'max-w-3xl text-5xl sm:text-6xl')}>{e.title}</h3>
    </div>
  )
}

export function EventCard({ e }: { e: EventItem }) {
  const db = useDB()
  const taken = confirmedCount(db, e.id)
  const left = Math.max(0, e.capacity - taken)
  const p = phaseOf(e)
  const low = left > 0 && left <= e.capacity * 0.2
  return (
    <Link to={`/event/${e.id}`} className="group block">
      <div className="overflow-hidden rounded-xl ring-1 ring-stone-900/5 transition duration-300 group-hover:ring-stone-900/15">
        <Poster e={e} className="transition duration-500 group-hover:scale-[1.015]" />
      </div>
      <div className="mt-3 px-0.5">
        <div className="flex items-center gap-2 text-[13px] text-stone-500">
          <span>
            {wk(e.startsAt)}, {fmtTime(e.startsAt)}
          </span>
          <PhaseBadge e={e} />
        </div>
        <div className="mt-0.5 truncate font-medium text-stone-900 group-hover:underline group-hover:decoration-stone-300 group-hover:underline-offset-4">{e.title}</div>
        <div className="truncate text-[13px] text-stone-500">{e.mode === 'Online' ? 'Online' : e.venue}</div>
        {p !== 'past' && e.status !== 'cancelled' && (
          <div className="mt-2 text-[13px]">
            <span className="text-stone-500">{taken} going</span>
            <span className="text-stone-300"> · </span>
            <span className={cn(left === 0 || low ? 'font-medium text-accent' : 'text-stone-500')}>{left === 0 ? (e.waitlist ? 'Full — join waitlist' : 'Sold out') : low ? `Only ${left} seats left` : `${left} seats left`}</span>
          </div>
        )}
      </div>
    </Link>
  )
}

export function QR({ value, size = 200 }: { value: string; size?: number }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    let alive = true
    QRCode.toDataURL(value, { width: size * 2, margin: 1, color: { dark: '#1c1917', light: '#ffffff' } }).then((u) => {
      if (alive) setSrc(u)
    })
    return () => {
      alive = false
    }
  }, [value, size])
  return src ? <img src={src} width={size} height={size} alt={`QR code for ticket ${value}`} /> : <div style={{ width: size, height: size }} className="animate-pulse rounded bg-stone-100" />
}

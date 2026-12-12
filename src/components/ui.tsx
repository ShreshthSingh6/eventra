import { X } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { cn } from '../lib/utils'

/* ------------------------------------------------------------------ *
 * Buttons: one ink-black primary per screen (the "do this" action),   *
 * outlined secondary, quiet ghost. Colour only for danger/success.    *
 * ------------------------------------------------------------------ */
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'accent'
const BTN: Record<BtnVariant, string> = {
  primary: 'bg-ink text-white hover:bg-stone-800',
  accent: 'bg-accent text-white hover:bg-[#9a3412]',
  secondary: 'bg-white text-stone-800 border border-stone-300 hover:bg-stone-50',
  ghost: 'text-stone-600 hover:bg-stone-100 hover:text-stone-900',
  danger: 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
  success: 'bg-[#2f6b3f] text-white hover:bg-[#275a35]',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...p
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      {...p}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:pointer-events-none disabled:opacity-40',
        size === 'sm' && 'h-8 px-3 text-[13px]',
        size === 'md' && 'h-9 px-3.5 text-sm',
        size === 'lg' && 'h-11 px-5 text-[15px]',
        BTN[variant],
        className,
      )}
    />
  )
}

/* Status badges follow the traffic-light convention, always with a text label
 * (never colour alone — colour-blind safe). */
const BADGE: Record<string, string> = {
  slate: 'bg-stone-100 text-stone-600',
  ink: 'bg-ink text-white',
  green: 'bg-[#e8f1ea] text-[#2f6b3f]',
  amber: 'bg-[#fbf1dc] text-[#8a5a00]',
  red: 'bg-[#fbe9e7] text-[#a8321f]',
  accent: 'bg-accent-soft text-accent',
  white: 'bg-white/90 text-stone-800',
  outline: 'border border-current/25 bg-transparent',
}
export function Badge({ color = 'slate', children, className, dot }: { color?: keyof typeof BADGE | string; children: ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn('inline-flex h-5 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium', BADGE[color], className)}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-xl border border-stone-200 bg-white', className)}>{children}</div>
}

export function Field({ label, hint, error, children, required }: { label: string; hint?: string; error?: string; children: ReactNode; required?: boolean }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium text-stone-700">
        {label} {required && <span className="text-stone-500">*</span>}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
      {error && <span className="mt-1 block text-xs font-medium text-[#a8321f]">{error}</span>}
    </label>
  )
}

export const inputCls =
  'h-10 rounded-lg border border-stone-300 bg-white px-3 text-sm outline-none transition placeholder:text-stone-400 hover:border-stone-400 focus:border-ink focus:ring-2 focus:ring-ink/10'

const width = (c?: string) => (c && /(^|\s)(w-|min-w-|flex-1)/.test(c) ? '' : 'w-full')
export function Input(p: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...p} className={cn(inputCls, width(p.className), p.className)} />
}
export function Textarea(p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...p} className={cn(inputCls, 'h-auto min-h-24 w-full py-2.5', p.className)} />
}
export function Select(p: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...p} className={cn(inputCls, 'pr-8', width(p.className), p.className)} />
}

/* Bottom sheet on phones (thumb reach, like iOS sheets), centred dialog on desktop. */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', k)
      document.body.style.overflow = ''
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/40 sm:items-center sm:p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onMouseDown={(e) => e.stopPropagation()}
        className={cn('animate-pop max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl shadow-stone-900/20 sm:rounded-2xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-md')}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          {title && <h2 className="text-lg font-semibold tracking-tight text-stone-900">{title}</h2>}
          <button onClick={onClose} className="-m-1 ml-auto rounded-md p-1 text-stone-500 hover:bg-stone-100 hover:text-stone-700" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-stone-300 px-6 py-14 text-center">
      <div className="mb-3 text-stone-500">{icon}</div>
      <h3 className="font-medium text-stone-900">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-stone-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/* KPI tile: label → number → context. No coloured icon bubbles; the number is the hero. */
export function Stat({ label, value, sub, icon }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; tone?: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-1.5 text-[13px] text-stone-500">
        {icon && <span className="text-stone-500">{icon}</span>}
        {label}
      </div>
      <div className="mt-2 text-[28px] font-semibold leading-none tracking-tight text-stone-900 tabular-nums">{value}</div>
      {sub && <div className="mt-2 text-xs text-stone-500">{sub}</div>}
    </Card>
  )
}

/* Capacity bar: neutral until it matters — turns accent when < 20% seats remain. */
export function Progress({ value, max, className }: { value: number; max: number; className?: string }) {
  const pct = Math.min(100, max ? (value / max) * 100 : 0)
  return (
    <div className={cn('h-1 w-full overflow-hidden rounded-full bg-stone-200', className)}>
      <div className={cn('h-full rounded-full transition-all', pct >= 80 ? 'bg-accent' : 'bg-stone-800')} style={{ width: `${pct}%` }} />
    </div>
  )
}

/* ------------------------------ toasts ------------------------------ */

type Toast = { id: number; text: string; tone: 'success' | 'error' | 'info' }
const ToastCtx = createContext<(text: string, tone?: Toast['tone']) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const push = useCallback((text: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random()
    setItems((s) => [...s, { id, text, tone }])
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="no-print fixed bottom-5 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="animate-slidein flex items-center gap-2 rounded-lg bg-ink px-4 py-2.5 text-sm text-white shadow-lg shadow-stone-900/20">
            <span className={cn('h-1.5 w-1.5 rounded-full', t.tone === 'success' && 'bg-[#7bc48f]', t.tone === 'error' && 'bg-[#f08a76]', t.tone === 'info' && 'bg-stone-400')} />
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

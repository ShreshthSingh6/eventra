import { Bell, LogOut, Menu, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { markNoticesRead, signInParticipant, signOutOrganiser, signOutParticipant, useDB, useOrganiser, useParticipant } from '../lib/store'
import { cn, timeAgo } from '../lib/utils'
import { Button, Field, Input, Modal } from './ui'

/* Wordmark: serif italic "e" in an ink tile — reads as an invitation/editorial brand
 * rather than another gradient tech logo. */
export function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Eventra home">
      <span className="grid h-7 w-7 place-items-center rounded-md bg-ink font-display text-[20px] italic leading-none text-white">e</span>
      <span className="text-[17px] font-semibold tracking-tight text-stone-900">Eventra</span>
    </Link>
  )
}

const navCls = ({ isActive }: { isActive: boolean }) =>
  cn('rounded-md px-2.5 py-1.5 text-sm transition-colors', isActive ? 'font-medium text-stone-900' : 'text-stone-500 hover:text-stone-900')

export default function Layout() {
  const user = useParticipant()
  const org = useOrganiser()
  const db = useDB()
  const loc = useLocation()
  const [bell, setBell] = useState(false)
  const [menu, setMenu] = useState(false)
  const [signIn, setSignIn] = useState(false)
  const isOrg = loc.pathname.startsWith('/organiser')

  const notices = user ? db.notices.filter((n) => n.email === user.email) : []
  const unread = notices.filter((n) => !n.read).length

  const links: ReactNode = isOrg ? (
    <>
      <NavLink to="/organiser" end className={navCls} onClick={() => setMenu(false)}>
        Events
      </NavLink>
      <NavLink to="/organiser/checkin" className={navCls} onClick={() => setMenu(false)}>
        Check-in
      </NavLink>
      <NavLink to="/" end className={navCls} onClick={() => setMenu(false)}>
        Public site ↗
      </NavLink>
    </>
  ) : (
    <>
      <NavLink to="/" end className={navCls} onClick={() => setMenu(false)}>
        Discover
      </NavLink>
      <NavLink to="/tickets" className={navCls} onClick={() => setMenu(false)}>
        My tickets
      </NavLink>
      <NavLink to="/organiser" className={navCls} onClick={() => setMenu(false)}>
        Host an event
      </NavLink>
    </>
  )

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print sticky top-0 z-40 border-b border-stone-200 bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <Logo />
          {isOrg && <span className="rounded border border-stone-300 px-1.5 text-[11px] font-medium uppercase tracking-wider text-stone-500">Organiser</span>}
          <nav className="ml-4 hidden items-center gap-1 md:flex">{links}</nav>
          <div className="ml-auto flex items-center gap-1.5">
            {!isOrg && user && (
              <div className="relative">
                <button
                  onClick={() => {
                    setBell((b) => !b)
                    if (!bell) setTimeout(() => markNoticesRead(user.email), 1500)
                  }}
                  className="relative grid h-9 w-9 place-items-center rounded-lg text-stone-600 hover:bg-stone-100"
                  aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
                >
                  <Bell size={18} strokeWidth={1.75} />
                  {unread > 0 && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent ring-2 ring-paper" />}
                </button>
                {bell && (
                  <div className="animate-pop absolute right-0 top-11 w-80 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl shadow-stone-900/10">
                    <div className="flex items-center justify-between border-b border-stone-100 px-4 py-2.5">
                      <span className="text-sm font-medium">Updates</span>
                      {unread > 0 && <span className="text-xs text-stone-500">{unread} new</span>}
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notices.length === 0 && <p className="px-4 py-8 text-center text-sm text-stone-500">Nothing yet. Updates about events you register for land here.</p>}
                      {notices.slice(0, 30).map((n) => (
                        <Link to={`/event/${n.eventId}`} key={n.id} onClick={() => setBell(false)} className="flex gap-3 border-b border-stone-100 px-4 py-3 text-sm last:border-0 hover:bg-stone-50">
                          <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', n.read ? 'bg-transparent' : 'bg-accent')} />
                          <span>
                            <span className="text-stone-700">{n.message}</span>
                            <span className="mt-0.5 block text-xs text-stone-500">{timeAgo(n.createdAt)}</span>
                          </span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            {!isOrg &&
              (user ? (
                <div className="hidden items-center gap-1 sm:flex">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-stone-200 text-[13px] font-medium text-stone-700" title={user.email}>
                    {user.name
                      .split(' ')
                      .map((w) => w[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </span>
                  <button onClick={signOutParticipant} className="grid h-9 w-9 place-items-center rounded-lg text-stone-500 hover:bg-stone-100 hover:text-stone-700" title="Sign out" aria-label="Sign out">
                    <LogOut size={16} strokeWidth={1.75} />
                  </button>
                </div>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => setSignIn(true)} className="hidden sm:inline-flex">
                  Sign in
                </Button>
              ))}
            {isOrg && org && (
              <Button size="sm" variant="ghost" onClick={signOutOrganiser}>
                Sign out
              </Button>
            )}
            <button className="grid h-9 w-9 place-items-center rounded-lg text-stone-600 hover:bg-stone-100 md:hidden" onClick={() => setMenu((m) => !m)} aria-label="Menu">
              {menu ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="flex flex-col gap-1 border-t border-stone-200 px-4 py-3 md:hidden">
            {links}
            {!isOrg && !user && (
              <Button size="sm" variant="secondary" onClick={() => (setSignIn(true), setMenu(false))}>
                Sign in
              </Button>
            )}
            {!isOrg && user && (
              <Button size="sm" variant="ghost" onClick={signOutParticipant}>
                Sign out ({user.email})
              </Button>
            )}
          </nav>
        )}
      </header>
      <main className="flex-1" onClick={() => bell && setBell(false)}>
        <Outlet />
      </main>
      <footer className="no-print border-t border-stone-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-6 py-6 text-[13px] text-stone-500 sm:flex-row">
          <span>Eventra — discover, register, run, check in.</span>
          <span>Made for the Build Sprint, 2026</span>
        </div>
      </footer>
      <SignInModal open={signIn} onClose={() => setSignIn(false)} />
    </div>
  )
}

export function SignInModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone?: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const valid = name.trim().length > 1 && /^\S+@\S+\.\S+$/.test(email)
  return (
    <Modal open={open} onClose={onClose} title="Sign in">
      <p className="-mt-3 mb-5 text-sm text-stone-500">Use the email you register with. Your tickets and updates follow it.</p>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          signInParticipant({ name, email })
          onClose()
          onDone?.()
        }}
      >
        <Field label="Full name">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Aarav Sharma" autoFocus />
        </Field>
        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" />
        </Field>
        <Button className="w-full" size="lg" disabled={!valid}>
          Continue
        </Button>
      </form>
    </Modal>
  )
}

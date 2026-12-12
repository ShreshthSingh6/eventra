import { Bell, CalendarHeart, LayoutDashboard, LogOut, Menu, ScanLine, Ticket, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { markNoticesRead, signInParticipant, signOutOrganiser, signOutParticipant, useDB, useOrganiser, useParticipant } from '../lib/store'
import { cn, timeAgo } from '../lib/utils'
import { Button, Field, Input, Modal } from './ui'

export function Logo({ light }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white shadow-md shadow-indigo-500/30">
        <CalendarHeart size={20} />
      </span>
      <span className={cn('text-xl font-extrabold tracking-tight', light ? 'text-white' : 'text-slate-900')}>Eventra</span>
    </Link>
  )
}

const navCls = ({ isActive }: { isActive: boolean }) =>
  cn('flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition', isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900')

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
        <LayoutDashboard size={16} /> Dashboard
      </NavLink>
      <NavLink to="/organiser/checkin" className={navCls} onClick={() => setMenu(false)}>
        <ScanLine size={16} /> Check-in
      </NavLink>
      <NavLink to="/" end className={navCls} onClick={() => setMenu(false)}>
        View public site
      </NavLink>
    </>
  ) : (
    <>
      <NavLink to="/" end className={navCls} onClick={() => setMenu(false)}>
        Explore
      </NavLink>
      <NavLink to="/tickets" className={navCls} onClick={() => setMenu(false)}>
        <Ticket size={16} /> My Tickets
      </NavLink>
      <NavLink to="/organiser" className={navCls} onClick={() => setMenu(false)}>
        <LayoutDashboard size={16} /> For Organisers
      </NavLink>
    </>
  )

  return (
    <div className="flex min-h-screen flex-col">
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6">
          <Logo />
          {isOrg && <span className="hidden rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white sm:inline">Organiser</span>}
          <nav className="ml-6 hidden items-center gap-1 md:flex">{links}</nav>
          <div className="ml-auto flex items-center gap-2">
            {!isOrg && user && (
              <div className="relative">
                <button
                  onClick={() => {
                    setBell((b) => !b)
                    if (!bell) setTimeout(() => markNoticesRead(user.email), 1500)
                  }}
                  className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100"
                  aria-label="Notifications"
                >
                  <Bell size={20} />
                  {unread > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unread}</span>}
                </button>
                {bell && (
                  <div className="animate-pop absolute right-0 top-12 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                    <div className="border-b border-slate-100 px-4 py-3 text-sm font-bold">Updates</div>
                    <div className="max-h-96 overflow-y-auto">
                      {notices.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-500">No updates yet. Register for an event to get live updates here.</p>}
                      {notices.slice(0, 30).map((n) => (
                        <Link
                          to={`/event/${n.eventId}`}
                          key={n.id}
                          onClick={() => setBell(false)}
                          className={cn('block border-b border-slate-50 px-4 py-3 text-sm hover:bg-slate-50', !n.read && 'bg-indigo-50/60')}
                        >
                          <p className="text-slate-700">{n.message}</p>
                          <p className="mt-1 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            {!isOrg &&
              (user ? (
                <div className="hidden items-center gap-2 sm:flex">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-sm font-bold text-white" title={user.email}>
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <button onClick={signOutParticipant} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" title="Sign out">
                    <LogOut size={18} />
                  </button>
                </div>
              ) : (
                <Button size="sm" variant="secondary" onClick={() => setSignIn(true)} className="hidden sm:inline-flex">
                  Sign in
                </Button>
              ))}
            {isOrg && org && (
              <Button size="sm" variant="ghost" onClick={signOutOrganiser}>
                <LogOut size={16} /> Sign out
              </Button>
            )}
            <button className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden" onClick={() => setMenu((m) => !m)} aria-label="Menu">
              {menu ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="flex flex-col gap-1 border-t border-slate-100 px-4 py-3 md:hidden">
            {links}
            {!isOrg && !user && (
              <Button size="sm" variant="secondary" onClick={() => (setSignIn(true), setMenu(false))}>
                Sign in
              </Button>
            )}
            {!isOrg && user && (
              <Button size="sm" variant="ghost" onClick={signOutParticipant}>
                <LogOut size={16} /> Sign out ({user.email})
              </Button>
            )}
          </nav>
        )}
      </header>
      <main className="flex-1" onClick={() => bell && setBell(false)}>
        <Outlet />
      </main>
      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-6 text-sm text-slate-500 sm:flex-row">
          <span>© 2026 Eventra · Discover. Register. Run. Check in.</span>
          <span>Built for the Build Sprint</span>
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
    <Modal open={open} onClose={onClose} title="Sign in to Eventra">
      <p className="-mt-2 mb-5 text-sm text-slate-500">Use the same email you register with — your tickets and updates follow it.</p>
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

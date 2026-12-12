import { BarChart3, Megaphone, ScanLine, Users } from 'lucide-react'
import { useState } from 'react'
import { Logo } from '../../components/Layout'
import { Button, Field, Input } from '../../components/ui'
import { ORGANISER_DEMO, signInOrganiser } from '../../lib/store'

export default function OrgLogin() {
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  return (
    <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-2">
      <div className="hidden lg:block">
        <h1 className="font-display text-6xl leading-[1] tracking-tight">
          Run the whole event <em className="text-accent">from one screen.</em>
        </h1>
        <p className="mt-4 text-lg text-stone-600">Publish in minutes, manage every registration, broadcast updates and check people in at the door with your phone camera.</p>
        <div className="mt-8 grid grid-cols-2 gap-4">
          {[
            [Users, 'Registrations & waitlist', 'Auto-promotion when seats free up'],
            [ScanLine, 'QR check-in', 'Scan tickets with any phone'],
            [Megaphone, 'Broadcast updates', 'Reach every attendee instantly'],
            [BarChart3, 'Live analytics', 'Fill-rate, attendance, feedback'],
          ].map(([I, t, s]) => {
            const Ico = I as typeof Users
            return (
              <div key={t as string} className="rounded-xl border border-stone-200 bg-white p-4">
                <Ico className="text-stone-500" size={18} strokeWidth={1.75} />
                <div className="mt-3 text-sm font-medium">{t as string}</div>
                <div className="text-sm text-stone-500">{s as string}</div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="mx-auto w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8">
        <Logo />
        <h2 className="mt-8 text-xl font-semibold tracking-tight">Organiser sign in</h2>
        <p className="mt-1 text-sm text-stone-500">Access your events dashboard.</p>
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (!signInOrganiser(email, pw)) setErr('Invalid email or password')
          }}
        >
          <Field label="Email">
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="organiser@eventra.app" />
          </Field>
          <Field label="Password" error={err}>
            <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="••••••••" />
          </Field>
          <Button className="w-full" size="lg">
            Sign in
          </Button>
        </form>
        <button
          onClick={() => {
            setEmail(ORGANISER_DEMO.email)
            setPw(ORGANISER_DEMO.password)
          }}
          className="mt-4 w-full rounded-lg border border-dashed border-stone-300 p-3 text-left text-[13px] text-stone-600 hover:border-stone-400 hover:bg-stone-50"
        >
          <span className="font-medium text-stone-900">Use demo account</span> — fills the form
          <br />
          <span className="font-mono text-xs">{ORGANISER_DEMO.email} / {ORGANISER_DEMO.password}</span>
        </button>
      </div>
    </div>
  )
}

import { BarChart3, Lock, Megaphone, ScanLine, Users } from 'lucide-react'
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
        <h1 className="text-4xl font-extrabold tracking-tight">
          Run your event like a <span className="bg-gradient-to-r from-indigo-600 to-fuchsia-600 bg-clip-text text-transparent">pro team.</span>
        </h1>
        <p className="mt-4 text-lg text-slate-600">Publish in minutes, manage every registration, broadcast updates and check people in at the door with your phone camera.</p>
        <div className="mt-8 grid grid-cols-2 gap-4">
          {[
            [Users, 'Registrations & waitlist', 'Auto-promotion when seats free up'],
            [ScanLine, 'QR check-in', 'Scan tickets with any phone'],
            [Megaphone, 'Broadcast updates', 'Reach every attendee instantly'],
            [BarChart3, 'Live analytics', 'Fill-rate, attendance, feedback'],
          ].map(([I, t, s]) => {
            const Ico = I as typeof Users
            return (
              <div key={t as string} className="rounded-2xl border border-slate-200 bg-white p-4">
                <Ico className="text-indigo-600" size={22} />
                <div className="mt-2 font-semibold">{t as string}</div>
                <div className="text-sm text-slate-500">{s as string}</div>
              </div>
            )
          })}
        </div>
      </div>
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        <Logo />
        <h2 className="mt-6 text-2xl font-bold">Organiser sign in</h2>
        <p className="mt-1 text-sm text-slate-500">Access your events dashboard.</p>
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
            <Lock size={16} /> Sign in
          </Button>
        </form>
        <button
          onClick={() => {
            setEmail(ORGANISER_DEMO.email)
            setPw(ORGANISER_DEMO.password)
          }}
          className="mt-4 w-full rounded-xl border border-dashed border-indigo-300 bg-indigo-50 p-3 text-left text-sm text-indigo-800 hover:bg-indigo-100"
        >
          <b>Demo account</b> — click to fill
          <br />
          <span className="font-mono text-xs">{ORGANISER_DEMO.email} / {ORGANISER_DEMO.password}</span>
        </button>
      </div>
    </div>
  )
}

import { Html5Qrcode } from 'html5-qrcode'
import { AlertTriangle, Camera, CameraOff, CheckCircle2, Keyboard, ScanLine, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, Card, Input, Progress, Select } from '../../components/ui'
import { checkIn, type CheckInResult, useDB } from '../../lib/store'
import { phaseOf, timeAgo } from '../../lib/utils'

export default function CheckIn() {
  const db = useDB()
  const [params, setParams] = useSearchParams()
  const candidates = db.events.filter((e) => e.status === 'published').sort((a, b) => a.startsAt.localeCompare(b.startsAt))
  const def = params.get('event') ?? candidates.find((e) => phaseOf(e) !== 'past')?.id ?? candidates[0]?.id ?? ''
  const eventId = def
  const e = db.events.find((x) => x.id === eventId)
  const [code, setCode] = useState('')
  const [result, setResult] = useState<CheckInResult | null>(null)
  const [cam, setCam] = useState(false)
  const [camErr, setCamErr] = useState('')
  const scanner = useRef<Html5Qrcode | null>(null)
  const last = useRef({ code: '', at: 0 })

  const confirmed = db.registrations.filter((r) => r.eventId === eventId && r.status === 'confirmed')
  const arrived = confirmed.filter((r) => r.checkedInAt).sort((a, b) => b.checkedInAt!.localeCompare(a.checkedInAt!))

  const run = (c: string) => {
    const res = checkIn(c, eventId)
    setResult(res)
    if (navigator.vibrate) navigator.vibrate(res.kind === 'ok' ? 80 : [60, 60, 60])
  }

  useEffect(() => {
    if (!cam) return
    const s = new Html5Qrcode('qr-reader')
    scanner.current = s
    setCamErr('')
    s.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 240, height: 240 } },
      (text) => {
        const now = Date.now()
        if (text === last.current.code && now - last.current.at < 3000) return
        last.current = { code: text, at: now }
        run(text)
      },
      () => {},
    ).catch((err: unknown) => {
      setCamErr(String(err).includes('Permission') ? 'Camera permission denied. Use manual entry below.' : 'Could not start the camera on this device. Use manual entry below.')
      setCam(false)
    })
    return () => {
      if (s.isScanning) s.stop().then(() => s.clear()).catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cam, eventId])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
            <ScanLine className="text-indigo-600" /> Door check-in
          </h1>
          <p className="text-slate-500">Scan attendee QR tickets or type the ticket code.</p>
        </div>
        <Select value={eventId} onChange={(x) => (setParams({ event: x.target.value }), setResult(null))} className="w-auto min-w-72">
          {candidates.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <div className="relative grid min-h-72 place-items-center bg-slate-950">
              <div id="qr-reader" className={cam ? 'w-full' : 'hidden'} />
              {!cam && (
                <div className="p-8 text-center text-slate-400">
                  <Camera size={44} className="mx-auto mb-3 text-slate-500" />
                  <p className="mb-4 text-sm">Use this device's camera to scan tickets.</p>
                  <Button onClick={() => setCam(true)}>
                    <Camera size={16} /> Start camera
                  </Button>
                  {camErr && <p className="mt-3 text-sm text-amber-400">{camErr}</p>}
                </div>
              )}
            </div>
            {cam && (
              <div className="flex justify-center border-t border-slate-100 p-3">
                <Button variant="secondary" size="sm" onClick={() => setCam(false)}>
                  <CameraOff size={14} /> Stop camera
                </Button>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <form
              className="flex gap-2"
              onSubmit={(x) => {
                x.preventDefault()
                if (code.trim()) run(code)
                setCode('')
              }}
            >
              <div className="relative flex-1">
                <Keyboard size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input value={code} onChange={(x) => setCode(x.target.value.toUpperCase())} placeholder="EVT-XXXXXX" className="pl-9 font-mono tracking-wider" />
              </div>
              <Button>Check in</Button>
            </form>
          </Card>

          {result && (
            <div
              className={`animate-pop flex items-center gap-4 rounded-2xl p-5 text-white shadow-lg ${result.kind === 'ok' ? 'bg-emerald-600' : result.kind === 'already' ? 'bg-amber-500' : 'bg-rose-600'}`}
            >
              {result.kind === 'ok' ? <CheckCircle2 size={44} /> : result.kind === 'already' ? <AlertTriangle size={44} /> : <XCircle size={44} />}
              <div>
                <div className="text-xl font-extrabold">{result.kind === 'ok' ? `Welcome, ${result.reg.name}!` : result.kind === 'already' ? 'Already checked in' : 'Entry denied'}</div>
                <div className="text-sm text-white/90">
                  {result.kind === 'ok' && `${result.reg.ticketCode} · ${result.reg.college}`}
                  {result.kind === 'already' && `${result.reg.name} checked in ${timeAgo(result.reg.checkedInAt!)}`}
                  {result.kind === 'invalid' && result.message}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {e && (
            <Card className="p-5">
              <div className="text-sm font-medium text-slate-500">Arrived</div>
              <div className="mt-1 text-4xl font-extrabold">
                {arrived.length}
                <span className="text-lg font-semibold text-slate-400"> / {confirmed.length}</span>
              </div>
              <Progress value={arrived.length} max={confirmed.length} className="mt-3 h-3" />
              <div className="mt-2 text-xs text-slate-500">{confirmed.length - arrived.length} still expected</div>
            </Card>
          )}
          <Card>
            <div className="border-b border-slate-100 px-4 py-3 text-sm font-bold">Recent check-ins</div>
            <div className="max-h-96 overflow-y-auto">
              {arrived.length === 0 && <p className="p-6 text-center text-sm text-slate-500">No one checked in yet.</p>}
              {arrived.slice(0, 25).map((r) => (
                <div key={r.id} className="flex items-center justify-between border-b border-slate-50 px-4 py-2.5 text-sm">
                  <div>
                    <div className="font-semibold">{r.name}</div>
                    <div className="font-mono text-xs text-slate-400">{r.ticketCode}</div>
                  </div>
                  <span className="text-xs text-slate-500">{timeAgo(r.checkedInAt!)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

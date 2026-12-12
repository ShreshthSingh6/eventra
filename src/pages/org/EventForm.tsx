import { ArrowLeft, Check, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { EventCard } from '../../components/EventCard'
import { Button, Card, Field, Input, Modal, Select, Textarea, useToast } from '../../components/ui'
import { deleteEvent, saveEvent, useDB } from '../../lib/store'
import { CATEGORIES, type EventItem, type Question } from '../../lib/types'
import { THEMES, cn, fromLocalInput, slug, toLocalInput, uid } from '../../lib/utils'

const blank = (): EventItem => {
  const start = new Date(Date.now() + 7 * 86400000)
  start.setHours(10, 0, 0, 0)
  const end = new Date(start.getTime() + 3 * 3600000)
  const dl = new Date(start.getTime() - 86400000)
  return {
    id: '',
    title: '',
    tagline: '',
    description: '',
    category: 'Tech',
    mode: 'Offline',
    venue: '',
    startsAt: start.toISOString(),
    endsAt: end.toISOString(),
    regDeadline: dl.toISOString(),
    capacity: 100,
    cover: 'ink',
    organiser: '',
    contactEmail: '',
    tags: [],
    agenda: [],
    questions: [],
    status: 'draft',
    waitlist: true,
    createdAt: new Date().toISOString(),
  }
}

export default function EventForm() {
  const { id } = useParams()
  const db = useDB()
  const nav = useNavigate()
  const toast = useToast()
  const existing = id ? db.events.find((e) => e.id === id) : undefined
  const [e, setE] = useState<EventItem>(() => (existing ? structuredClone(existing) : blank()))
  const [tags, setTags] = useState(e.tags.join(', '))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [del, setDel] = useState(false)
  const set = <K extends keyof EventItem>(k: K, v: EventItem[K]) => setE((s) => ({ ...s, [k]: v }))

  const save = (status: EventItem['status']) => {
    const err: Record<string, string> = {}
    if (e.title.trim().length < 4) err.title = 'Give your event a title (min 4 chars)'
    if (!e.tagline.trim()) err.tagline = 'Add a one-line summary'
    if (!e.venue.trim()) err.venue = 'Where is it happening?'
    if (!e.organiser.trim()) err.organiser = 'Required'
    if (!/^\S+@\S+\.\S+$/.test(e.contactEmail)) err.contactEmail = 'Valid email required'
    if (new Date(e.endsAt) <= new Date(e.startsAt)) err.endsAt = 'End must be after start'
    if (new Date(e.regDeadline) > new Date(e.startsAt)) err.regDeadline = 'Deadline must be before the event starts'
    if (e.capacity < 1) err.capacity = 'At least 1 seat'
    if (existing) {
      const taken = db.registrations.filter((r) => r.eventId === e.id && r.status === 'confirmed').length
      if (e.capacity < taken) err.capacity = `${taken} people are already confirmed`
    }
    setErrors(err)
    if (Object.keys(err).length) {
      toast('Please fix the highlighted fields', 'error')
      return
    }
    let newId = e.id
    if (!newId) {
      newId = slug(e.title) || uid()
      if (db.events.some((x) => x.id === newId)) newId += '-' + uid(4)
    }
    const final: EventItem = {
      ...e,
      id: newId,
      status,
      tags: tags.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean),
      agenda: e.agenda.filter((a) => a.title.trim()),
      questions: e.questions.filter((q) => q.label.trim()),
    }
    saveEvent(final)
    toast(status === 'published' ? (existing?.status === 'published' ? 'Changes saved — attendees notified of key changes' : 'Event published ') : status === 'cancelled' ? 'Event cancelled' : 'Draft saved')
    nav(`/organiser/event/${newId}`)
  }

  const setQ = (i: number, q: Partial<Question>) => set('questions', e.questions.map((x, j) => (j === i ? { ...x, ...q } : x)))

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link to={existing ? `/organiser/event/${existing.id}` : '/organiser'} className="mb-4 flex w-fit items-center gap-1 text-sm font-medium text-stone-500 hover:text-stone-900">
        <ArrowLeft size={16} /> Back
      </Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-4xl tracking-tight">{existing ? 'Edit event' : 'Create an event'}</h1>
        <div className="flex gap-2">
          {(!existing || existing.status === 'draft') && (
            <Button variant="secondary" onClick={() => save('draft')}>
              Save draft
            </Button>
          )}
          <Button onClick={() => save('published')}>
            <Check size={16} /> {existing?.status === 'published' ? 'Save changes' : 'Publish event'}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card className="space-y-4 p-6">
            <h2 className="font-semibold">Basics</h2>
            <Field label="Event title" required error={errors.title}>
              <Input value={e.title} onChange={(x) => set('title', x.target.value)} placeholder="e.g. Hands-on GenAI Workshop" />
            </Field>
            <Field label="Tagline" required error={errors.tagline} hint="One line shown on event cards">
              <Input value={e.tagline} onChange={(x) => set('tagline', x.target.value)} placeholder="Build your first AI agent in an afternoon" />
            </Field>
            <Field label="Description">
              <Textarea rows={5} value={e.description} onChange={(x) => set('description', x.target.value)} placeholder="What will attendees do, learn or experience? Any prerequisites?" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Category">
                <Select value={e.category} onChange={(x) => set('category', x.target.value as EventItem['category'])}>
                  {CATEGORIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Format">
                <Select value={e.mode} onChange={(x) => set('mode', x.target.value as EventItem['mode'])}>
                  <option>Offline</option>
                  <option>Online</option>
                  <option>Hybrid</option>
                </Select>
              </Field>
              <Field label="Tags" hint="Comma separated">
                <Input value={tags} onChange={(x) => setTags(x.target.value)} placeholder="ai, beginners" />
              </Field>
            </div>
          </Card>

          <Card className="space-y-4 p-6">
            <h2 className="font-semibold">When & where</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Starts" required>
                <Input type="datetime-local" value={toLocalInput(e.startsAt)} onChange={(x) => x.target.value && set('startsAt', fromLocalInput(x.target.value))} />
              </Field>
              <Field label="Ends" required error={errors.endsAt}>
                <Input type="datetime-local" value={toLocalInput(e.endsAt)} onChange={(x) => x.target.value && set('endsAt', fromLocalInput(x.target.value))} />
              </Field>
              <Field label="Registration closes" error={errors.regDeadline}>
                <Input type="datetime-local" value={toLocalInput(e.regDeadline)} onChange={(x) => x.target.value && set('regDeadline', fromLocalInput(x.target.value))} />
              </Field>
            </div>
            <Field label={e.mode === 'Online' ? 'Meeting link / platform' : 'Venue'} required error={errors.venue}>
              <Input value={e.venue} onChange={(x) => set('venue', x.target.value)} placeholder={e.mode === 'Online' ? 'Zoom — link shared after registration' : 'Seminar Hall 2, Main Block'} />
            </Field>
            {existing?.status === 'published' && <p className="rounded-xl bg-[#fbf1dc] p-3 text-sm text-[#8a5a00]">Changing the time or venue automatically notifies every registered attendee.</p>}
          </Card>

          <Card className="space-y-4 p-6">
            <h2 className="font-semibold">Capacity & registration</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Capacity (seats)" required error={errors.capacity}>
                <Input type="number" min={1} value={e.capacity} onChange={(x) => set('capacity', Number(x.target.value))} />
              </Field>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-stone-200 p-3 sm:mt-6">
                <input type="checkbox" checked={e.waitlist} onChange={(x) => set('waitlist', x.target.checked)} className="h-4 w-4 accent-stone-900" />
                <span className="text-sm">
                  <b>Smart waitlist</b>
                  <br />
                  <span className="text-stone-500">Auto-confirm the next person when someone cancels</span>
                </span>
              </label>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-sm font-medium text-stone-700">Custom registration questions</span>
                <Button size="sm" variant="ghost" onClick={() => set('questions', [...e.questions, { id: uid(6), label: '', type: 'text', required: false }])}>
                  <Plus size={14} /> Add question
                </Button>
              </div>
              <p className="mb-3 text-xs text-stone-500">Name, email, phone and college are always collected.</p>
              <div className="space-y-2">
                {e.questions.map((q, i) => (
                  <div key={q.id} className="rounded-xl border border-stone-200 p-3">
                    <div className="flex flex-wrap gap-2">
                      <Input className="min-w-48 flex-1" value={q.label} onChange={(x) => setQ(i, { label: x.target.value })} placeholder="Question, e.g. T-shirt size" />
                      <Select className="w-36" value={q.type} onChange={(x) => setQ(i, { type: x.target.value as Question['type'], options: x.target.value === 'select' ? q.options ?? ['Option 1'] : undefined })}>
                        <option value="text">Short text</option>
                        <option value="select">Dropdown</option>
                      </Select>
                      <label className="flex items-center gap-1.5 px-2 text-sm">
                        <input type="checkbox" checked={q.required} onChange={(x) => setQ(i, { required: x.target.checked })} className="accent-stone-900" /> Required
                      </label>
                      <Button size="sm" variant="ghost" onClick={() => set('questions', e.questions.filter((_, j) => j !== i))} aria-label="Remove question">
                        <Trash2 size={16} className="text-[#a8321f]" />
                      </Button>
                    </div>
                    {q.type === 'select' && (
                      <Input className="mt-2" value={q.options?.join(', ') ?? ''} onChange={(x) => setQ(i, { options: x.target.value.split(',').map((s) => s.trim()) })} placeholder="Options, comma separated" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </Card>

          <Card className="space-y-3 p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Schedule / agenda</h2>
              <Button size="sm" variant="ghost" onClick={() => set('agenda', [...e.agenda, { time: '', title: '' }])}>
                <Plus size={14} /> Add slot
              </Button>
            </div>
            {e.agenda.length === 0 && <p className="text-sm text-stone-500">Optional — add sessions so attendees know what to expect.</p>}
            {e.agenda.map((a, i) => (
              <div key={i} className="flex gap-2">
                <Input className="w-28" value={a.time} onChange={(x) => set('agenda', e.agenda.map((y, j) => (j === i ? { ...y, time: x.target.value } : y)))} placeholder="10:00" />
                <Input className="flex-1" value={a.title} onChange={(x) => set('agenda', e.agenda.map((y, j) => (j === i ? { ...y, title: x.target.value } : y)))} placeholder="Session title" />
                <Input className="hidden w-44 sm:block" value={a.speaker ?? ''} onChange={(x) => set('agenda', e.agenda.map((y, j) => (j === i ? { ...y, speaker: x.target.value } : y)))} placeholder="Speaker (optional)" />
                <Button size="sm" variant="ghost" onClick={() => set('agenda', e.agenda.filter((_, j) => j !== i))} aria-label="Remove slot">
                  <Trash2 size={16} className="text-[#a8321f]" />
                </Button>
              </div>
            ))}
          </Card>

          <Card className="space-y-4 p-6">
            <h2 className="font-semibold">Organiser</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Club / organisation" required error={errors.organiser}>
                <Input value={e.organiser} onChange={(x) => set('organiser', x.target.value)} placeholder="AI Society" />
              </Field>
              <Field label="Contact email" required error={errors.contactEmail}>
                <Input value={e.contactEmail} onChange={(x) => set('contactEmail', x.target.value)} placeholder="club@college.edu" />
              </Field>
            </div>
          </Card>

          {existing && existing.status !== 'draft' && (
            <Card className="flex flex-wrap items-center justify-between gap-3 border-[#f3c9c2] p-6">
              <div>
                <h2 className="font-semibold text-[#a8321f]">Danger zone</h2>
                <p className="text-sm text-stone-500">Cancel notifies all attendees. Delete removes the event and all registrations.</p>
              </div>
              <div className="flex gap-2">
                {existing.status !== 'cancelled' && (
                  <Button variant="secondary" onClick={() => save('cancelled')}>
                    Cancel event
                  </Button>
                )}
                <Button variant="danger" onClick={() => setDel(true)}>
                  Delete
                </Button>
              </div>
            </Card>
          )}
          {existing?.status === 'draft' && (
            <button onClick={() => setDel(true)} className="text-sm font-medium text-[#a8321f] hover:underline">
              Delete draft
            </button>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-medium">Poster colour</h2>
            <div className="grid grid-cols-4 gap-2">
              {Object.entries(THEMES).map(([k, t]) => (
                <button key={k} onClick={() => set('cover', k)} title={t.name} className={cn('grid h-11 place-items-center rounded-lg font-display text-xl ring-offset-2 transition', e.cover === k && 'ring-2 ring-ink')} style={{ backgroundColor: t.bg, color: t.fg }} aria-label={`${t.name} theme`}>
                  Aa
                </button>
              ))}
            </div>
            <Input className="mt-3" placeholder="…or paste an image URL" value={e.cover.startsWith('http') ? e.cover : ''} onChange={(x) => set('cover', x.target.value || 'ink')} />
          </Card>
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-stone-500">Live preview</div>
            <div className="pointer-events-none">
              <EventCard e={{ ...e, title: e.title || 'Your event title', tagline: e.tagline || 'A short, catchy tagline', venue: e.venue || 'Venue', status: 'published' }} />
            </div>
          </div>
        </aside>
      </div>

      <Modal open={del} onClose={() => setDel(false)} title="Delete this event?">
        <p className="text-sm text-stone-600">This permanently removes the event, its registrations and announcements. This can't be undone.</p>
        <div className="mt-5 flex gap-2">
          <Button variant="secondary" className="flex-1" onClick={() => setDel(false)}>
            Keep it
          </Button>
          <Button
            variant="danger"
            className="flex-1"
            onClick={() => {
              deleteEvent(e.id)
              toast('Event deleted', 'info')
              nav('/organiser')
            }}
          >
            Delete permanently
          </Button>
        </div>
      </Modal>
    </div>
  )
}

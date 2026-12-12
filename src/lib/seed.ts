import type { Announcement, DB, EventItem, Registration } from './types'
import { ticketCode, uid } from './utils'

const DAY = 86400000
const HOUR = 3600000

/** a date N days from today at a given hour (local time) */
const at = (days: number, hour: number, min = 0) => {
  const d = new Date(Date.now() + days * DAY)
  d.setHours(hour, min, 0, 0)
  return d.toISOString()
}

const FIRST = ['Aarav', 'Diya', 'Vihaan', 'Ananya', 'Arjun', 'Isha', 'Kabir', 'Meera', 'Rohan', 'Saanvi', 'Aditya', 'Kavya', 'Reyansh', 'Tara', 'Ishaan', 'Nisha', 'Dev', 'Priya', 'Yash', 'Riya', 'Karan', 'Zoya', 'Neel', 'Aisha']
const LAST = ['Sharma', 'Verma', 'Iyer', 'Patel', 'Reddy', 'Gupta', 'Nair', 'Singh', 'Khan', 'Mehta', 'Das', 'Joshi', 'Rao', 'Kapoor']
const COLLEGES = ['IIT Delhi', 'NIT Trichy', 'BITS Pilani', 'DTU', 'VIT Vellore', 'IIIT Hyderabad', 'Manipal IT', 'NSUT', 'Newton School of Technology']

let seedN = 7
const rnd = () => {
  seedN = (seedN * 16807) % 2147483647
  return (seedN - 1) / 2147483646
}
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)]

const makeRegs = (e: EventItem, confirmed: number, waitlisted = 0, checkedIn = 0, feedback = 0): Registration[] => {
  const out: Registration[] = []
  const start = new Date(e.createdAt).getTime()
  const span = Math.max(HOUR, Math.min(Date.now(), new Date(e.startsAt).getTime()) - start)
  for (let i = 0; i < confirmed + waitlisted; i++) {
    const name = `${pick(FIRST)} ${pick(LAST)}`
    const answers: Record<string, string> = {}
    for (const q of e.questions) answers[q.id] = q.type === 'select' ? pick(q.options ?? ['']) : pick(['Excited to learn!', 'Want to network', 'Building a side project', 'Recommended by a friend'])
    const created = start + span * Math.pow(rnd(), 0.6)
    out.push({
      id: uid(),
      eventId: e.id,
      ticketCode: ticketCode(),
      name,
      email: `${name.toLowerCase().replace(' ', '.')}${Math.floor(rnd() * 90 + 10)}@mail.com`,
      phone: `9${Math.floor(rnd() * 1e9).toString().padStart(9, '0')}`,
      college: pick(COLLEGES),
      answers,
      status: i < confirmed ? 'confirmed' : 'waitlisted',
      createdAt: new Date(created).toISOString(),
      checkedInAt: i < checkedIn ? new Date(new Date(e.startsAt).getTime() + rnd() * HOUR).toISOString() : undefined,
      feedback:
        i < feedback
          ? { rating: pick([5, 5, 5, 4, 4, 4, 3]), comment: pick(['Loved the hands-on parts!', 'Great speakers', 'Venue was a bit crowded', 'Would come again', 'Superb organisation', '']), at: e.endsAt }
          : undefined,
    })
  }
  // waitlist ordering must be after confirmed
  return out.sort((a, b) => (a.status === b.status ? a.createdAt.localeCompare(b.createdAt) : a.status === 'confirmed' ? -1 : 1))
}

export function buildSeed(): DB {
  seedN = 7
  const events: EventItem[] = [
    {
      id: 'aws-build-sprint',
      title: 'Cloud Build Sprint 2026',
      tagline: 'Ship a full-stack app to the cloud in 2 hours — mentors, swag and prizes.',
      description:
        'A fast-paced build sprint where teams take a real-world problem statement from idea to a live deployment. Expect mentor office hours, a deploy-or-die finale and judging on development, presentation, research and creativity.\n\nBring your laptop, your team (2–4) and your best ideas.',
      category: 'Hackathon',
      mode: 'Offline',
      venue: 'Innovation Lab, Block C, Main Campus',
      startsAt: at(3, 11),
      endsAt: at(3, 16),
      regDeadline: at(2, 23, 59),
      capacity: 120,
      cover: 'night',
      organiser: 'Cloud Club',
      contactEmail: 'cloudclub@campus.edu',
      tags: ['cloud', 'full-stack', 'prizes'],
      agenda: [
        { time: '11:00', title: 'Registration & team check-in' },
        { time: '11:30', title: 'Problem statement distribution' },
        { time: '11:45', title: 'Build sprint begins', speaker: 'Mentor panel' },
        { time: '14:00', title: 'Judging rounds' },
        { time: '15:30', title: 'Prize distribution' },
      ],
      questions: [
        { id: 'team', label: 'Team name', type: 'text', required: true },
        { id: 'level', label: 'Experience level', type: 'select', options: ['Beginner', 'Intermediate', 'Advanced'], required: true },
      ],
      status: 'published',
      waitlist: true,
      featured: true,
      createdAt: at(-10, 10),
    },
    {
      id: 'genai-workshop',
      title: 'Hands-on GenAI: Build Your First Agent',
      tagline: 'From prompt to production — build a tool-using AI agent in one afternoon.',
      description:
        'A guided workshop on building AI agents with modern LLM APIs. We will cover prompting, tool use, retrieval and evaluation, then you will ship a working agent.\n\nPrerequisites: basic JavaScript or Python.',
      category: 'Workshop',
      mode: 'Hybrid',
      venue: 'Seminar Hall 2 + Live stream',
      startsAt: at(5, 14),
      endsAt: at(5, 17, 30),
      regDeadline: at(4, 20),
      capacity: 40,
      cover: 'candy',
      organiser: 'AI Society',
      contactEmail: 'ai@campus.edu',
      tags: ['ai', 'llm', 'agents'],
      agenda: [
        { time: '14:00', title: 'How LLM agents actually work', speaker: 'Dr. Meera Iyer' },
        { time: '15:00', title: 'Lab: tools & retrieval' },
        { time: '16:30', title: 'Demo hour + feedback' },
      ],
      questions: [{ id: 'lang', label: 'Preferred language', type: 'select', options: ['Python', 'JavaScript'], required: true }],
      status: 'published',
      waitlist: true,
      featured: true,
      createdAt: at(-8, 9),
    },
    {
      id: 'spring-fest',
      title: 'Rhythm — Annual Cultural Night',
      tagline: 'Live bands, dance-offs and a food street under the stars.',
      description:
        'The biggest night of the semester. Inter-college dance battle, battle of the bands, stand-up open mic and 20+ food stalls. Entry with QR pass only.',
      category: 'Cultural',
      mode: 'Offline',
      venue: 'Open Air Theatre',
      startsAt: at(9, 18),
      endsAt: at(9, 23),
      regDeadline: at(8, 18),
      capacity: 500,
      cover: 'sunset',
      organiser: 'Cultural Committee',
      contactEmail: 'culture@campus.edu',
      tags: ['music', 'dance', 'food'],
      agenda: [
        { time: '18:00', title: 'Gates open & food street' },
        { time: '19:00', title: 'Dance battle finals' },
        { time: '21:00', title: 'Headline band' },
      ],
      questions: [],
      status: 'published',
      waitlist: false,
      createdAt: at(-14, 12),
    },
    {
      id: 'placement-bootcamp',
      title: 'Placement Bootcamp: DSA + Mock Interviews',
      tagline: 'Two hours of interview drills with engineers from top product companies.',
      description:
        'Rapid-fire DSA patterns, a live system design teardown and 1:1 mock interviews. Limited seats so every participant gets a slot.',
      category: 'Career',
      mode: 'Offline',
      venue: 'Placement Cell, Admin Block',
      startsAt: at(1, 10),
      endsAt: at(1, 13),
      regDeadline: at(0, 23),
      capacity: 30,
      cover: 'ocean',
      organiser: 'Training & Placement Cell',
      contactEmail: 'tnp@campus.edu',
      tags: ['interviews', 'dsa', 'careers'],
      agenda: [
        { time: '10:00', title: 'DSA patterns crash course' },
        { time: '11:00', title: 'Mock interviews (1:1)' },
      ],
      questions: [{ id: 'role', label: 'Target role', type: 'select', options: ['SDE', 'Data', 'Product', 'Other'], required: true }],
      status: 'published',
      waitlist: true,
      createdAt: at(-6, 15),
    },
    {
      id: 'campus-run',
      title: 'Campus 5K Fun Run',
      tagline: 'Run, jog or walk — every finisher gets a medal.',
      description: 'A sunrise 5K loop around campus. Hydration points every kilometre, a warm-up session with the sports club and breakfast at the finish line.',
      category: 'Sports',
      mode: 'Offline',
      venue: 'Sports Complex Gate 1',
      startsAt: at(12, 6),
      endsAt: at(12, 9),
      regDeadline: at(11, 20),
      capacity: 250,
      cover: 'mint',
      organiser: 'Sports Club',
      contactEmail: 'sports@campus.edu',
      tags: ['fitness', 'outdoors'],
      agenda: [
        { time: '06:00', title: 'Warm-up' },
        { time: '06:30', title: 'Flag-off' },
        { time: '08:00', title: 'Breakfast & medals' },
      ],
      questions: [{ id: 'tshirt', label: 'T-shirt size', type: 'select', options: ['S', 'M', 'L', 'XL'], required: true }],
      status: 'published',
      waitlist: false,
      createdAt: at(-3, 8),
    },
    {
      id: 'cyber-seminar',
      title: 'Cybersecurity in the Age of AI',
      tagline: 'A seminar on deepfakes, prompt injection and defending modern apps.',
      description: 'Industry security researchers walk through real-world incidents and practical defences you can apply in your own projects.',
      category: 'Seminar',
      mode: 'Online',
      venue: 'Online — link shared after registration',
      startsAt: at(7, 17),
      endsAt: at(7, 18, 30),
      regDeadline: at(7, 16),
      capacity: 300,
      cover: 'forest',
      organiser: 'Security Guild',
      contactEmail: 'secguild@campus.edu',
      tags: ['security', 'ai'],
      agenda: [{ time: '17:00', title: 'Keynote + live Q&A', speaker: 'Rohan Mehta' }],
      questions: [],
      status: 'published',
      waitlist: false,
      createdAt: at(-5, 11),
    },
    {
      id: 'web3-meetup',
      title: 'Open Source Contributors Meetup',
      tagline: 'Lightning talks + find your first good-first-issue.',
      description: 'Maintainers share how to get started in open source. Bring a laptop — we will pair you with a project.',
      category: 'Tech',
      mode: 'Offline',
      venue: 'Library Auditorium',
      startsAt: at(-4, 16),
      endsAt: at(-4, 19),
      regDeadline: at(-5, 20),
      capacity: 80,
      cover: 'gold',
      organiser: 'Dev Community',
      contactEmail: 'devs@campus.edu',
      tags: ['open-source', 'community'],
      agenda: [
        { time: '16:00', title: 'Lightning talks' },
        { time: '17:00', title: 'Contribution sprint' },
      ],
      questions: [],
      status: 'published',
      waitlist: false,
      createdAt: at(-20, 10),
    },
    {
      id: 'design-jam',
      title: 'UI/UX Design Jam',
      tagline: 'Redesign a campus app in 3 hours. Figma ready.',
      description: 'Draft event — being planned by the Design Club.',
      category: 'Workshop',
      mode: 'Offline',
      venue: 'Design Studio',
      startsAt: at(15, 13),
      endsAt: at(15, 16),
      regDeadline: at(14, 20),
      capacity: 50,
      cover: 'indigo',
      organiser: 'Design Club',
      contactEmail: 'design@campus.edu',
      tags: ['design', 'figma'],
      agenda: [],
      questions: [],
      status: 'draft',
      waitlist: true,
      createdAt: at(-1, 10),
    },
  ]

  const registrations: Registration[] = [
    ...makeRegs(events[0], 97),
    ...makeRegs(events[1], 40, 6),
    ...makeRegs(events[2], 212),
    ...makeRegs(events[3], 30, 4),
    ...makeRegs(events[4], 64),
    ...makeRegs(events[5], 141),
    ...makeRegs(events[6], 68, 0, 57, 41),
  ]

  const announcements: Announcement[] = [
    { id: uid(), eventId: 'aws-build-sprint', kind: 'info', message: 'Mentor list is live! Each team will get a dedicated mentor during the sprint.', createdAt: new Date(Date.now() - 5 * HOUR).toISOString() },
    { id: uid(), eventId: 'aws-build-sprint', kind: 'change', message: 'Venue moved to the larger Innovation Lab (Block C) to fit more teams.', createdAt: new Date(Date.now() - 26 * HOUR).toISOString() },
    { id: uid(), eventId: 'genai-workshop', kind: 'urgent', message: 'Please install Python 3.11+ and bring a charged laptop.', createdAt: new Date(Date.now() - 3 * HOUR).toISOString() },
  ]

  return { version: 1, events, registrations, announcements, notices: [] }
}

export type Category =
  | 'Tech'
  | 'Workshop'
  | 'Hackathon'
  | 'Cultural'
  | 'Sports'
  | 'Career'
  | 'Seminar'

export const CATEGORIES: Category[] = ['Tech', 'Workshop', 'Hackathon', 'Cultural', 'Sports', 'Career', 'Seminar']

export type Mode = 'Offline' | 'Online' | 'Hybrid'

export interface AgendaItem {
  time: string
  title: string
  speaker?: string
}

export interface Question {
  id: string
  label: string
  type: 'text' | 'select'
  options?: string[]
  required: boolean
}

export interface EventItem {
  id: string
  title: string
  tagline: string
  description: string
  category: Category
  mode: Mode
  venue: string
  startsAt: string
  endsAt: string
  regDeadline: string
  capacity: number
  cover: string
  organiser: string
  contactEmail: string
  tags: string[]
  agenda: AgendaItem[]
  questions: Question[]
  status: 'draft' | 'published' | 'cancelled'
  waitlist: boolean
  featured?: boolean
  createdAt: string
}

export type RegStatus = 'confirmed' | 'waitlisted' | 'cancelled'

export interface Registration {
  id: string
  eventId: string
  ticketCode: string
  name: string
  email: string
  phone: string
  college: string
  answers: Record<string, string>
  status: RegStatus
  checkedInAt?: string
  createdAt: string
  feedback?: { rating: number; comment: string; at: string }
}

export interface Announcement {
  id: string
  eventId: string
  message: string
  kind: 'info' | 'urgent' | 'change'
  createdAt: string
}

export interface Notice {
  id: string
  email: string
  eventId: string
  message: string
  createdAt: string
  read?: boolean
}

export interface DB {
  version: number
  events: EventItem[]
  registrations: Registration[]
  announcements: Announcement[]
  notices: Notice[]
}

export interface Participant {
  name: string
  email: string
}

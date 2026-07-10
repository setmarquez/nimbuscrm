import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import type { CalendarEvent, CalendarEventType, CalendarEventPriority } from '@/types'
import { buildSeedEvents, buildSeedDeals, seedCustomers } from './seedData'

export interface CalendarEventInput {
  title: string
  type: CalendarEventType
  priority: CalendarEventPriority
  start: string
  end: string
  allDay?: boolean
  dealId?: string
  dealTitle?: string
  customerId?: string
  customerName?: string
  description?: string
}

interface CalendarStore {
  events: CalendarEvent[]
  addEvent: (input: CalendarEventInput) => CalendarEvent
  updateEvent: (id: string, patch: Partial<CalendarEventInput>) => void
  deleteEvent: (id: string) => void
  moveEvent: (id: string, start: string, end: string) => void
  toggleCompleted: (id: string) => void
}

export const useCalendarStore = create<CalendarStore>()(
  persist(
    (set) => ({
      events: buildSeedEvents(seedCustomers, buildSeedDeals(seedCustomers)),
      addEvent: (input) => {
        const newEvent: CalendarEvent = {
          id: uuid(),
          createdAt: new Date().toISOString(),
          completed: false,
          allDay: input.allDay ?? false,
          ...input,
        }
        set(s => ({ events: [...s.events, newEvent] }))
        return newEvent
      },
      updateEvent: (id, patch) => set(s => ({
        events: s.events.map(e => e.id === id ? { ...e, ...patch } : e)
      })),
      deleteEvent: (id) => set(s => ({ events: s.events.filter(e => e.id !== id) })),
      moveEvent: (id, start, end) => set(s => ({
        events: s.events.map(e => e.id === id ? { ...e, start, end } : e)
      })),
      toggleCompleted: (id) => set(s => ({
        events: s.events.map(e => e.id === id ? { ...e, completed: !e.completed } : e)
      })),
    }),
    { name: 'sm_calendar_events' }
  )
)

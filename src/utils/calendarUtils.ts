import type { CalendarEvent, CalendarEventType, CalendarEventPriority, Deal, Sale } from '@/types'
import { OPEN_STAGES } from '@/types'

export type CalendarSource = 'event' | 'deal' | 'sale'

export interface CalendarEntry {
  id: string
  title: string
  start: string
  end?: string
  allDay: boolean
  source: CalendarSource
  editable: boolean
  color: string
  priority?: CalendarEventPriority
  raw: CalendarEvent | Deal | Sale
  linkTo?: '/deals' | '/sales'
}

export const TYPE_COLOR: Record<CalendarEventType, string> = {
  meeting: '#2f6bed',
  call: '#10b981',
  'follow-up': '#9333ea',
  task: '#6b7280',
  other: '#6b7280',
}

export const PRIORITY_BADGE_COLOR: Record<CalendarEventPriority, 'red' | 'yellow' | 'purple' | 'blue'> = {
  urgent: 'red',
  high: 'yellow',
  medium: 'purple',
  low: 'blue',
}

export const PRIORITY_DOT_HEX: Record<CalendarEventPriority, string> = {
  urgent: '#c9503a',
  high: '#e0a021',
  medium: '#2f6bed',
  low: '#9aa0aa',
}

export const DEAL_ENTRY_COLOR = '#f59e0b'
export const SALE_ENTRY_COLOR = '#10b981'

export function contrastText(hex: string): '#111827' | '#ffffff' {
  const c = hex.replace('#', '')
  if (c.length !== 6) return '#ffffff'
  const r = parseInt(c.slice(0, 2), 16)
  const g = parseInt(c.slice(2, 4), 16)
  const b = parseInt(c.slice(4, 6), 16)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return luminance > 0.6 ? '#111827' : '#ffffff'
}

export function eventsToEntries(events: CalendarEvent[]): CalendarEntry[] {
  return events.map(e => ({
    id: `event-${e.id}`,
    title: e.title,
    start: e.start,
    end: e.end,
    allDay: e.allDay,
    source: 'event',
    editable: true,
    color: TYPE_COLOR[e.type],
    priority: e.priority,
    raw: e,
  }))
}

export function dealsToEntries(deals: Deal[]): CalendarEntry[] {
  return deals
    .filter(d => OPEN_STAGES.includes(d.stage) && d.expectedCloseDate)
    .map(d => ({
      id: `deal-${d.id}`,
      title: `${d.title} (close)`,
      start: d.expectedCloseDate!,
      allDay: true,
      source: 'deal' as const,
      editable: false,
      color: DEAL_ENTRY_COLOR,
      raw: d,
      linkTo: '/deals' as const,
    }))
}

export function salesToEntries(sales: Sale[]): CalendarEntry[] {
  return sales.map(s => ({
    id: `sale-${s.id}`,
    title: `${s.customerName} sale`,
    start: s.date,
    allDay: true,
    source: 'sale' as const,
    editable: false,
    color: SALE_ENTRY_COLOR,
    raw: s,
    linkTo: '/sales' as const,
  }))
}

export function buildCalendarEntries(events: CalendarEvent[], deals: Deal[], sales: Sale[]): CalendarEntry[] {
  return [...eventsToEntries(events), ...dealsToEntries(deals), ...salesToEntries(sales)]
}

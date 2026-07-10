import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import timeGridPlugin from '@fullcalendar/timegrid'
import interactionPlugin from '@fullcalendar/interaction'
import type {
  DateSelectArg, EventClickArg, EventContentArg, EventDropArg, EventInput,
} from '@fullcalendar/core'
import type { DateClickArg, EventResizeDoneArg } from '@fullcalendar/interaction'
import { addDays, addHours, format } from 'date-fns'
import { Plus, ChevronLeft, ChevronRight, Trash2, Menu } from 'lucide-react'
import { useCalendarStore } from '@/store/calendarStore'
import { useDealStore } from '@/store/dealStore'
import { useCustomerStore } from '@/store/customerStore'
import { useSalesStore } from '@/store/salesStore'
import { useCurrency } from '@/utils/useCurrency'
import { formatDate } from '@/utils/formatters'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { CALENDAR_EVENT_TYPES, CALENDAR_EVENT_PRIORITIES, OPEN_STAGES } from '@/types'
import type { CalendarEvent, CalendarEventType, CalendarEventPriority, Deal, Sale } from '@/types'
import {
  buildCalendarEntries, contrastText, PRIORITY_BADGE_COLOR,
} from '@/utils/calendarUtils'
import type { CalendarEntry, CalendarSource } from '@/utils/calendarUtils'
import '@/styles/calendar.css'

const selectCls = 'w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

type ViewType = 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay'

const VIEWS: { label: string; value: ViewType }[] = [
  { label: 'Day', value: 'timeGridDay' },
  { label: 'Week', value: 'timeGridWeek' },
  { label: 'Month', value: 'dayGridMonth' },
]

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function getTimezoneLabel(): string {
  const offsetMin = -new Date().getTimezoneOffset()
  const sign = offsetMin >= 0 ? '+' : '-'
  const gmt = `GMT${sign}${pad(Math.floor(Math.abs(offsetMin) / 60))}`
  const abbr = new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' })
    .formatToParts(new Date())
    .find(p => p.type === 'timeZoneName')?.value ?? ''
  return abbr && !/^GMT/i.test(abbr) ? `${gmt} · ${abbr}` : gmt
}

function toDatetimeLocal(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function toDateOnly(iso: string): string {
  const d = new Date(iso)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function renderEventContent(arg: EventContentArg) {
  const { source, priority } = arg.event.extendedProps as { source: CalendarSource; priority?: CalendarEventPriority }
  const isDerived = source !== 'event'
  const isMonth = arg.view.type === 'dayGridMonth'

  return (
    <div
      className={`flex items-start gap-1.5 px-1.5 py-1 rounded-md overflow-hidden text-left w-full border-l-[3px] ${isDerived ? 'bg-gray-50 dark:bg-white/5' : 'bg-white dark:bg-gray-800'}`}
      style={{ borderLeftColor: arg.backgroundColor }}
    >
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium text-gray-900 dark:text-white truncate">{arg.event.title}</p>
        {!isMonth && !arg.event.allDay && (
          <p className="text-[10px] text-gray-500 dark:text-gray-400">{arg.timeText}</p>
        )}
        {!isMonth && !isDerived && priority && (
          <Badge label={priority} color={PRIORITY_BADGE_COLOR[priority]} className="mt-0.5 !px-1.5 !py-0 !text-[9px]" />
        )}
        {!isMonth && isDerived && (
          <Badge label={source === 'deal' ? 'Deal' : 'Sale'} color="gray" className="mt-0.5 !px-1.5 !py-0 !text-[9px]" />
        )}
      </div>
    </div>
  )
}

interface EventFormState {
  title: string
  type: CalendarEventType
  priority: CalendarEventPriority
  allDay: boolean
  start: string
  end: string
  dealId: string
  customerId: string
  description: string
}

const emptyForm = (): EventFormState => ({
  title: '', type: 'meeting', priority: 'medium', allDay: false,
  start: '', end: '', dealId: '', customerId: '', description: '',
})

function EventModal({ open, onClose, editingEvent, prefill }: {
  open: boolean
  onClose: () => void
  editingEvent: CalendarEvent | null
  prefill: { start: string; end: string; allDay: boolean } | null
}) {
  const { addEvent, updateEvent, deleteEvent } = useCalendarStore()
  const deals = useDealStore(s => s.deals)
  const customers = useCustomerStore(s => s.customers)
  const [form, setForm] = useState<EventFormState>(emptyForm())

  const openDeals = deals.filter(d => OPEN_STAGES.includes(d.stage))

  useEffect(() => {
    if (!open) return
    if (editingEvent) {
      setForm({
        title: editingEvent.title,
        type: editingEvent.type,
        priority: editingEvent.priority,
        allDay: editingEvent.allDay,
        start: editingEvent.allDay ? toDateOnly(editingEvent.start) : toDatetimeLocal(editingEvent.start),
        end: editingEvent.allDay ? toDateOnly(editingEvent.end) : toDatetimeLocal(editingEvent.end),
        dealId: editingEvent.dealId ?? '',
        customerId: editingEvent.customerId ?? '',
        description: editingEvent.description ?? '',
      })
    } else if (prefill) {
      setForm({
        ...emptyForm(),
        allDay: prefill.allDay,
        start: prefill.allDay ? toDateOnly(prefill.start) : toDatetimeLocal(prefill.start),
        end: prefill.allDay ? toDateOnly(prefill.end) : toDatetimeLocal(prefill.end),
      })
    } else {
      setForm(emptyForm())
    }
  }, [open, editingEvent, prefill])

  const set = <K extends keyof EventFormState>(k: K, v: EventFormState[K]) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    if (!form.title || !form.start || !form.end) return
    const deal = deals.find(d => d.id === form.dealId)
    const customer = customers.find(c => c.id === form.customerId)
    const startISO = form.allDay ? new Date(`${form.start}T00:00:00`).toISOString() : new Date(form.start).toISOString()
    const endISO = form.allDay ? new Date(`${form.end}T00:00:00`).toISOString() : new Date(form.end).toISOString()

    const payload = {
      title: form.title,
      type: form.type,
      priority: form.priority,
      allDay: form.allDay,
      start: startISO,
      end: endISO,
      dealId: deal?.id,
      dealTitle: deal?.title,
      customerId: customer?.id,
      customerName: customer?.company,
      description: form.description || undefined,
    }

    if (editingEvent) {
      updateEvent(editingEvent.id, payload)
    } else {
      addEvent(payload)
    }
    onClose()
  }

  const handleDelete = () => {
    if (editingEvent) deleteEvent(editingEvent.id)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={editingEvent ? 'Edit Event' : 'New Event'} size="lg">
      <div className="space-y-4">
        <Input label="Title *" value={form.title} onChange={e => set('title', e.target.value)} placeholder="Call with prospect" />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Type</label>
            <select value={form.type} onChange={e => set('type', e.target.value as CalendarEventType)} className={`mt-1 ${selectCls}`}>
              {CALENDAR_EVENT_TYPES.map(t => <option key={t} value={t} className="capitalize">{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Priority</label>
            <select value={form.priority} onChange={e => set('priority', e.target.value as CalendarEventPriority)} className={`mt-1 ${selectCls}`}>
              {CALENDAR_EVENT_PRIORITIES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
            </select>
          </div>
        </div>

        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
          <input type="checkbox" checked={form.allDay} onChange={e => set('allDay', e.target.checked)} className="rounded border-gray-300 dark:border-gray-700 text-nimbus-accent focus:ring-nimbus-accent" />
          All Day
        </label>

        <div className="grid grid-cols-2 gap-3">
          <Input label="Start" type={form.allDay ? 'date' : 'datetime-local'} value={form.start} onChange={e => set('start', e.target.value)} />
          <Input label="End" type={form.allDay ? 'date' : 'datetime-local'} value={form.end} onChange={e => set('end', e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Deal (optional)</label>
            <select value={form.dealId} onChange={e => set('dealId', e.target.value)} className={`mt-1 ${selectCls}`}>
              <option value="">None</option>
              {openDeals.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Customer (optional)</label>
            <select value={form.customerId} onChange={e => set('customerId', e.target.value)} className={`mt-1 ${selectCls}`}>
              <option value="">None</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.company}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
          <textarea
            value={form.description} onChange={e => set('description', e.target.value)} rows={2}
            className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none"
            placeholder="Optional notes…"
          />
        </div>

        <div className="flex justify-between items-center gap-2 pt-2 border-t border-gray-100 dark:border-white/10">
          {editingEvent ? (
            <Button variant="danger" size="sm" onClick={handleDelete}>
              <Trash2 size={13} /> Delete
            </Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} disabled={!form.title || !form.start || !form.end}>Save</Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

function DerivedEntryModal({ entry, onClose }: { entry: CalendarEntry; onClose: () => void }) {
  const navigate = useNavigate()
  const fmt = useCurrency()
  const isDeal = entry.source === 'deal'
  const raw = entry.raw as Deal | Sale

  return (
    <Modal open onClose={onClose} title={isDeal ? 'Deal — Expected Close' : 'Sale'} size="sm">
      <div className="space-y-4">
        <div>
          <p className="font-medium text-gray-900 dark:text-white">{entry.title}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{formatDate(entry.start)}</p>
        </div>
        <div className="rounded-xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 p-3 space-y-1 text-sm">
          <p className="text-gray-700 dark:text-gray-300">{(raw as Deal | Sale).customerName}</p>
          <p className="font-semibold text-gray-900 dark:text-white">
            {fmt(isDeal ? (raw as Deal).value : (raw as Sale).total)}
          </p>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-white/10">
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button onClick={() => navigate(entry.linkTo!)}>{isDeal ? 'View in Deals' : 'View in Sales'}</Button>
        </div>
      </div>
    </Modal>
  )
}

export function Calendar({ onMenuClick }: { onMenuClick: () => void }) {
  const events = useCalendarStore(s => s.events)
  const { moveEvent } = useCalendarStore()
  const deals = useDealStore(s => s.deals)
  const sales = useSalesStore(s => s.sales)
  const calendarRef = useRef<FullCalendar | null>(null)
  const gridWrapRef = useRef<HTMLDivElement | null>(null)

  const [view, setView] = useState<ViewType>('dayGridMonth')
  const [title, setTitle] = useState('')
  const [gridHeight, setGridHeight] = useState<number>(600)
  const [showEventModal, setShowEventModal] = useState(false)
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [prefill, setPrefill] = useState<{ start: string; end: string; allDay: boolean } | null>(null)
  const [viewingDerived, setViewingDerived] = useState<CalendarEntry | null>(null)

  const entries = useMemo(() => buildCalendarEntries(events, deals, sales), [events, deals, sales])

  const fcEvents: EventInput[] = useMemo(() => entries.map(e => ({
    id: e.id,
    title: e.title,
    start: e.start,
    end: e.end,
    allDay: e.allDay,
    backgroundColor: e.color,
    borderColor: e.color,
    textColor: contrastText(e.color),
    editable: e.editable,
    startEditable: e.editable,
    durationEditable: e.editable,
    extendedProps: { source: e.source, priority: e.priority, raw: e.raw, linkTo: e.linkTo },
  })), [entries])

  const changeView = (v: ViewType) => {
    setView(v)
    calendarRef.current?.getApi().changeView(v)
  }

  // FullCalendar's "parent"/"100%" height modes don't reliably resolve inside a flexbox
  // ancestor chain, so measure the wrapper directly and pass an explicit pixel height.
  useEffect(() => {
    const el = gridWrapRef.current
    if (!el) return
    const measure = () => {
      const style = getComputedStyle(el)
      const paddingY = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom)
      setGridHeight(Math.max(el.clientHeight - paddingY, 480))
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // FullCalendar's now-indicator "arrow" marker is repurposed (via CSS) into a red time
  // pill; keep its text in sync since FullCalendar itself has no label-content hook for it.
  useEffect(() => {
    const updateNowLabel = () => {
      const el = gridWrapRef.current?.querySelector('.fc-timegrid-now-indicator-arrow')
      if (el) el.textContent = format(new Date(), 'h:mm a')
    }
    updateNowLabel()
    const interval = setInterval(updateNowLabel, 15000)
    return () => clearInterval(interval)
  }, [view, title])

  const openCreateModal = () => {
    setEditingEvent(null)
    setPrefill(null)
    setShowEventModal(true)
  }

  const handleSelect = (info: DateSelectArg) => {
    setEditingEvent(null)
    setPrefill({ start: info.startStr, end: info.endStr, allDay: info.allDay })
    setShowEventModal(true)
    calendarRef.current?.getApi().unselect()
  }

  const handleDateClick = (info: DateClickArg) => {
    const end = info.allDay ? addDays(info.date, 1) : addHours(info.date, 1)
    setEditingEvent(null)
    setPrefill({ start: info.date.toISOString(), end: end.toISOString(), allDay: info.allDay })
    setShowEventModal(true)
  }

  const handleEventClick = (info: EventClickArg) => {
    const { source, raw } = info.event.extendedProps as { source: CalendarSource; raw: CalendarEvent | Deal | Sale }
    if (source === 'event') {
      setEditingEvent(raw as CalendarEvent)
      setPrefill(null)
      setShowEventModal(true)
    } else {
      const entry = entries.find(e => e.id === info.event.id)
      if (entry) setViewingDerived(entry)
    }
  }

  const handleEventChange = (info: EventDropArg | EventResizeDoneArg) => {
    const { source, raw } = info.event.extendedProps as { source: CalendarSource; raw: CalendarEvent }
    if (source !== 'event') { info.revert(); return }
    const start = info.event.start?.toISOString()
    const end = (info.event.end ?? info.event.start)?.toISOString()
    if (!start || !end) return
    moveEvent(raw.id, start, end)
  }

  const isTimeGrid = view !== 'dayGridMonth'

  return (
    <div className="flex flex-col h-full bg-nimbus-page dark:bg-nimbus-page-dark">
      <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col gap-4 min-h-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button onClick={onMenuClick} className="rounded-lg p-1.5 text-nimbus-muted dark:text-nimbus-muted-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark lg:hidden transition-colors">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">Calendar</h1>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{title}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <Button variant="ghost" size="sm" onClick={() => calendarRef.current?.getApi().today()}>Today</Button>
              <button
                onClick={() => calendarRef.current?.getApi().prev()}
                title="Previous"
                className="h-8 w-8 flex items-center justify-center rounded-full border border-nimbus-border dark:border-nimbus-border-dark text-nimbus-secondary dark:text-nimbus-secondary-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                onClick={() => calendarRef.current?.getApi().next()}
                title="Next"
                className="h-8 w-8 flex items-center justify-center rounded-full border border-nimbus-border dark:border-nimbus-border-dark text-nimbus-secondary dark:text-nimbus-secondary-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors"
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex gap-1 bg-nimbus-track dark:bg-nimbus-track-dark rounded-xl p-1">
              {VIEWS.map(v => (
                <button
                  key={v.value}
                  onClick={() => changeView(v.value)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${view === v.value ? 'bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark shadow-sm' : 'text-nimbus-muted dark:text-nimbus-muted-dark hover:text-nimbus-secondary dark:hover:text-nimbus-secondary-dark'}`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <Button size="sm" onClick={openCreateModal}>
              <Plus size={14} /> New event
            </Button>
          </div>
        </div>

        <div ref={gridWrapRef} className="relative flex-1 rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark shadow-sm p-2 md:p-4 min-h-[600px]">
          {isTimeGrid && (
            <span className="absolute top-3 left-4 z-10 text-[11px] font-medium text-nimbus-muted dark:text-nimbus-muted-dark">
              {getTimezoneLabel()}
            </span>
          )}
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView="dayGridMonth"
            headerToolbar={false}
            height={gridHeight}
            firstDay={1}
            dayMaxEvents={3}
            nowIndicator
            editable
            selectable
            select={handleSelect}
            dateClick={handleDateClick}
            eventClick={handleEventClick}
            eventDrop={handleEventChange}
            eventResize={handleEventChange}
            events={fcEvents}
            eventContent={renderEventContent}
            datesSet={arg => setTitle(arg.view.title)}
          />
        </div>
      </div>

      <EventModal
        open={showEventModal}
        onClose={() => setShowEventModal(false)}
        editingEvent={editingEvent}
        prefill={prefill}
      />

      {viewingDerived && (
        <DerivedEntryModal entry={viewingDerived} onClose={() => setViewingDerived(null)} />
      )}
    </div>
  )
}

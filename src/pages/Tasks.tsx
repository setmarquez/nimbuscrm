import { useState } from 'react'
import { parseISO, startOfDay, isToday, isThisWeek, format } from 'date-fns'
import { Plus, Trash2, CheckSquare, Search, List, LayoutGrid, Menu } from 'lucide-react'
import { useTaskStore } from '@/store/taskStore'
import { useDealStore } from '@/store/dealStore'
import { useCustomerStore } from '@/store/customerStore'
import { useAccountStore } from '@/store/accountStore'
import { useCurrency } from '@/utils/useCurrency'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { TasksKanban } from '@/components/tasks/TasksKanban'
import { CALENDAR_EVENT_PRIORITIES, OPEN_STAGES } from '@/types'
import type { CalendarEventPriority, Task } from '@/types'
import { PRIORITY_DOT_HEX } from '@/utils/calendarUtils'
import { getOwnerInitials, getOwnerGradient } from '@/utils/dealUtils'

const selectCls = 'w-full rounded-lg border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

type Bucket = 'overdue' | 'today' | 'week' | 'later' | 'nodate'

function getBucket(task: Task, now: Date): Bucket {
  if (!task.dueDate) return 'nodate'
  const d = parseISO(task.dueDate)
  if (d < startOfDay(now)) return 'overdue'
  if (isToday(d)) return 'today'
  if (isThisWeek(d, { weekStartsOn: 1 })) return 'week'
  return 'later'
}

function dueLabel(task: Task, bucket: Bucket): string {
  if (!task.dueDate) return ''
  const d = parseISO(task.dueDate)
  if (bucket === 'today') return format(d, 'HH:mm')
  if (bucket === 'week') return format(d, 'EEE')
  return format(d, 'MMM dd')
}

function NewTaskModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addTask } = useTaskStore()
  const deals = useDealStore(s => s.deals)
  const customers = useCustomerStore(s => s.customers)
  const [form, setForm] = useState({ title: '', dueDate: '', priority: 'medium' as CalendarEventPriority, dealId: '', customerId: '' })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  const openDeals = deals.filter(d => OPEN_STAGES.includes(d.stage))

  const reset = () => setForm({ title: '', dueDate: '', priority: 'medium', dealId: '', customerId: '' })
  const handleClose = () => { reset(); onClose() }

  const handleSave = () => {
    if (!form.title) return
    const deal = deals.find(d => d.id === form.dealId)
    const customer = customers.find(c => c.id === form.customerId)
    addTask({
      title: form.title,
      dueDate: form.dueDate ? new Date(form.dueDate).toISOString() : undefined,
      priority: form.priority,
      relatedDealId: deal?.id,
      relatedDealTitle: deal?.title,
      relatedCustomerId: customer?.id,
      relatedCustomerName: customer?.company,
    })
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title="New task">
      <div className="space-y-4">
        <Input label="Title *" value={form.title} onChange={e => set('title', e.target.value)} placeholder="Follow up on proposal" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Due Date" type="datetime-local" value={form.dueDate} onChange={e => set('dueDate', e.target.value)} />
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Priority</label>
            <select value={form.priority} onChange={e => set('priority', e.target.value as CalendarEventPriority)} className={`mt-1 ${selectCls}`}>
              {CALENDAR_EVENT_PRIORITIES.map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
            </select>
          </div>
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
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Company (optional)</label>
            <select value={form.customerId} onChange={e => set('customerId', e.target.value)} className={`mt-1 ${selectCls}`}>
              <option value="">None</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.company}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!form.title}>Create task</Button>
        </div>
      </div>
    </Modal>
  )
}

interface SectionDef {
  key: Bucket | 'completed'
  label: string
  dot: string
  labelClass?: string
  tasks: Task[]
}

export function Tasks({ onMenuClick }: { onMenuClick: () => void }) {
  const { tasks, deleteTask, toggleComplete } = useTaskStore()
  const deals = useDealStore(s => s.deals)
  const { settings } = useAccountStore()
  const fmt = useCurrency()
  const [search, setSearch] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [view, setView] = useState<'list' | 'board'>('list')

  const accountHolderName = `${settings.firstName} ${settings.lastName}`.trim() || 'Unassigned'

  const ownerFor = (t: Task): string => {
    if (t.relatedDealId) {
      const deal = deals.find(d => d.id === t.relatedDealId)
      if (deal) return deal.ownerName
    }
    return accountHolderName
  }

  const subtitleFor = (t: Task): string => {
    if (t.relatedDealId) {
      const deal = deals.find(d => d.id === t.relatedDealId)
      if (deal) return `${deal.title} · ${fmt(deal.value)}`
    }
    if (t.relatedDealTitle) return t.relatedDealTitle
    if (t.relatedCustomerName) return t.relatedCustomerName
    return ''
  }

  const filtered = tasks.filter(t => t.title.toLowerCase().includes(search.toLowerCase()))
  const openTasks = filtered.filter(t => !t.completed)
  const completedTasks = filtered.filter(t => t.completed)
  const overdueCount = openTasks.filter(t => t.dueDate && parseISO(t.dueDate) < startOfDay(new Date())).length

  const now = new Date()
  const buckets: Record<Bucket, Task[]> = { overdue: [], today: [], week: [], later: [], nodate: [] }
  for (const t of openTasks) buckets[getBucket(t, now)].push(t)
  for (const key of Object.keys(buckets) as Bucket[]) {
    buckets[key].sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
  }

  const allSections: SectionDef[] = [
    { key: 'overdue', label: 'Overdue', dot: '#c9503a', labelClass: 'text-nimbus-danger', tasks: buckets.overdue },
    { key: 'today', label: 'Today', dot: '#ff5a1f', tasks: buckets.today },
    { key: 'week', label: 'This week', dot: '#9aa0aa', tasks: buckets.week },
    { key: 'later', label: 'Later', dot: '#9aa0aa', tasks: buckets.later },
    { key: 'nodate', label: 'No due date', dot: '#9aa0aa', tasks: buckets.nodate },
    { key: 'completed', label: 'Completed', dot: '#3aae6a', tasks: completedTasks },
  ]
  const sections = allSections.filter(s => s.tasks.length > 0)

  return (
    <div className="flex flex-col h-full bg-nimbus-page dark:bg-nimbus-page-dark">
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {/* Page header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <button onClick={onMenuClick} className="rounded-lg p-1.5 mt-1 text-nimbus-muted dark:text-nimbus-muted-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark lg:hidden transition-colors">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">Tasks</h2>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">
                {openTasks.length} open{overdueCount > 0 ? ` · ${overdueCount} overdue` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-nimbus-muted dark:text-nimbus-muted-dark" />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search tasks"
                className="w-44 sm:w-56 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark pl-9 pr-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none placeholder-nimbus-muted dark:placeholder-nimbus-muted-dark"
              />
            </div>
            <div className="flex gap-1 bg-nimbus-track dark:bg-nimbus-track-dark rounded-xl p-1">
              <button
                onClick={() => setView('list')}
                title="List view"
                className={`h-7 w-7 flex items-center justify-center rounded-lg transition-colors ${view === 'list' ? 'bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark' : 'text-nimbus-muted dark:text-nimbus-muted-dark'}`}
              >
                <List size={15} />
              </button>
              <button
                onClick={() => setView('board')}
                title="Board view"
                className={`h-7 w-7 flex items-center justify-center rounded-lg transition-colors ${view === 'board' ? 'bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark' : 'text-nimbus-muted dark:text-nimbus-muted-dark'}`}
              >
                <LayoutGrid size={15} />
              </button>
            </div>
            <Button size="sm" onClick={() => setShowNew(true)}>
              <Plus size={14} /> New task
            </Button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-12 text-center">
            <CheckSquare className="h-8 w-8 text-nimbus-icon dark:text-nimbus-icon-dark mx-auto mb-2" />
            <p className="text-nimbus-muted dark:text-nimbus-muted-dark">No tasks yet</p>
          </div>
        ) : view === 'board' ? (
          <TasksKanban tasks={openTasks} ownerFor={ownerFor} subtitleFor={subtitleFor} />
        ) : (
          <div className="space-y-4">
            {sections.map(section => (
              <div key={section.key} className="rounded-xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark overflow-hidden shrink-0">
                <div className="flex items-center gap-2 px-4 py-3 bg-nimbus-header dark:bg-nimbus-header-dark border-b border-nimbus-border dark:border-nimbus-border-dark">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: section.dot }} />
                  <span className={`text-sm font-semibold ${section.labelClass ?? 'text-nimbus-primary dark:text-nimbus-primary-dark'}`}>{section.label}</span>
                  <span className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark">{section.tasks.length}</span>
                </div>
                <ul className="divide-y divide-nimbus-border dark:divide-nimbus-border-dark">
                  {section.tasks.map(t => {
                    const bucket = section.key === 'completed' ? getBucket(t, now) : (section.key as Bucket)
                    const label = dueLabel(t, bucket)
                    const owner = ownerFor(t)
                    const subtitle = subtitleFor(t)
                    return (
                      <li key={t.id} className={`flex items-center gap-3 px-4 py-3 group ${t.completed ? 'opacity-50' : ''}`}>
                        <input
                          type="checkbox" checked={t.completed} onChange={() => toggleComplete(t.id)}
                          className="rounded border-nimbus-border dark:border-nimbus-border-dark text-nimbus-accent focus:ring-nimbus-accent shrink-0"
                        />
                        <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: PRIORITY_DOT_HEX[t.priority] }} />
                        <div className="min-w-0 flex-1">
                          <p className={`text-sm font-medium text-nimbus-primary dark:text-nimbus-primary-dark truncate ${t.completed ? 'line-through' : ''}`}>{t.title}</p>
                          {subtitle && <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark truncate">{subtitle}</p>}
                        </div>
                        {label && (
                          <span className={`text-xs font-mono shrink-0 whitespace-nowrap ${section.key === 'overdue' ? 'text-nimbus-danger font-semibold' : 'text-nimbus-muted dark:text-nimbus-muted-dark'}`}>
                            {label}
                          </span>
                        )}
                        <div
                          className="h-6 w-6 rounded-full flex items-center justify-center text-white text-[9px] font-semibold shrink-0"
                          style={{ background: getOwnerGradient(owner) }}
                          title={owner}
                        >
                          {getOwnerInitials(owner)}
                        </div>
                        <button
                          onClick={() => deleteTask(t.id)}
                          className="text-nimbus-icon dark:text-nimbus-icon-dark hover:text-nimbus-danger transition-colors shrink-0 opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={15} />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      <NewTaskModal open={showNew} onClose={() => setShowNew(false)} />
    </div>
  )
}

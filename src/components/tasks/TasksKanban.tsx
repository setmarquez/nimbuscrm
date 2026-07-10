import { useState } from 'react'
import { parseISO, isPast } from 'date-fns'
import { AlertCircle } from 'lucide-react'
import { useTaskStore } from '@/store/taskStore'
import { CALENDAR_EVENT_PRIORITIES } from '@/types'
import type { Task, CalendarEventPriority } from '@/types'
import { PRIORITY_DOT_HEX } from '@/utils/calendarUtils'
import { getOwnerInitials, getOwnerGradient } from '@/utils/dealUtils'
import { formatDateShort } from '@/utils/formatters'

const PRIORITY_LABELS: Record<CalendarEventPriority, string> = {
  urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low',
}

interface TasksKanbanProps {
  tasks: Task[]
  ownerFor: (t: Task) => string
  subtitleFor: (t: Task) => string
}

function TaskCard({ task, onDragStart, ownerFor, subtitleFor }: {
  task: Task
  onDragStart: (e: React.DragEvent, id: string) => void
  ownerFor: (t: Task) => string
  subtitleFor: (t: Task) => string
}) {
  const { toggleComplete } = useTaskStore()
  const owner = ownerFor(task)
  const subtitle = subtitleFor(task)
  const overdue = task.dueDate && !task.completed && isPast(parseISO(task.dueDate))

  return (
    <div
      draggable
      onDragStart={e => onDragStart(e, task.id)}
      className="rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark p-3 space-y-2 cursor-grab active:cursor-grabbing hover:border-nimbus-accent/40 transition-colors"
    >
      <div className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={task.completed}
          onClick={e => e.stopPropagation()}
          onChange={() => toggleComplete(task.id)}
          className="mt-0.5 rounded border-nimbus-border dark:border-nimbus-border-dark text-nimbus-accent focus:ring-nimbus-accent shrink-0"
        />
        <p className={`font-medium text-[13px] text-nimbus-primary dark:text-nimbus-primary-dark line-clamp-2 ${task.completed ? 'line-through opacity-50' : ''}`}>{task.title}</p>
      </div>
      {subtitle && <p className="text-[11.5px] text-nimbus-muted dark:text-nimbus-muted-dark truncate">{subtitle}</p>}
      <div className="flex items-center justify-between">
        <span className={`inline-flex items-center gap-1 text-[11px] ${overdue ? 'text-nimbus-danger font-semibold' : 'text-nimbus-muted dark:text-nimbus-muted-dark'}`}>
          {overdue && <AlertCircle size={11} />}
          {task.dueDate ? formatDateShort(task.dueDate) : 'No due date'}
        </span>
        <div
          className="h-[22px] w-[22px] rounded-full flex items-center justify-center text-white text-[9px] font-semibold shrink-0"
          style={{ background: getOwnerGradient(owner) }}
          title={owner}
        >
          {getOwnerInitials(owner)}
        </div>
      </div>
    </div>
  )
}

export function TasksKanban({ tasks, ownerFor, subtitleFor }: TasksKanbanProps) {
  const { updateTask } = useTaskStore()
  const [dragOverCol, setDragOverCol] = useState<CalendarEventPriority | null>(null)

  const onDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id)
  }

  const onDrop = (e: React.DragEvent, priority: CalendarEventPriority) => {
    e.preventDefault()
    setDragOverCol(null)
    const id = e.dataTransfer.getData('text/plain')
    if (id) updateTask(id, { priority })
  }

  return (
    <div className="flex-1 overflow-x-auto">
      <div className="flex gap-4 h-full min-w-max px-1 pb-2">
        {CALENDAR_EVENT_PRIORITIES.map(priority => {
          const colTasks = tasks.filter(t => t.priority === priority)
          const color = PRIORITY_DOT_HEX[priority]
          return (
            <div
              key={priority}
              onDragOver={e => { e.preventDefault(); setDragOverCol(priority) }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={e => onDrop(e, priority)}
              className={`w-72 shrink-0 rounded-xl border p-3 flex flex-col gap-3 transition-colors ${
                dragOverCol === priority
                  ? 'border-nimbus-accent bg-nimbus-accent/5'
                  : 'border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-header dark:bg-nimbus-header-dark'
              }`}
            >
              <div className="flex items-center gap-2 px-1">
                <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <p className="text-sm font-semibold text-nimbus-primary dark:text-nimbus-primary-dark">{PRIORITY_LABELS[priority]}</p>
                <span className="ml-auto text-[11px] font-mono text-nimbus-muted dark:text-nimbus-muted-dark">{colTasks.length}</span>
              </div>
              <div className="flex flex-col gap-2 overflow-y-auto min-h-[80px]">
                {colTasks.map(task => (
                  <TaskCard key={task.id} task={task} onDragStart={onDragStart} ownerFor={ownerFor} subtitleFor={subtitleFor} />
                ))}
                {colTasks.length === 0 && (
                  <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark text-center py-6">No tasks</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

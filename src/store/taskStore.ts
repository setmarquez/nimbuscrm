import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import type { Task, CalendarEventPriority } from '@/types'
import { buildSeedTasks, buildSeedDeals, seedCustomers } from './seedData'

export interface TaskInput {
  title: string
  dueDate?: string
  priority: CalendarEventPriority
  relatedDealId?: string
  relatedDealTitle?: string
  relatedCustomerId?: string
  relatedCustomerName?: string
}

interface TaskStore {
  tasks: Task[]
  addTask: (input: TaskInput) => Task
  updateTask: (id: string, patch: Partial<TaskInput>) => void
  deleteTask: (id: string) => void
  toggleComplete: (id: string) => void
}

export const useTaskStore = create<TaskStore>()(
  persist(
    (set) => ({
      tasks: buildSeedTasks(seedCustomers, buildSeedDeals(seedCustomers)),
      addTask: (input) => {
        const newTask: Task = {
          ...input,
          id: uuid(),
          completed: false,
          createdAt: new Date().toISOString(),
        }
        set(s => ({ tasks: [...s.tasks, newTask] }))
        return newTask
      },
      updateTask: (id, patch) => set(s => ({
        tasks: s.tasks.map(t => t.id === id ? { ...t, ...patch } : t)
      })),
      deleteTask: (id) => set(s => ({ tasks: s.tasks.filter(t => t.id !== id) })),
      toggleComplete: (id) => set(s => ({
        tasks: s.tasks.map(t => t.id === id ? { ...t, completed: !t.completed } : t)
      })),
    }),
    { name: 'sm_tasks' }
  )
)

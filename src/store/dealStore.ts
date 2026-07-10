import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import type { Deal, DealStage, DealSource } from '@/types'
import { buildSeedDeals, seedCustomers } from './seedData'
import { useAccountStore } from './accountStore'

export interface DealInput {
  title: string
  customerId: string
  customerName: string
  contactId?: string
  contactName?: string
  value: number
  stage?: DealStage
  probability?: number
  source: DealSource
  expectedCloseDate?: string
  ownerName?: string
  productProposed?: string
}

function defaultOwnerName(): string {
  const { firstName, lastName } = useAccountStore.getState().settings
  const name = `${firstName} ${lastName}`.trim()
  return name || 'Unassigned'
}

interface DealStore {
  deals: Deal[]
  addDeal: (input: DealInput) => Deal
  updateDeal: (id: string, patch: Partial<DealInput>) => void
  deleteDeal: (id: string) => void
  moveStage: (id: string, stage: DealStage) => void
  setDisqualified: (id: string, disqualified: boolean) => void
  addNote: (dealId: string, body: string) => void
  deleteNote: (dealId: string, noteId: string) => void
}

export const useDealStore = create<DealStore>()(
  persist(
    (set) => ({
      deals: buildSeedDeals(seedCustomers),
      addDeal: (input) => {
        const now = new Date().toISOString()
        const newDeal: Deal = {
          ...input,
          id: uuid(),
          stage: input.stage ?? 'lead',
          createdAt: now,
          lastActivityAt: now,
          disqualified: false,
          ownerName: input.ownerName || defaultOwnerName(),
          notes: [],
        }
        set(s => ({ deals: [...s.deals, newDeal] }))
        return newDeal
      },
      updateDeal: (id, patch) => set(s => ({
        deals: s.deals.map(d => d.id === id
          ? { ...d, ...patch, lastActivityAt: new Date().toISOString() }
          : d)
      })),
      deleteDeal: (id) => set(s => ({ deals: s.deals.filter(d => d.id !== id) })),
      moveStage: (id, stage) => set(s => ({
        deals: s.deals.map(d => d.id === id
          ? { ...d, stage, lastActivityAt: new Date().toISOString() }
          : d)
      })),
      setDisqualified: (id, disqualified) => set(s => ({
        deals: s.deals.map(d => d.id === id
          ? { ...d, disqualified, lastActivityAt: new Date().toISOString() }
          : d)
      })),
      addNote: (dealId, body) => set(s => ({
        deals: s.deals.map(d => d.id === dealId
          ? { ...d, notes: [...d.notes, { id: uuid(), date: new Date().toISOString(), body }], lastActivityAt: new Date().toISOString() }
          : d)
      })),
      deleteNote: (dealId, noteId) => set(s => ({
        deals: s.deals.map(d => d.id === dealId
          ? { ...d, notes: d.notes.filter(n => n.id !== noteId) }
          : d)
      })),
    }),
    {
      name: 'sm_deals',
      version: 1,
      migrate: (persisted) => {
        const state = persisted as DealStore
        state.deals = state.deals.map(d => ({ ...d, ownerName: d.ownerName || defaultOwnerName() }))
        return state
      },
    }
  )
)

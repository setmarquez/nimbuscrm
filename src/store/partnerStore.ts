import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import type { Partner, PartnerType, PartnerTier, ContinentRegion, Contact } from '@/types'
import { seedPartners } from './seedData'

export interface PartnerInput {
  name: string
  type: PartnerType
  specialization?: string
  country?: string
  region?: ContinentRegion
  website?: string
  tier?: PartnerTier
  primaryContact?: { name: string; role: string; email: string }
}

interface PartnerStore {
  partners: Partner[]
  addPartner: (input: PartnerInput) => Partner
  updatePartner: (id: string, patch: Partial<Omit<PartnerInput, 'primaryContact'>>) => void
  deletePartner: (id: string) => void
  addNote: (partnerId: string, body: string) => void
  deleteNote: (partnerId: string, noteId: string) => void
  addContact: (partnerId: string, contact: Omit<Contact, 'id'>) => Contact
  updateContact: (partnerId: string, contactId: string, contact: Partial<Contact>) => void
  deleteContact: (partnerId: string, contactId: string) => void
}

export const usePartnerStore = create<PartnerStore>()(
  persist(
    (set) => ({
      partners: seedPartners,
      addPartner: (input) => {
        const { primaryContact, ...rest } = input
        const contacts: Contact[] = primaryContact?.name
          ? [{ id: uuid(), name: primaryContact.name, role: primaryContact.role, email: primaryContact.email, phone: '' }]
          : []
        const newPartner: Partner = {
          ...rest,
          id: uuid(),
          contacts,
          notes: [],
          createdAt: new Date().toISOString(),
        }
        set(s => ({ partners: [...s.partners, newPartner] }))
        return newPartner
      },
      updatePartner: (id, patch) => set(s => ({
        partners: s.partners.map(p => p.id === id ? { ...p, ...patch } : p)
      })),
      deletePartner: (id) => set(s => ({ partners: s.partners.filter(p => p.id !== id) })),
      addNote: (partnerId, body) => set(s => ({
        partners: s.partners.map(p => p.id === partnerId
          ? { ...p, notes: [...p.notes, { id: uuid(), date: new Date().toISOString(), body }] }
          : p)
      })),
      deleteNote: (partnerId, noteId) => set(s => ({
        partners: s.partners.map(p => p.id === partnerId
          ? { ...p, notes: p.notes.filter(n => n.id !== noteId) }
          : p)
      })),
      addContact: (partnerId, contact) => {
        const newContact: Contact = { ...contact, id: uuid() }
        set(s => ({
          partners: s.partners.map(p => p.id === partnerId
            ? { ...p, contacts: [...p.contacts, newContact] }
            : p)
        }))
        return newContact
      },
      updateContact: (partnerId, contactId, contact) => set(s => ({
        partners: s.partners.map(p => p.id === partnerId
          ? { ...p, contacts: p.contacts.map(c => c.id === contactId ? { ...c, ...contact } : c) }
          : p)
      })),
      deleteContact: (partnerId, contactId) => set(s => ({
        partners: s.partners.map(p => p.id === partnerId
          ? { ...p, contacts: p.contacts.filter(c => c.id !== contactId) }
          : p)
      })),
    }),
    { name: 'sm_partners' }
  )
)

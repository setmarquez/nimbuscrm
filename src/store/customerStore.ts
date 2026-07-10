import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import type { Customer, Note, Contact } from '@/types'
import { seedCustomers } from './seedData'
import { useAccountStore } from './accountStore'

function defaultOwnerName(): string {
  const { firstName, lastName } = useAccountStore.getState().settings
  const name = `${firstName} ${lastName}`.trim()
  return name || 'Unassigned'
}

interface CustomerStore {
  customers: Customer[]
  addCustomer: (c: Omit<Customer, 'id' | 'createdAt' | 'notes' | 'contacts'>) => Customer
  addCustomers: (rows: Omit<Customer, 'id' | 'createdAt' | 'notes' | 'contacts'>[]) => Customer[]
  updateCustomer: (id: string, c: Partial<Customer>) => void
  deleteCustomer: (id: string) => void
  addNote: (customerId: string, body: string) => void
  deleteNote: (customerId: string, noteId: string) => void
  addContact: (customerId: string, contact: Omit<Contact, 'id'>) => Contact
  updateContact: (customerId: string, contactId: string, contact: Partial<Contact>) => void
  deleteContact: (customerId: string, contactId: string) => void
}

export const useCustomerStore = create<CustomerStore>()(
  persist(
    (set) => ({
      customers: seedCustomers,
      addCustomer: (c) => {
        const newCustomer: Customer = { ownerName: defaultOwnerName(), ...c, id: uuid(), createdAt: new Date().toISOString(), notes: [], contacts: [] }
        set(s => ({ customers: [...s.customers, newCustomer] }))
        return newCustomer
      },
      addCustomers: (rows) => {
        const now = new Date().toISOString()
        const newCustomers: Customer[] = rows.map(r => ({ ownerName: defaultOwnerName(), ...r, id: uuid(), createdAt: now, notes: [], contacts: [] }))
        set(s => ({ customers: [...s.customers, ...newCustomers] }))
        return newCustomers
      },
      updateCustomer: (id, c) => set(s => ({ customers: s.customers.map(x => x.id === id ? { ...x, ...c } : x) })),
      deleteCustomer: (id) => set(s => ({ customers: s.customers.filter(x => x.id !== id) })),
      addNote: (customerId, body) => set(s => ({
        customers: s.customers.map(c => c.id === customerId
          ? { ...c, notes: [...c.notes, { id: uuid(), date: new Date().toISOString(), body }] }
          : c)
      })),
      deleteNote: (customerId, noteId) => set(s => ({
        customers: s.customers.map(c => c.id === customerId
          ? { ...c, notes: c.notes.filter(n => n.id !== noteId) }
          : c)
      })),
      addContact: (customerId, contact) => {
        const newContact: Contact = { ...contact, id: uuid() }
        set(s => ({
          customers: s.customers.map(c => c.id === customerId
            ? { ...c, contacts: [...c.contacts, newContact] }
            : c)
        }))
        return newContact
      },
      updateContact: (customerId, contactId, contact) => set(s => ({
        customers: s.customers.map(c => c.id === customerId
          ? { ...c, contacts: c.contacts.map(ct => ct.id === contactId ? { ...ct, ...contact } : ct) }
          : c)
      })),
      deleteContact: (customerId, contactId) => set(s => ({
        customers: s.customers.map(c => c.id === customerId
          ? { ...c, contacts: c.contacts.filter(ct => ct.id !== contactId) }
          : c)
      })),
    }),
    { name: 'sm_customers' }
  )
)

import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import type { Sale, LineItem, PaymentStatus } from '@/types'
import { seedProducts, seedCustomers, buildSeedSales } from './seedData'

interface SaleInput {
  customerId: string
  customerName: string
  lineItems: LineItem[]
  notes: string
  date?: string
  paymentStatus?: PaymentStatus
}

interface SalesStore {
  sales: Sale[]
  addSale: (input: SaleInput) => void
  updateSale: (id: string, input: Partial<SaleInput>) => void
  deleteSale: (id: string) => void
  setPaymentStatus: (id: string, status: PaymentStatus) => void
}

const seedSales = buildSeedSales(seedProducts, seedCustomers)

export const useSalesStore = create<SalesStore>()(
  persist(
    (set) => ({
      sales: seedSales,
      addSale: (input) => {
        const total = input.lineItems.reduce((sum, li) => sum + li.qty * li.unitPrice, 0)
        const sale: Sale = {
          id: uuid(),
          date: input.date ?? new Date().toISOString(),
          customerId: input.customerId,
          customerName: input.customerName,
          lineItems: input.lineItems,
          total,
          notes: input.notes,
          paymentStatus: input.paymentStatus ?? 'unpaid',
        }
        set(s => ({ sales: [sale, ...s.sales] }))
      },
      updateSale: (id, input) => set(s => ({
        sales: s.sales.map(sale => {
          if (sale.id !== id) return sale
          const lineItems = input.lineItems ?? sale.lineItems
          const total = lineItems.reduce((sum, li) => sum + li.qty * li.unitPrice, 0)
          return { ...sale, ...input, lineItems, total }
        })
      })),
      deleteSale: (id) => set(s => ({ sales: s.sales.filter(x => x.id !== id) })),
      setPaymentStatus: (id, status) => set(s => ({
        sales: s.sales.map(x => x.id === id ? { ...x, paymentStatus: status } : x)
      })),
    }),
    { name: 'sm_sales' }
  )
)

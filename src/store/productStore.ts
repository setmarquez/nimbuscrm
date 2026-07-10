import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'
import type { Product } from '@/types'
import { seedProducts } from './seedData'

const DEFAULT_CATEGORIES = ['Hardware', 'Software', 'Services', 'Accessories']

interface ProductStore {
  products: Product[]
  categories: string[]
  addProduct: (p: Omit<Product, 'id'>) => void
  updateProduct: (id: string, p: Partial<Product>) => void
  deleteProduct: (id: string) => void
  addCategory: (name: string) => void
  deleteCategory: (name: string) => void
}

export const useProductStore = create<ProductStore>()(
  persist(
    (set) => ({
      products: seedProducts,
      categories: DEFAULT_CATEGORIES,
      addProduct: (p) => set(s => ({ products: [...s.products, { ...p, id: uuid() }] })),
      updateProduct: (id, p) => set(s => ({ products: s.products.map(x => x.id === id ? { ...x, ...p } : x) })),
      deleteProduct: (id) => set(s => ({ products: s.products.filter(x => x.id !== id) })),
      addCategory: (name) => set(s => ({
        categories: s.categories.includes(name) ? s.categories : [...s.categories, name]
      })),
      deleteCategory: (name) => set(s => ({
        categories: s.categories.filter(c => c !== name)
      })),
    }),
    { name: 'sm_products' }
  )
)

import { useState } from 'react'
import { Plus, Pencil, Trash2, Search, Tag, X, Menu } from 'lucide-react'
import { useProductStore } from '@/store/productStore'
import { useCurrency } from '@/utils/useCurrency'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { formatPercent } from '@/utils/formatters'
import type { Product } from '@/types'

type BadgeColor = 'blue' | 'green' | 'yellow' | 'purple' | 'gray'
const categoryColors: Record<string, BadgeColor> = {
  Hardware: 'blue', Services: 'green', Accessories: 'yellow', Software: 'purple',
}

function CategoriesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { categories, addCategory, deleteCategory } = useProductStore()
  const [newName, setNewName] = useState('')

  const handleAdd = () => {
    const trimmed = newName.trim()
    if (!trimmed) return
    addCategory(trimmed)
    setNewName('')
  }

  return (
    <Modal open={open} onClose={onClose} title="Manage Categories" size="sm">
      <div className="space-y-4">
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleAdd() }}
            placeholder="New category name…"
            className="flex-1 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20 placeholder-gray-400 dark:placeholder-gray-500"
          />
          <Button size="sm" onClick={handleAdd} disabled={!newName.trim()}>
            <Plus size={14} /> Add
          </Button>
        </div>

        <ul className="space-y-2">
          {categories.map(cat => (
            <li key={cat} className="flex items-center justify-between rounded-lg border border-nimbus-border dark:border-nimbus-border-dark px-3 py-2.5">
              <div className="flex items-center gap-2">
                <Badge label={cat} color={categoryColors[cat] ?? 'gray'} />
              </div>
              <button
                onClick={() => deleteCategory(cat)}
                className="text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors"
                title="Delete category"
              >
                <X size={14} />
              </button>
            </li>
          ))}
          {categories.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-4">No categories yet</p>
          )}
        </ul>

        <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark">
          Deleting a category won't remove it from existing products.
        </p>
      </div>
    </Modal>
  )
}

function ProductModal({ open, onClose, existing }: { open: boolean; onClose: () => void; existing?: Product }) {
  const { addProduct, updateProduct, categories } = useProductStore()
  const [form, setForm] = useState<Omit<Product, 'id'>>({
    name: existing?.name ?? '', sku: existing?.sku ?? '', category: existing?.category ?? '',
    unitPrice: existing?.unitPrice ?? 0, cost: existing?.cost ?? 0, stock: existing?.stock ?? 0,
  })
  const set = (k: keyof typeof form, v: string | number) => setForm(f => ({ ...f, [k]: v }))

  const handleSave = () => {
    if (!form.name || !form.sku) return
    if (existing) updateProduct(existing.id, form)
    else addProduct(form)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={existing ? 'Edit Product' : 'Add Product'}>
      <div className="space-y-4">
        <Input label="Product Name" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Widget Pro" />
        <Input label="SKU" value={form.sku} onChange={e => set('sku', e.target.value)} placeholder="WGT-001" />
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Category</label>
          <select
            value={form.category}
            onChange={e => set('category', e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20"
          >
            <option value="">Select a category…</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Input label="Sale Price" type="number" min="0" step="0.01"
            value={form.unitPrice} onChange={e => set('unitPrice', parseFloat(e.target.value) || 0)} />
          <Input label="Cost" type="number" min="0" step="0.01"
            value={form.cost} onChange={e => set('cost', parseFloat(e.target.value) || 0)} />
          <Input label="Stock" type="number" min="0"
            value={form.stock} onChange={e => set('stock', parseInt(e.target.value) || 0)} />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!form.name || !form.sku}>
            {existing ? 'Save Changes' : 'Add Product'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export function Products({ onMenuClick }: { onMenuClick: () => void }) {
  const { products, deleteProduct, categories } = useProductStore()
  const fmt = useCurrency()
  const [search, setSearch] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [productModal, setProductModal] = useState<{ open: boolean; product?: Product }>({ open: false })
  const [catModal, setCatModal] = useState(false)

  const filtered = products
    .filter(p => p.name.toLowerCase().includes(search.toLowerCase()) || p.sku.toLowerCase().includes(search.toLowerCase()))
    .filter(p => !filterCategory || p.category === filterCategory)

  const margin = (p: Product) => p.unitPrice > 0 ? ((p.unitPrice - p.cost) / p.unitPrice) * 100 : 0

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
              <h2 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">Products</h2>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">Manage your product catalog, SKUs, pricing, and inventory.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCatModal(true)}>
              <Tag size={14} /> Categories
            </Button>
            <Button size="sm" onClick={() => setProductModal({ open: true })}>
              <Plus size={14} /> Add Product
            </Button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name or SKU…"
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark text-sm focus:border-nimbus-accent focus:outline-none placeholder-gray-400"
            />
          </div>
          <select
            value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
            className="rounded-xl border border-gray-200 dark:border-white/10 bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark overflow-hidden shrink-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-nimbus-header dark:bg-nimbus-header-dark border-b border-nimbus-border dark:border-nimbus-border-dark">
                <tr>
                  {['Product', 'SKU', 'Category', 'Price', 'Cost', 'Margin', 'Stock', ''].map((h, i) => (
                    <th key={i} className={`px-4 py-3 font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark text-xs uppercase tracking-wide ${i >= 3 && i <= 6 ? 'text-right' : 'text-left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} className="border-b border-gray-50 dark:border-white/5 hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{p.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-nimbus-secondary dark:text-nimbus-secondary-dark">{p.sku}</td>
                    <td className="px-4 py-3">
                      {p.category ? <Badge label={p.category} color={categoryColors[p.category] ?? 'gray'} /> : <span className="text-gray-400 text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-medium dark:text-gray-200">{fmt(p.unitPrice)}</td>
                    <td className="px-4 py-3 text-right text-nimbus-secondary dark:text-nimbus-secondary-dark">{fmt(p.cost)}</td>
                    <td className="px-4 py-3 text-right">
                      <span className={`font-medium ${margin(p) > 50 ? 'text-emerald-600 dark:text-emerald-400' : margin(p) > 25 ? 'text-amber-600 dark:text-amber-400' : 'text-red-500'}`}>
                        {formatPercent(margin(p))}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-700 dark:text-gray-300">{p.stock}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setProductModal({ open: true, product: p })} className="text-gray-400 dark:text-gray-600 hover:text-nimbus-accent dark:hover:text-nimbus-accent transition-colors">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => deleteProduct(p.id)} className="text-gray-400 dark:text-gray-600 hover:text-red-500 transition-colors">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400">No products found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <ProductModal open={productModal.open} onClose={() => setProductModal({ open: false })} existing={productModal.product} />
      <CategoriesModal open={catModal} onClose={() => setCatModal(false)} />
    </div>
  )
}

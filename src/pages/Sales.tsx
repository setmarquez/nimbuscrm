import { useState } from 'react'
import { Plus, Trash2, Download, X, CheckCircle2, Clock, AlertCircle, Menu } from 'lucide-react'
import { useSalesStore } from '@/store/salesStore'
import { useProductStore } from '@/store/productStore'
import { useCustomerStore } from '@/store/customerStore'
import { useAccountStore } from '@/store/accountStore'
import { useCurrency, useAxisCurrency } from '@/utils/useCurrency'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { formatDate } from '@/utils/formatters'
import { getPeriodRange, filterSalesByRange } from '@/utils/dateUtils'
import { getMonthlyBuckets, sumByBucket, niceMax } from '@/utils/chartUtils'
import {
  BarChart, Bar, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ReferenceLine,
} from 'recharts'
import { format } from 'date-fns'
import type { LineItem, Period, PaymentStatus } from '@/types'

const periods: { label: string; value: Period }[] = [
  { label: 'Today', value: 'daily' },
  { label: 'This Week', value: 'weekly' },
  { label: 'This Month', value: 'monthly' },
  { label: 'This Year', value: 'yearly' },
]

const STATUS_CONFIG: Record<PaymentStatus, {
  label: string
  icon: React.ElementType
  classes: string
  next: PaymentStatus
}> = {
  paid:    { label: 'Paid',    icon: CheckCircle2, classes: 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400', next: 'unpaid' },
  unpaid:  { label: 'Unpaid',  icon: AlertCircle,  classes: 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400',               next: 'partial' },
  partial: { label: 'Partial', icon: Clock,        classes: 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400',        next: 'paid' },
}

function StatusBadge({ status, onClick }: { status: PaymentStatus; onClick?: () => void }) {
  const { label, icon: Icon, classes } = STATUS_CONFIG[status]
  return (
    <button
      onClick={onClick}
      title="Click to change status"
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-opacity hover:opacity-80 ${classes} ${onClick ? 'cursor-pointer' : 'cursor-default'}`}
    >
      <Icon size={11} />
      {label}
    </button>
  )
}

function SummaryCard({ label, value, icon: Icon, colorClass }: {
  label: string; value: string; icon: React.ElementType; colorClass: string
}) {
  return (
    <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-4 flex items-center gap-4">
      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${colorClass}`}>
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark">{label}</p>
        <p className="text-lg font-bold text-nimbus-primary dark:text-nimbus-primary-dark truncate">{value}</p>
      </div>
    </div>
  )
}

function NewSaleModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addSale } = useSalesStore()
  const products = useProductStore(s => s.products)
  const customers = useCustomerStore(s => s.customers)
  const fmt = useCurrency()

  const [customerId, setCustomerId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('unpaid')
  const [lineItems, setLineItems] = useState<LineItem[]>([])
  const [productId, setProductId] = useState('')
  const [qty, setQty] = useState(1)

  const selectedCustomer = customers.find(c => c.id === customerId)

  const addLineItem = () => {
    const product = products.find(p => p.id === productId)
    if (!product || qty < 1) return
    setLineItems(prev => {
      const existing = prev.find(li => li.productId === productId)
      if (existing) return prev.map(li => li.productId === productId ? { ...li, qty: li.qty + qty } : li)
      return [...prev, { productId: product.id, productName: product.name, sku: product.sku, qty, unitPrice: product.unitPrice }]
    })
    setProductId('')
    setQty(1)
  }

  const total = lineItems.reduce((sum, li) => sum + li.qty * li.unitPrice, 0)

  const handleSubmit = () => {
    if (!customerId || lineItems.length === 0) return
    addSale({
      customerId,
      customerName: selectedCustomer?.company || '',
      lineItems,
      notes,
      paymentStatus,
      date: new Date(date).toISOString(),
    })
    setCustomerId(''); setNotes(''); setLineItems([]); setProductId(''); setQty(1); setPaymentStatus('unpaid')
    onClose()
  }

  const selectCls = 'w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

  return (
    <Modal open={open} onClose={onClose} title="New Sale" size="lg">
      <div className="space-y-4">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Customer</label>
          <select value={customerId} onChange={e => setCustomerId(e.target.value)} className={`mt-1 ${selectCls}`}>
            <option value="">Select customer…</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.company}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input label="Date" type="date" value={date} onChange={e => setDate(e.target.value)} />
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Payment Status</label>
            <select value={paymentStatus} onChange={e => setPaymentStatus(e.target.value as PaymentStatus)} className={`mt-1 ${selectCls}`}>
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
              <option value="partial">Partial</option>
            </select>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-white/10 p-4 space-y-3 dark:bg-gray-800/40">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Line Items</p>
          <div className="flex gap-2">
            <select value={productId} onChange={e => setProductId(e.target.value)} className={`flex-1 ${selectCls}`}>
              <option value="">Select product…</option>
              {products.map(p => <option key={p.id} value={p.id}>{p.name} — {fmt(p.unitPrice)}</option>)}
            </select>
            <input
              type="number" min={1} value={qty}
              onChange={e => setQty(Number(e.target.value))}
              className="w-20 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm text-center focus:border-nimbus-accent focus:outline-none"
            />
            <Button variant="secondary" size="sm" onClick={addLineItem} disabled={!productId}>
              <Plus size={14} /> Add
            </Button>
          </div>

          {lineItems.length > 0 && (
            <table className="w-full text-sm mt-2">
              <thead>
                <tr className="border-b border-nimbus-border dark:border-nimbus-border-dark text-xs text-nimbus-secondary dark:text-nimbus-secondary-dark uppercase">
                  <th className="text-left pb-1">Product</th>
                  <th className="text-center pb-1">Qty</th>
                  <th className="text-right pb-1">Price</th>
                  <th className="pb-1"></th>
                </tr>
              </thead>
              <tbody>
                {lineItems.map(li => (
                  <tr key={li.productId} className="border-b border-gray-50 dark:border-white/5">
                    <td className="py-1.5 text-gray-800 dark:text-gray-200">{li.productName}</td>
                    <td className="py-1.5 text-center text-gray-600 dark:text-gray-400">{li.qty}</td>
                    <td className="py-1.5 text-right font-medium dark:text-white">{fmt(li.qty * li.unitPrice)}</td>
                    <td className="py-1.5 pl-2">
                      <button onClick={() => setLineItems(prev => prev.filter(x => x.productId !== li.productId))} className="text-gray-400 hover:text-red-500">
                        <X size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={2} className="pt-2 text-sm font-semibold text-gray-700 dark:text-gray-300">Total</td>
                  <td className="pt-2 text-right font-bold text-nimbus-primary dark:text-nimbus-primary-dark">{fmt(total)}</td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          )}
        </div>

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Notes</label>
          <textarea
            value={notes} onChange={e => setNotes(e.target.value)} rows={2}
            className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none"
            placeholder="Optional notes…"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!customerId || lineItems.length === 0}>
            Record Sale — {fmt(total)}
          </Button>
        </div>
      </div>
    </Modal>
  )
}

export function Sales({ onMenuClick }: { onMenuClick: () => void }) {
  const { sales, deleteSale, setPaymentStatus } = useSalesStore()
  const monthlyTarget = useAccountStore(s => s.settings.monthlyTarget)
  const fmt = useCurrency()
  const axisFmt = useAxisCurrency()
  const [period, setPeriod] = useState<Period>('monthly')
  const [showNew, setShowNew] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all'>('all')

  // Closed sales vs target — last 9 months
  const targetMonths = getMonthlyBuckets(9)
  const monthlyTotals = sumByBucket(sales, targetMonths, s => s.date, s => s.total)
  const targetChartData = targetMonths.map((m, i) => ({
    label: format(m.start, 'MMM'),
    total: monthlyTotals[i],
    isCurrent: i === targetMonths.length - 1,
  }))
  const targetChartMax = niceMax(Math.max(...monthlyTotals, monthlyTarget) * 1.15)
  const targetChartTicks = [0, targetChartMax / 4, targetChartMax / 2, (targetChartMax * 3) / 4, targetChartMax]

  const range = getPeriodRange(period)
  const periodSales = filterSalesByRange(sales, range.start, range.end)

  // Summary totals (always from the full period, not filtered by status)
  const paidTotal   = periodSales.filter(s => s.paymentStatus === 'paid').reduce((sum, s) => sum + s.total, 0)
  const unpaidTotal = periodSales.filter(s => s.paymentStatus === 'unpaid').reduce((sum, s) => sum + s.total, 0)
  const partialTotal = periodSales.filter(s => s.paymentStatus === 'partial').reduce((sum, s) => sum + s.total, 0)

  const filtered = periodSales
    .filter(s => statusFilter === 'all' || s.paymentStatus === statusFilter)
    .filter(s => s.customerName.toLowerCase().includes(search.toLowerCase()) || s.notes.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  const filteredTotal = filtered.reduce((sum, s) => sum + s.total, 0)

  const cycleStatus = (id: string, current: PaymentStatus) => {
    setPaymentStatus(id, STATUS_CONFIG[current].next)
  }

  const exportCSV = () => {
    const rows = [['Date', 'Customer', 'Items', 'Total', 'Status', 'Notes']]
    filtered.forEach(s => rows.push([
      formatDate(s.date), s.customerName,
      s.lineItems.map(li => `${li.qty}x ${li.productName}`).join('; '),
      s.total.toFixed(2), s.paymentStatus, s.notes,
    ]))
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a'); a.href = url; a.download = 'sales.csv'; a.click()
    URL.revokeObjectURL(url)
  }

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
              <h2 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">Sales</h2>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">Track and manage your sales transactions.</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={exportCSV}>
              <Download size={14} /> Export
            </Button>
            <Button size="sm" onClick={() => setShowNew(true)}>
              <Plus size={14} /> New Sale
            </Button>
          </div>
        </div>

        {/* Period toggle */}
        <div className="flex gap-1 bg-gray-100 dark:bg-white/5 rounded-xl p-1 w-fit">
          {periods.map(p => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${period === p.value ? 'bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark' : 'text-nimbus-secondary dark:text-nimbus-secondary-dark hover:text-gray-700 dark:hover:text-gray-300'}`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3">
          <SummaryCard
            label="Paid"
            value={fmt(paidTotal)}
            icon={CheckCircle2}
            colorClass="bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
          />
          <SummaryCard
            label="Unpaid"
            value={fmt(unpaidTotal)}
            icon={AlertCircle}
            colorClass="bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400"
          />
          <SummaryCard
            label="Partial"
            value={fmt(partialTotal)}
            icon={Clock}
            colorClass="bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400"
          />
        </div>

        {/* Closed sales vs target */}
        <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-5">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Closed Sales vs Target</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={targetChartData} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
              <defs>
                <pattern id="hatchCurrent" patternUnits="userSpaceOnUse" width="8" height="8" patternTransform="rotate(45)">
                  <rect width="8" height="8" fill="#ff5a1f" fillOpacity={0.55} />
                  <line x1="0" y1="0" x2="0" y2="8" stroke="#ff5a1f" strokeWidth="4" />
                </pattern>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(156,163,175,0.2)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
              <YAxis
                tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} tickFormatter={v => axisFmt(v)}
                domain={[0, targetChartMax]} ticks={targetChartTicks} width={56}
              />
              <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', fontSize: 12 }} />
              <ReferenceLine
                y={monthlyTarget}
                stroke="#9aa0aa"
                strokeDasharray="4 4"
                label={{ value: 'Target', position: 'insideBottomRight', fill: '#9aa0aa', fontSize: 10, fontWeight: 500 }}
              />
              <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                {targetChartData.map((d, i) => (
                  <Cell key={i} fill={d.isCurrent ? 'url(#hatchCurrent)' : d.total >= monthlyTarget ? '#3aae6a' : '#ff5a1f'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Search + status filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search customer or notes…"
            className="flex-1 rounded-xl border border-gray-200 dark:border-white/10 bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark px-4 py-2 text-sm focus:border-nimbus-accent focus:outline-none placeholder-gray-400 dark:placeholder-gray-500"
          />
          <div className="flex gap-1 bg-gray-100 dark:bg-white/5 rounded-xl p-1">
            {(['all', 'paid', 'unpaid', 'partial'] as const).map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${statusFilter === s ? 'bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark' : 'text-nimbus-secondary dark:text-nimbus-secondary-dark hover:text-gray-700 dark:hover:text-gray-300'}`}
              >
                {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark">{filtered.length} transactions</p>
          <p className="text-sm font-semibold text-nimbus-primary dark:text-nimbus-primary-dark">Total: {fmt(filteredTotal)}</p>
        </div>

        {/* Table */}
        <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-nimbus-header dark:bg-nimbus-header-dark border-b border-nimbus-border dark:border-nimbus-border-dark">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark text-xs uppercase tracking-wide">Date</th>
                  <th className="text-left px-4 py-3 font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark text-xs uppercase tracking-wide">Customer</th>
                  <th className="text-left px-4 py-3 font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark text-xs uppercase tracking-wide">Items</th>
                  <th className="text-left px-4 py-3 font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark text-xs uppercase tracking-wide">Status</th>
                  <th className="text-right px-4 py-3 font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark text-xs uppercase tracking-wide">Total</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(s => (
                  <tr key={s.id} className="border-b border-gray-50 dark:border-white/5 hover:bg-gray-50/50 dark:hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark whitespace-nowrap">{formatDate(s.date)}</td>
                    <td className="px-4 py-3 font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{s.customerName}</td>
                    <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark max-w-[220px] truncate">
                      {s.lineItems.map(li => `${li.qty}× ${li.productName}`).join(', ')}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        status={s.paymentStatus ?? 'unpaid'}
                        onClick={() => cycleStatus(s.id, s.paymentStatus ?? 'unpaid')}
                      />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-nimbus-primary dark:text-nimbus-primary-dark whitespace-nowrap">{fmt(s.total)}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => deleteSale(s.id)} className="text-gray-300 dark:text-gray-600 hover:text-red-500 transition-colors">
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-gray-400">No sales in this period</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <NewSaleModal open={showNew} onClose={() => setShowNew(false)} />
    </div>
  )
}

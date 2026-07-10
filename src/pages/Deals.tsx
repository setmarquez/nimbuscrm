import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import {
  Plus, Menu, Search, SlidersHorizontal,
  DollarSign, Target, TrendingUp, Layers,
  ArrowUpRight, ArrowDownRight,
} from 'lucide-react'
import { useDealStore } from '@/store/dealStore'
import { useCustomerStore } from '@/store/customerStore'
import { useCurrency } from '@/utils/useCurrency'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { DealsKanban } from '@/components/deals/DealsKanban'
import { DealsTableGrouped } from '@/components/deals/DealsTableGrouped'
import { formatDate } from '@/utils/formatters'
import { getPeriodRange } from '@/utils/dateUtils'
import { parseISO, isWithinInterval } from 'date-fns'
import { DEAL_STAGES, DEAL_SOURCES, OPEN_STAGES } from '@/types'
import type { Deal, DealStage, DealSource, DerivedDealStatus } from '@/types'
import { STAGE_LABELS, STATUS_LABELS, STAGE_COLOR_HEX, getDerivedStatus, getProbability, isStale, daysSinceActivity, getOwnerInitials, getOwnerGradient, formatOwnerShort } from '@/utils/dealUtils'
import { getWeeklyBuckets, sumByBucket, countByBucket, avgByBucket } from '@/utils/chartUtils'
import { Sparkline } from '@/components/charts/Sparkline'

const selectCls = 'w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

const STAGE_BADGE_COLOR: Record<DealStage, 'gray' | 'blue' | 'purple' | 'yellow' | 'green' | 'red'> = {
  lead: 'gray', qualified: 'blue', proposal: 'purple', negotiation: 'yellow', won: 'green', lost: 'red',
}
const STATUS_BADGE_COLOR: Record<DerivedDealStatus, 'green' | 'yellow' | 'purple' | 'gray'> = {
  active: 'green', inactive: 'yellow', won: 'purple', lost: 'gray',
}

function KpiCard({ label, value, icon: Icon, footer, children }: { label: string; value: string; icon: React.ElementType; footer?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-4 flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-nimbus-muted dark:text-nimbus-muted-dark">{label}</p>
        <div className="h-7 w-7 rounded-lg bg-nimbus-accent/10 flex items-center justify-center">
          <Icon className="h-3.5 w-3.5 text-nimbus-accent" size={14} />
        </div>
      </div>
      <p className="text-[26px] font-bold text-nimbus-primary dark:text-nimbus-primary-dark tracking-tight">{value}</p>
      {children}
      {footer}
    </div>
  )
}

function DeltaCaption({ pct, pointsLabel }: { pct: number; pointsLabel?: string }) {
  const positive = pct >= 0
  return (
    <p className={`text-xs font-medium flex items-center gap-1 ${positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>
      {positive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
      {pointsLabel ? `${Math.abs(pct).toFixed(1)} ${pointsLabel}` : `${Math.abs(pct).toFixed(1)}% vs last Q`}
    </p>
  )
}

function NewDealModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addDeal } = useDealStore()
  const { customers, addCustomer, addContact } = useCustomerStore()
  const [form, setForm] = useState({
    title: '', customerId: '', contactId: '', value: '', source: 'website' as DealSource,
    expectedCloseDate: '', stage: 'lead' as DealStage,
  })
  const [addingCustomer, setAddingCustomer] = useState(false)
  const [newCustomer, setNewCustomer] = useState({ company: '', name: '', email: '', phone: '' })

  const selectedCustomer = customers.find(c => c.id === form.customerId)
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  const reset = () => {
    setForm({ title: '', customerId: '', contactId: '', value: '', source: 'website', expectedCloseDate: '', stage: 'lead' })
    setAddingCustomer(false)
    setNewCustomer({ company: '', name: '', email: '', phone: '' })
  }

  const handleClose = () => { reset(); onClose() }

  const handleSave = () => {
    if (!form.title) return

    let customerId = form.customerId
    let customerName = selectedCustomer?.company ?? ''
    let contactId: string | undefined = form.contactId || undefined
    let contactName: string | undefined = selectedCustomer?.contacts.find(c => c.id === form.contactId)?.name

    if (addingCustomer) {
      if (!newCustomer.company) return
      const created = addCustomer({ company: newCustomer.company, name: newCustomer.name, email: newCustomer.email, phone: newCustomer.phone, address: '', tags: [] })
      customerId = created.id
      customerName = created.company
      contactId = undefined
      contactName = undefined
      if (newCustomer.name) {
        const createdContact = addContact(created.id, { name: newCustomer.name, role: '', email: newCustomer.email, phone: newCustomer.phone })
        contactId = createdContact.id
        contactName = createdContact.name
      }
    }

    if (!customerId) return

    addDeal({
      title: form.title,
      customerId,
      customerName,
      contactId,
      contactName,
      value: Number(form.value) || 0,
      stage: form.stage,
      source: form.source,
      expectedCloseDate: form.expectedCloseDate ? new Date(form.expectedCloseDate).toISOString() : undefined,
    })
    reset()
    onClose()
  }

  const canSave = Boolean(form.title && (addingCustomer ? newCustomer.company : form.customerId))

  return (
    <Modal open={open} onClose={handleClose} title="New Deal" size="lg">
      <div className="space-y-4">
        <Input label="Deal Title *" value={form.title} onChange={e => set('title', e.target.value)} placeholder="Widget Pro bulk order" />

        <div>
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Customer *</label>
            <button
              type="button"
              onClick={() => setAddingCustomer(a => !a)}
              className="text-xs font-medium text-nimbus-accent hover:underline"
            >
              {addingCustomer ? 'Choose existing customer' : '+ Add new customer'}
            </button>
          </div>

          {addingCustomer ? (
            <div className="mt-2 rounded-xl border border-nimbus-accent/30 bg-nimbus-accent/5 p-3 space-y-3">
              <Input label="Company *" value={newCustomer.company} onChange={e => setNewCustomer(f => ({ ...f, company: e.target.value }))} />
              <Input label="Contact Name" value={newCustomer.name} onChange={e => setNewCustomer(f => ({ ...f, name: e.target.value }))} />
              <div className="grid grid-cols-2 gap-2">
                <Input label="Email" value={newCustomer.email} onChange={e => setNewCustomer(f => ({ ...f, email: e.target.value }))} />
                <Input label="Phone" value={newCustomer.phone} onChange={e => setNewCustomer(f => ({ ...f, phone: e.target.value }))} />
              </div>
            </div>
          ) : (
            <>
              <select
                value={form.customerId}
                onChange={e => { set('customerId', e.target.value); set('contactId', '') }}
                className={`mt-1 ${selectCls}`}
              >
                <option value="">Select customer…</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.company}</option>)}
              </select>
              {selectedCustomer && selectedCustomer.contacts.length > 0 && (
                <select value={form.contactId} onChange={e => set('contactId', e.target.value)} className={`mt-2 ${selectCls}`}>
                  <option value="">No specific contact</option>
                  {selectedCustomer.contacts.map(c => <option key={c.id} value={c.id}>{c.name} — {c.role}</option>)}
                </select>
              )}
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input label="Value" type="number" min={0} value={form.value} onChange={e => set('value', e.target.value)} placeholder="0" />
          <Input label="Expected Close Date" type="date" value={form.expectedCloseDate} onChange={e => set('expectedCloseDate', e.target.value)} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Source</label>
            <select value={form.source} onChange={e => set('source', e.target.value)} className={`mt-1 ${selectCls}`}>
              {DEAL_SOURCES.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Stage</label>
            <select value={form.stage} onChange={e => set('stage', e.target.value)} className={`mt-1 ${selectCls}`}>
              {DEAL_STAGES.map(s => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
            </select>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-white/10">
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!canSave}>Add Deal</Button>
        </div>
      </div>
    </Modal>
  )
}

export function Deals({ onMenuClick }: { onMenuClick: () => void }) {
  const navigate = useNavigate()
  const { deals, deleteDeal } = useDealStore()
  const customers = useCustomerStore(s => s.customers)
  const fmt = useCurrency()
  const [searchParams] = useSearchParams()
  const viewParam = searchParams.get('view')
  const [view, setView] = useState<'kanban' | 'table'>('table')
  const [search, setSearch] = useState('')
  const [stageFilter, setStageFilter] = useState<DealStage | 'all'>('all')
  const [statusFilter, setStatusFilter] = useState<DerivedDealStatus | 'all'>('all')
  const [showNew, setShowNew] = useState(false)
  const [showFilter, setShowFilter] = useState(false)
  const filterActive = stageFilter !== 'all' || statusFilter !== 'all'

  const monthRange = getPeriodRange('monthly')

  const filtered = deals.filter(d => {
    if (stageFilter !== 'all' && d.stage !== stageFilter) return false
    if (statusFilter !== 'all' && getDerivedStatus(d) !== statusFilter) return false
    if (viewParam === 'open' && !OPEN_STAGES.includes(d.stage)) return false
    if (viewParam === 'closing' && !(d.expectedCloseDate && isWithinInterval(parseISO(d.expectedCloseDate), { start: monthRange.start, end: monthRange.end }))) return false
    if (viewParam === 'enterprise') {
      const customer = customers.find(c => c.id === d.customerId)
      if (!customer?.tags.includes('Enterprise')) return false
    }
    const q = search.toLowerCase()
    if (q && !(d.title.toLowerCase().includes(q) || d.customerName.toLowerCase().includes(q) || (d.contactName ?? '').toLowerCase().includes(q))) return false
    return true
  })

  const openDeals = deals.filter(d => OPEN_STAGES.includes(d.stage))
  const openValue = openDeals.reduce((s, d) => s + d.value, 0)

  const wonDeals = deals.filter(d => d.stage === 'won')
  const lostDeals = deals.filter(d => d.stage === 'lost')
  const winRate = wonDeals.length + lostDeals.length > 0
    ? (wonDeals.length / (wonDeals.length + lostDeals.length)) * 100
    : 0
  const avgDealSize = openDeals.length > 0 ? openValue / openDeals.length : 0
  const closingThisMonth = openDeals.filter(d =>
    d.expectedCloseDate && isWithinInterval(parseISO(d.expectedCloseDate), { start: monthRange.start, end: monthRange.end })
  ).length

  // Sparkline data — real weekly trends from actual deal records
  const weeks = getWeeklyBuckets(8)
  const pipelineValueTrend = sumByBucket(openDeals, weeks, d => d.createdAt, d => d.value)
  const avgDealSizeTrend = avgByBucket(openDeals, weeks, d => d.createdAt, d => d.value)
  const wonPerWeek = countByBucket(wonDeals, weeks, d => d.lastActivityAt)
  const lostPerWeek = countByBucket(lostDeals, weeks, d => d.lastActivityAt)
  const winRateTrend = weeks.map((_, i) => {
    const total = wonPerWeek[i] + lostPerWeek[i]
    return total > 0 ? (wonPerWeek[i] / total) * 100 : 0
  })
  const stageSegments = DEAL_STAGES.filter(s => OPEN_STAGES.includes(s)).map(stage => ({
    value: openDeals.filter(d => d.stage === stage).length,
    color: STAGE_COLOR_HEX[stage],
  }))

  const pctChange = (trend: number[]) => {
    const first = trend[0] || 0
    const last = trend[trend.length - 1] || 0
    return first > 0 ? ((last - first) / first) * 100 : 0
  }
  const pipelineValueDelta = pctChange(pipelineValueTrend)
  const avgDealSizeDelta = pctChange(avgDealSizeTrend)
  const winRateDelta = (winRateTrend[winRateTrend.length - 1] || 0) - (winRateTrend[0] || 0)

  return (
    <div className="flex flex-col h-full bg-nimbus-page dark:bg-nimbus-page-dark">
      <div className="flex-1 overflow-y-auto p-4 md:p-6 flex flex-col gap-4 min-h-0">
        {/* Page header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3">
            <button onClick={onMenuClick} className="rounded-lg p-1.5 mt-1 text-nimbus-muted dark:text-nimbus-muted-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark lg:hidden transition-colors">
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h2 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">Opportunities</h2>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">
                {openDeals.length} open deals · grouped by stage
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-nimbus-muted dark:text-nimbus-muted-dark" />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search deals"
                className="w-44 sm:w-56 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark pl-9 pr-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none placeholder-nimbus-muted dark:placeholder-nimbus-muted-dark"
              />
            </div>

            <div className="relative">
              <button
                onClick={() => setShowFilter(f => !f)}
                className="relative h-[38px] px-3.5 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-sm font-medium text-nimbus-primary dark:text-nimbus-primary-dark flex items-center gap-1.5 hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors"
              >
                <SlidersHorizontal size={14} /> Filter
                {filterActive && <span className="h-1.5 w-1.5 rounded-full bg-nimbus-accent" />}
              </button>
              {showFilter && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setShowFilter(false)} />
                  <div className="absolute right-0 top-11 z-20 w-56 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark shadow-lg p-3 space-y-3">
                    <div>
                      <label className="text-xs font-medium text-nimbus-muted dark:text-nimbus-muted-dark">Stage</label>
                      <select value={stageFilter} onChange={e => setStageFilter(e.target.value as DealStage | 'all')} className={`mt-1 ${selectCls}`}>
                        <option value="all">All Stages</option>
                        {DEAL_STAGES.map(s => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-nimbus-muted dark:text-nimbus-muted-dark">Status</label>
                      <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as DerivedDealStatus | 'all')} className={`mt-1 ${selectCls}`}>
                        <option value="all">All Status</option>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                        <option value="won">Won</option>
                        <option value="lost">Lost</option>
                      </select>
                    </div>
                    {filterActive && (
                      <button
                        onClick={() => { setStageFilter('all'); setStatusFilter('all') }}
                        className="text-xs font-medium text-nimbus-accent hover:underline"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            <Button size="sm" onClick={() => setShowNew(true)}>
              <Plus size={14} /> New Deal
            </Button>
          </div>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard label="Pipeline Value" value={fmt(openValue)} icon={DollarSign} footer={<DeltaCaption pct={pipelineValueDelta} />}>
            <Sparkline variant="line" data={pipelineValueTrend} color="#ff5a1f" height={30} />
          </KpiCard>
          <KpiCard label="Win Rate" value={`${winRate.toFixed(1)}%`} icon={Target} footer={<DeltaCaption pct={winRateDelta} pointsLabel="pts" />}>
            <Sparkline variant="bars" data={winRateTrend} color="#ff5a1f" height={30} />
          </KpiCard>
          <KpiCard label="Avg Deal Size" value={fmt(avgDealSize)} icon={TrendingUp} footer={<DeltaCaption pct={avgDealSizeDelta} />}>
            <Sparkline variant="line" data={avgDealSizeTrend} color="#e0a021" height={30} />
          </KpiCard>
          <KpiCard
            label="Deals in Progress" value={String(openDeals.length)} icon={Layers}
            footer={<p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark">across {OPEN_STAGES.length} stages</p>}
          >
            <Sparkline variant="segments" segments={stageSegments} />
          </KpiCard>
        </div>

        {/* Table / Board tabs */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex gap-1 bg-nimbus-track dark:bg-nimbus-track-dark rounded-xl p-1">
            <button
              onClick={() => setView('table')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${view === 'table' ? 'bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark shadow-sm' : 'text-nimbus-muted dark:text-nimbus-muted-dark'}`}
            >
              Table
            </button>
            <button
              onClick={() => setView('kanban')}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${view === 'kanban' ? 'bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark shadow-sm' : 'text-nimbus-muted dark:text-nimbus-muted-dark'}`}
            >
              Board
            </button>
          </div>
          <span className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark">{filtered.length} open deals · grouped by stage</span>
        </div>

        {view === 'kanban' ? (
          <DealsKanban deals={filtered} onSelect={d => navigate(`/deals/${d.id}`)} />
        ) : (
          <DealsTableGrouped deals={filtered} onSelect={d => navigate(`/deals/${d.id}`)} onDelete={deleteDeal} />
        )}
      </div>

      <NewDealModal open={showNew} onClose={() => setShowNew(false)} />
    </div>
  )
}

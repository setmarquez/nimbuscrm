import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Trash2, Menu, Ban, StickyNote, Building2, User, Mail, Calendar } from 'lucide-react'
import { useDealStore } from '@/store/dealStore'
import { useCustomerStore } from '@/store/customerStore'
import { useProductStore } from '@/store/productStore'
import { useAccountStore } from '@/store/accountStore'
import { useCurrency } from '@/utils/useCurrency'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { getCountryFlag } from '@/utils/countryFlags'
import { formatDate, formatRelativeShort } from '@/utils/formatters'
import {
  STAGE_LABELS, STATUS_LABELS, STAGE_COLOR_HEX, getDerivedStatus, getProbability,
  isStale, daysSinceActivity, getOwnerInitials, getOwnerGradient, formatOwnerShort,
} from '@/utils/dealUtils'
import { DEAL_STAGES, DEAL_SOURCES, OPEN_STAGES, CONTINENT_REGION_LABELS } from '@/types'
import type { DealStage, DealSource, DerivedDealStatus } from '@/types'

const selectCls = 'w-full rounded-lg border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

const STATUS_BADGE_COLOR: Record<DerivedDealStatus, 'green' | 'yellow' | 'purple' | 'gray'> = {
  active: 'green', inactive: 'yellow', won: 'purple', lost: 'gray',
}

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark overflow-hidden min-w-0">
      <div className="flex items-center justify-between gap-2 flex-wrap px-5 py-4 border-b border-nimbus-border dark:border-nimbus-border-dark">
        <h3 className="text-base font-semibold text-nimbus-primary dark:text-nimbus-primary-dark">{title}</h3>
        {action}
      </div>
      <div className="p-5 min-w-0">{children}</div>
    </div>
  )
}

export function DealDetail({ onMenuClick }: { onMenuClick: () => void }) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { deals, updateDeal, moveStage, setDisqualified, deleteDeal, addNote, deleteNote } = useDealStore()
  const customers = useCustomerStore(s => s.customers)
  const products = useProductStore(s => s.products)
  const settings = useAccountStore(s => s.settings)
  const fmt = useCurrency()

  const [editing, setEditing] = useState(false)
  const [noteText, setNoteText] = useState('')
  const [addingOwner, setAddingOwner] = useState(false)

  const deal = deals.find(d => d.id === id)

  const accountHolderName = `${settings.firstName} ${settings.lastName}`.trim()
  const knownOwners = Array.from(new Set([
    ...deals.map(d => d.ownerName).filter(Boolean),
    ...(accountHolderName ? [accountHolderName] : []),
  ])).sort()

  const [editForm, setEditForm] = useState(() => ({
    title: deal?.title ?? '', value: String(deal?.value ?? ''), stage: (deal?.stage ?? 'lead') as DealStage,
    source: (deal?.source ?? 'website') as DealSource, expectedCloseDate: deal?.expectedCloseDate ? deal.expectedCloseDate.slice(0, 10) : '',
    productProposed: deal?.productProposed ?? '', ownerName: deal?.ownerName ?? '',
  }))

  if (!deal) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 bg-nimbus-page dark:bg-nimbus-page-dark">
        <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Opportunity not found.</p>
        <Link to="/deals" className="text-nimbus-accent hover:underline text-sm">← Back to Opportunities</Link>
      </div>
    )
  }

  const customer = customers.find(c => c.id === deal.customerId)
  const contact = customer?.contacts.find(c => c.id === deal.contactId)
  const displayCustomerName = customer?.company ?? deal.customerName
  const displayContactName = contact?.name ?? deal.contactName

  const status = getDerivedStatus(deal)
  const stale = isStale(deal)
  const isOpenStage = OPEN_STAGES.includes(deal.stage)
  const probability = getProbability(deal)
  const stageColor = STAGE_COLOR_HEX[deal.stage]

  const startEdit = () => {
    setEditForm({
      title: deal.title, value: String(deal.value), stage: deal.stage, source: deal.source,
      expectedCloseDate: deal.expectedCloseDate ? deal.expectedCloseDate.slice(0, 10) : '',
      productProposed: deal.productProposed ?? '', ownerName: deal.ownerName,
    })
    setAddingOwner(false)
    setEditing(true)
  }

  const saveEdit = () => {
    updateDeal(deal.id, {
      title: editForm.title, value: Number(editForm.value) || 0, source: editForm.source,
      expectedCloseDate: editForm.expectedCloseDate ? new Date(editForm.expectedCloseDate).toISOString() : undefined,
      productProposed: editForm.productProposed || undefined,
      ownerName: editForm.ownerName || deal.ownerName,
    })
    if (editForm.stage !== deal.stage) moveStage(deal.id, editForm.stage)
    setEditing(false)
  }

  const handleDelete = () => {
    deleteDeal(deal.id)
    navigate('/deals')
  }

  const initials = displayCustomerName.slice(0, 2).toUpperCase()

  const activityItems = [
    ...[...deal.notes].reverse().map(n => ({ id: n.id, title: n.body, date: n.date, dotColor: '#ff5a1f', deletable: true })),
    { id: 'created', title: 'Deal created', date: deal.createdAt, dotColor: '#9aa0aa', deletable: false },
  ]

  return (
    <div className="flex flex-col h-full bg-nimbus-page dark:bg-nimbus-page-dark">
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {/* Top bar */}
        <div className="flex items-center gap-3">
          <button onClick={onMenuClick} className="rounded-lg p-1.5 text-nimbus-muted dark:text-nimbus-muted-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark lg:hidden transition-colors">
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/deals" className="inline-flex items-center gap-1.5 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark px-3 py-1.5 text-sm font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors shrink-0">
            <ArrowLeft size={14} /> Opportunities
          </Link>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 flex items-center justify-center text-sm font-semibold shrink-0">
              {initials}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">{deal.title}</h1>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">
                {displayCustomerName}{customer?.industry ? ` · ${customer.industry}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge label={STATUS_LABELS[status]} color={STATUS_BADGE_COLOR[status]} />
            {stale && isOpenStage && <Badge label={`${daysSinceActivity(deal)}d inactive`} color="yellow" />}
            {deal.disqualified && <Badge label="Disqualified" color="gray" />}
            <Button variant="ghost" size="sm" onClick={startEdit}>Edit deal</Button>
            <button onClick={handleDelete} className="rounded-lg p-1.5 text-nimbus-icon dark:text-nimbus-icon-dark hover:text-nimbus-danger hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark" title="Delete opportunity">
              <Trash2 size={16} />
            </button>
          </div>
        </div>

        {editing && (
          <div className="rounded-2xl border border-nimbus-accent/30 bg-nimbus-accent/5 p-4 space-y-3">
            <Input label="Deal Title" value={editForm.title} onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Value" type="number" min={0} value={editForm.value} onChange={e => setEditForm(f => ({ ...f, value: e.target.value }))} />
              <Input label="Expected Close" type="date" value={editForm.expectedCloseDate} onChange={e => setEditForm(f => ({ ...f, expectedCloseDate: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Stage</label>
                <select value={editForm.stage} onChange={e => setEditForm(f => ({ ...f, stage: e.target.value as DealStage }))} className={`mt-1 ${selectCls}`}>
                  {DEAL_STAGES.map(s => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Source</label>
                <select value={editForm.source} onChange={e => setEditForm(f => ({ ...f, source: e.target.value as DealSource }))} className={`mt-1 ${selectCls}`}>
                  {DEAL_SOURCES.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Product proposed</label>
                <select value={editForm.productProposed} onChange={e => setEditForm(f => ({ ...f, productProposed: e.target.value }))} className={`mt-1 ${selectCls}`}>
                  <option value="">None</option>
                  {products.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Owner</label>
                  <button
                    type="button"
                    onClick={() => setAddingOwner(a => !a)}
                    className="text-xs font-medium text-nimbus-accent hover:underline"
                  >
                    {addingOwner ? 'Choose existing' : '+ New person'}
                  </button>
                </div>
                {addingOwner ? (
                  <Input value={editForm.ownerName} onChange={e => setEditForm(f => ({ ...f, ownerName: e.target.value }))} placeholder="e.g. Alex Kim" className="mt-1" />
                ) : (
                  <select value={editForm.ownerName} onChange={e => setEditForm(f => ({ ...f, ownerName: e.target.value }))} className={`mt-1 ${selectCls}`}>
                    {knownOwners.map(name => <option key={name} value={name}>{name}</option>)}
                  </select>
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
              <Button size="sm" onClick={saveEdit}>Save</Button>
            </div>
          </div>
        )}

        {/* Summary cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-4">
            <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark">Deal value</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-nimbus-primary dark:text-nimbus-primary-dark mt-1">{fmt(deal.value)}</p>
          </div>
          <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-4">
            <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark">Stage</p>
            <p className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark mt-1 flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: stageColor }} />
              {STAGE_LABELS[deal.stage]}
            </p>
          </div>
          <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-4">
            <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark">Win probability</p>
            <p className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark mt-1">{probability}%</p>
            <div className="h-1.5 rounded-full bg-nimbus-track dark:bg-nimbus-track-dark mt-2 overflow-hidden">
              <div className="h-full rounded-full" style={{ width: `${probability}%`, backgroundColor: stageColor }} />
            </div>
          </div>
        </div>

        {/* Content grid */}
        <div className="grid lg:grid-cols-3 gap-4 items-start min-w-0">
          <div className="lg:col-span-2 space-y-4 min-w-0">
            <Card title="Activity">
              <div className="space-y-2 mb-4">
                <textarea
                  value={noteText} onChange={e => setNoteText(e.target.value)} rows={2}
                  placeholder="Log an update…"
                  className="w-full rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-page dark:bg-nimbus-page-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none placeholder-nimbus-muted dark:placeholder-nimbus-muted-dark"
                />
                <Button size="sm" disabled={!noteText.trim()} onClick={() => { addNote(deal.id, noteText.trim()); setNoteText('') }}>
                  <StickyNote size={13} /> Log activity
                </Button>
              </div>

              <ul className="space-y-4">
                {activityItems.map((item, i) => (
                  <li key={item.id} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span className="h-2.5 w-2.5 rounded-full shrink-0 mt-1" style={{ backgroundColor: item.dotColor }} />
                      {i < activityItems.length - 1 && <span className="w-px flex-1 bg-nimbus-border dark:bg-nimbus-border-dark mt-1" />}
                    </div>
                    <div className="min-w-0 flex-1 pb-1 group">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{item.title}</p>
                        {item.deletable && (
                          <button onClick={() => deleteNote(deal.id, item.id)} className="text-nimbus-icon dark:text-nimbus-icon-dark hover:text-nimbus-danger opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark mt-0.5">{formatRelativeShort(item.date)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>

            {isOpenStage && (
              <Button variant="secondary" size="sm" onClick={() => setDisqualified(deal.id, !deal.disqualified)}>
                <Ban size={13} /> {deal.disqualified ? 'Reactivate' : 'Mark Cold'}
              </Button>
            )}
          </div>

          <div className="space-y-4 min-w-0">
            <Card title="Details">
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Company</p>
                  {customer ? (
                    <Link to={`/companies/${customer.id}`} className="font-medium text-nimbus-accent hover:underline">{displayCustomerName}</Link>
                  ) : (
                    <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{displayCustomerName}</p>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Company size</p>
                  <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{customer?.size !== undefined ? `${customer.size.toLocaleString()} employees` : '—'}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Industry</p>
                  <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{customer?.industry ?? '—'}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Country</p>
                  <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark">
                    {customer?.country ? <>{getCountryFlag(customer.country)} {customer.country}</> : '—'}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Region</p>
                  <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{customer?.region ? CONTINENT_REGION_LABELS[customer.region] : '—'}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Product proposed</p>
                  <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{deal.productProposed ?? '—'}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Systems used</p>
                  <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{customer?.systemsUsed ?? '—'}</p>
                </div>

                <div className="border-t border-nimbus-border dark:border-nimbus-border-dark my-1" />

                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Created</p>
                  <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{formatDate(deal.createdAt)}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Expected close</p>
                  <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{deal.expectedCloseDate ? formatDate(deal.expectedCloseDate) : '—'}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Source</p>
                  <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark capitalize">{deal.source}</p>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Owner</p>
                  <div className="flex items-center gap-2">
                    <div className="h-5 w-5 rounded-full flex items-center justify-center text-white text-[8px] font-semibold shrink-0" style={{ background: getOwnerGradient(deal.ownerName) }}>
                      {getOwnerInitials(deal.ownerName)}
                    </div>
                    <span className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{formatOwnerShort(deal.ownerName)}</span>
                  </div>
                </div>
              </div>
            </Card>

            <Card title="Primary contact">
              {displayContactName ? (
                <div className="flex items-start gap-3">
                  <div className="h-9 w-9 rounded-full flex items-center justify-center text-white text-[11px] font-semibold shrink-0" style={{ background: getOwnerGradient(displayContactName) }}>
                    {getOwnerInitials(displayContactName)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark truncate">{displayContactName}</p>
                    <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark truncate">
                      {contact?.role ? `${contact.role}` : ''}{contact?.role && displayCustomerName ? ' · ' : ''}{displayCustomerName}
                    </p>
                    {contact?.email && (
                      <a href={`mailto:${contact.email}`} className="text-xs text-nimbus-accent hover:underline flex items-center gap-1 mt-1 truncate">
                        <Mail size={11} className="shrink-0" /> {contact.email}
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <div className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark space-y-2">
                  <p className="flex items-center gap-2"><Building2 size={14} /> {displayCustomerName}</p>
                  <p className="flex items-center gap-2 text-nimbus-secondary dark:text-nimbus-secondary-dark"><User size={14} /> No contact linked</p>
                </div>
              )}
              {deal.expectedCloseDate && (
                <p className="flex items-center gap-1.5 text-xs text-nimbus-muted dark:text-nimbus-muted-dark mt-3 pt-3 border-t border-nimbus-border dark:border-nimbus-border-dark">
                  <Calendar size={12} /> Expected close {formatDate(deal.expectedCloseDate)}
                </p>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

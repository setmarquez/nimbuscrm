import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Menu, StickyNote, Mail } from 'lucide-react'
import { useCustomerStore } from '@/store/customerStore'
import { useDealStore } from '@/store/dealStore'
import { usePartnerStore } from '@/store/partnerStore'
import { useCurrency } from '@/utils/useCurrency'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { formatDate, formatNumber } from '@/utils/formatters'
import { getCountryFlag } from '@/utils/countryFlags'
import { CountrySelect } from '@/components/ui/CountrySelect'
import { getOwnerInitials, getOwnerGradient, formatOwnerShort, STAGE_LABELS, getProbability, getDerivedStatus } from '@/utils/dealUtils'
import { DEAL_STAGES, DEAL_SOURCES, OPEN_STAGES, CUSTOMER_HEALTHS, CUSTOMER_HEALTH_LABELS, CONTACT_STAKEHOLDER_TYPES, CONTACT_STAKEHOLDER_LABELS, CONTINENT_REGIONS, CONTINENT_REGION_LABELS } from '@/types'
import type { Contact, ContactStakeholderType, CustomerHealth, DealStage, DealSource, ContinentRegion } from '@/types'

const selectCls = 'w-full rounded-lg border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

const HEALTH_BADGE_COLOR: Record<CustomerHealth, 'green' | 'gray' | 'yellow' | 'red'> = {
  healthy: 'green', neutral: 'gray', at_risk: 'yellow', churn_risk: 'red',
}
const REGION_BADGE_COLOR: Record<ContinentRegion, 'blue' | 'purple' | 'green' | 'yellow'> = {
  NA: 'blue', APAC: 'purple', EMEA: 'green', LATAM: 'yellow',
}
const STAGE_BADGE_COLOR: Record<DealStage, 'gray' | 'blue' | 'purple' | 'yellow' | 'green' | 'red'> = {
  lead: 'gray', qualified: 'blue', proposal: 'purple', negotiation: 'yellow', won: 'green', lost: 'red',
}
const STAKEHOLDER_BADGE_COLOR: Record<ContactStakeholderType, 'green' | 'blue' | 'purple' | 'yellow'> = {
  champion: 'green', decision_maker: 'blue', point_of_contact: 'purple', influencer: 'yellow',
}

function NewOpportunityModal({ open, onClose, customerId, customerName }: { open: boolean; onClose: () => void; customerId: string; customerName: string }) {
  const { addDeal } = useDealStore()
  const [form, setForm] = useState({ title: '', value: '', stage: 'lead' as DealStage, source: 'website' as DealSource, expectedCloseDate: '' })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  const reset = () => setForm({ title: '', value: '', stage: 'lead', source: 'website', expectedCloseDate: '' })
  const handleClose = () => { reset(); onClose() }

  const handleSave = () => {
    if (!form.title) return
    addDeal({
      title: form.title, customerId, customerName, value: Number(form.value) || 0,
      stage: form.stage, source: form.source,
      expectedCloseDate: form.expectedCloseDate ? new Date(form.expectedCloseDate).toISOString() : undefined,
    })
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title="New Opportunity">
      <div className="space-y-4">
        <Input label="Deal Title *" value={form.title} onChange={e => set('title', e.target.value)} placeholder="Platform migration" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Value" type="number" min={0} value={form.value} onChange={e => set('value', e.target.value)} placeholder="0" />
          <Input label="Expected Close Date" type="date" value={form.expectedCloseDate} onChange={e => set('expectedCloseDate', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Stage</label>
            <select value={form.stage} onChange={e => set('stage', e.target.value)} className={`mt-1 ${selectCls}`}>
              {DEAL_STAGES.map(s => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Source</label>
            <select value={form.source} onChange={e => set('source', e.target.value)} className={`mt-1 ${selectCls}`}>
              {DEAL_SOURCES.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!form.title}>Add Opportunity</Button>
        </div>
      </div>
    </Modal>
  )
}

function NewAccountContactModal({ open, onClose, customerId, customerName, ownerName }: { open: boolean; onClose: () => void; customerId: string; customerName: string; ownerName?: string }) {
  const { addContact } = useCustomerStore()
  const [form, setForm] = useState({ name: '', role: '', email: '', phone: '', stakeholderType: '' as ContactStakeholderType | '' })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  const reset = () => setForm({ name: '', role: '', email: '', phone: '', stakeholderType: '' })
  const handleClose = () => { reset(); onClose() }

  const handleSave = () => {
    if (!form.name) return
    addContact(customerId, {
      name: form.name, role: form.role, email: form.email, phone: form.phone,
      stakeholderType: form.stakeholderType || undefined,
      lastActivityAt: new Date().toISOString(),
    })
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title="New contact">
      <div className="space-y-4">
        <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark -mt-2">Add a new person to your contacts</p>

        <Input label="Full name" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Jane Doe" />

        <div className="grid grid-cols-2 gap-3">
          <Input label="Job title" value={form.role} onChange={e => set('role', e.target.value)} placeholder="VP Sales" />
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Company</label>
            <input value={customerName} disabled className={`mt-1 ${selectCls} opacity-70 cursor-not-allowed`} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Input label="Email" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="jane@company.com" />
          <Input label="Phone" value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+1 (555) 000-0000" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Relationship type</label>
            <select value={form.stakeholderType} onChange={e => set('stakeholderType', e.target.value)} className={`mt-1 ${selectCls}`}>
              <option value="">Select type…</option>
              {CONTACT_STAKEHOLDER_TYPES.map(t => <option key={t} value={t}>{CONTACT_STAKEHOLDER_LABELS[t]}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Owner</label>
            <input value={formatOwnerShort(ownerName)} disabled className={`mt-1 ${selectCls} opacity-70 cursor-not-allowed`} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!form.name}>Create contact</Button>
        </div>
      </div>
    </Modal>
  )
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

export function AccountDetail({ onMenuClick }: { onMenuClick: () => void }) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { customers, updateCustomer, deleteCustomer, deleteContact, addNote } = useCustomerStore()
  const deals = useDealStore(s => s.deals)
  const partners = usePartnerStore(s => s.partners)
  const fmt = useCurrency()

  const [showNewDeal, setShowNewDeal] = useState(false)
  const [showNewContact, setShowNewContact] = useState(false)
  const [editing, setEditing] = useState(false)
  const [noteText, setNoteText] = useState('')

  const customer = customers.find(c => c.id === id)

  const [editForm, setEditForm] = useState(() => ({
    company: customer?.company ?? '', industry: customer?.industry ?? '', country: customer?.country ?? '',
    region: (customer?.region ?? '') as ContinentRegion | '',
    size: customer?.size !== undefined ? String(customer.size) : '', website: customer?.website ?? '',
    systemsUsed: customer?.systemsUsed ?? '', address: customer?.address ?? '', health: (customer?.health ?? 'healthy') as CustomerHealth,
    partnerId: customer?.partnerId ?? '',
  }))

  if (!customer) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 bg-nimbus-page dark:bg-nimbus-page-dark">
        <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Account not found.</p>
        <Link to="/companies" className="text-nimbus-accent hover:underline text-sm">← Back to Accounts</Link>
      </div>
    )
  }

  const customerDeals = deals.filter(d => d.customerId === customer.id)
  const openDeals = customerDeals.filter(d => OPEN_STAGES.includes(d.stage))

  const startEdit = () => {
    setEditForm({
      company: customer.company, industry: customer.industry ?? '', country: customer.country ?? '',
      region: customer.region ?? '',
      size: customer.size !== undefined ? String(customer.size) : '', website: customer.website ?? '',
      systemsUsed: customer.systemsUsed ?? '', address: customer.address, health: customer.health ?? 'healthy',
      partnerId: customer.partnerId ?? '',
    })
    setEditing(true)
  }

  const saveEdit = () => {
    updateCustomer(customer.id, {
      company: editForm.company, industry: editForm.industry || undefined, country: editForm.country || undefined,
      region: editForm.region || undefined,
      size: editForm.size ? Number(editForm.size) : undefined, website: editForm.website || undefined,
      systemsUsed: editForm.systemsUsed || undefined, address: editForm.address, health: editForm.health,
      partnerId: editForm.partnerId || undefined,
    })
    setEditing(false)
  }

  const handleDelete = () => {
    deleteCustomer(customer.id)
    navigate('/companies')
  }

  const initials = customer.company.slice(0, 2).toUpperCase()

  return (
    <div className="flex flex-col h-full bg-nimbus-page dark:bg-nimbus-page-dark">
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {/* Top bar */}
        <div className="flex items-center gap-3">
          <button onClick={onMenuClick} className="rounded-lg p-1.5 text-nimbus-muted dark:text-nimbus-muted-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark lg:hidden transition-colors">
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/companies" className="inline-flex items-center gap-1.5 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark px-3 py-1.5 text-sm font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors shrink-0">
            <ArrowLeft size={14} /> Accounts
          </Link>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 flex items-center justify-center text-sm font-semibold shrink-0">
              {initials}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">{customer.company}</h1>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5 flex items-center gap-1.5 flex-wrap">
                {customer.country && <span>{getCountryFlag(customer.country)}</span>}
                {customer.industry && <span>{customer.industry}</span>}
                {customer.country && <span>· {customer.country}</span>}
                {customer.size !== undefined && <span>· {formatNumber(customer.size)} employees</span>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={startEdit}>Edit</Button>
            <button onClick={handleDelete} className="rounded-lg p-1.5 text-nimbus-icon dark:text-nimbus-icon-dark hover:text-nimbus-danger hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark" title="Delete account">
              <Trash2 size={16} />
            </button>
            {customer.health && <Badge label={CUSTOMER_HEALTH_LABELS[customer.health]} color={HEALTH_BADGE_COLOR[customer.health]} />}
          </div>
        </div>

        {editing && (
          <div className="rounded-2xl border border-nimbus-accent/30 bg-nimbus-accent/5 p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Input label="Company Name" value={editForm.company} onChange={e => setEditForm(f => ({ ...f, company: e.target.value }))} />
              <Input label="Industry" value={editForm.industry} onChange={e => setEditForm(f => ({ ...f, industry: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <CountrySelect label="Country" value={editForm.country} onChange={v => setEditForm(f => ({ ...f, country: v }))} />
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Region</label>
                <select value={editForm.region} onChange={e => setEditForm(f => ({ ...f, region: e.target.value as ContinentRegion }))} className={`mt-1 ${selectCls}`}>
                  <option value="">Select region…</option>
                  {CONTINENT_REGIONS.map(r => <option key={r} value={r}>{CONTINENT_REGION_LABELS[r]}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Website" value={editForm.website} onChange={e => setEditForm(f => ({ ...f, website: e.target.value }))} />
              <Input label="Company Size" type="number" min={0} value={editForm.size} onChange={e => setEditForm(f => ({ ...f, size: e.target.value }))} />
            </div>
            <Input label="Systems Used" value={editForm.systemsUsed} onChange={e => setEditForm(f => ({ ...f, systemsUsed: e.target.value }))} />
            <Input label="Address" value={editForm.address} onChange={e => setEditForm(f => ({ ...f, address: e.target.value }))} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Health</label>
                <select value={editForm.health} onChange={e => setEditForm(f => ({ ...f, health: e.target.value as CustomerHealth }))} className={`mt-1 ${selectCls}`}>
                  {CUSTOMER_HEALTHS.map(h => <option key={h} value={h}>{CUSTOMER_HEALTH_LABELS[h]}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Partner</label>
                <select value={editForm.partnerId} onChange={e => setEditForm(f => ({ ...f, partnerId: e.target.value }))} className={`mt-1 ${selectCls}`}>
                  <option value="">No partner</option>
                  {partners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
              <Button size="sm" onClick={saveEdit}>Save</Button>
            </div>
          </div>
        )}

        {/* Content grid */}
        <div className="grid lg:grid-cols-3 gap-4 items-start min-w-0">
          <div className="lg:col-span-2 space-y-4 min-w-0">
            <Card title="Company details">
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Company Name</p>
                  <p className="font-semibold text-nimbus-primary dark:text-nimbus-primary-dark mt-0.5">{customer.company}</p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Industry</p>
                  <p className="text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{customer.industry ?? '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Country</p>
                  <p className="text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">
                    {customer.country ? <>{getCountryFlag(customer.country)} {customer.country}</> : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Region</p>
                  <p className="mt-0.5">
                    {customer.region ? <Badge label={CONTINENT_REGION_LABELS[customer.region]} color={REGION_BADGE_COLOR[customer.region]} /> : <span className="text-nimbus-secondary dark:text-nimbus-secondary-dark">—</span>}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Website</p>
                  <p className="mt-0.5">{customer.website ? <a href={`https://${customer.website.replace(/^https?:\/\//, '')}`} target="_blank" rel="noreferrer" className="text-nimbus-accent hover:underline">{customer.website}</a> : <span className="text-nimbus-secondary dark:text-nimbus-secondary-dark">—</span>}</p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Company Size</p>
                  <p className="text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{customer.size !== undefined ? `${formatNumber(customer.size)} employees` : '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Systems Used</p>
                  <p className="text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{customer.systemsUsed ?? '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Partner</p>
                  <p className="mt-0.5">
                    {customer.partnerId && partners.find(p => p.id === customer.partnerId) ? (
                      <Link to={`/partners/${customer.partnerId}`} className="text-nimbus-accent hover:underline">
                        {partners.find(p => p.id === customer.partnerId)!.name}
                      </Link>
                    ) : <span className="text-nimbus-secondary dark:text-nimbus-secondary-dark">—</span>}
                  </p>
                </div>
                <div className="col-span-2">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Address</p>
                  <p className="text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{customer.address || '—'}</p>
                </div>
              </div>
            </Card>

            <Card
              title="Opportunities"
              action={
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-nimbus-muted dark:text-nimbus-muted-dark">{openDeals.length} open</span>
                  <Button size="sm" variant="secondary" onClick={() => setShowNewDeal(true)}>
                    <Plus size={13} /> Add
                  </Button>
                </div>
              }
            >
              {customerDeals.length === 0 ? (
                <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark text-center py-6">No opportunities yet</p>
              ) : (
                <ul className="divide-y divide-nimbus-border dark:divide-nimbus-border-dark -mx-1">
                  {customerDeals.map(d => (
                    <li key={d.id} className="flex items-center justify-between gap-3 px-1 py-3">
                      <div className="min-w-0">
                        <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark truncate">{d.title}</p>
                        <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark truncate">
                          {d.contactName ?? `${d.source} lead`} · {getProbability(d)}% · {getDerivedStatus(d)}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <Badge label={STAGE_LABELS[d.stage]} color={STAGE_BADGE_COLOR[d.stage]} />
                        <span className="font-mono font-bold tabular-nums text-nimbus-primary dark:text-nimbus-primary-dark">{fmt(d.value)}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Recent activity">
              <div className="space-y-3">
                <div className="flex gap-2">
                  <textarea
                    value={noteText} onChange={e => setNoteText(e.target.value)} rows={2}
                    placeholder="Log an activity or note…"
                    className="flex-1 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-page dark:bg-nimbus-page-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none placeholder-nimbus-muted dark:placeholder-nimbus-muted-dark"
                  />
                  <Button size="sm" disabled={!noteText.trim()} onClick={() => { addNote(customer.id, noteText.trim()); setNoteText('') }}>
                    Add
                  </Button>
                </div>
                {customer.notes.length === 0 ? (
                  <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark text-center py-4">No activity yet</p>
                ) : (
                  <ul className="divide-y divide-nimbus-border dark:divide-nimbus-border-dark -mx-1">
                    {[...customer.notes].reverse().map(n => (
                      <li key={n.id} className="flex items-start gap-3 px-1 py-3">
                        <div className="h-8 w-8 rounded-lg bg-nimbus-accent/10 flex items-center justify-center shrink-0">
                          <StickyNote size={14} className="text-nimbus-accent" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm text-nimbus-primary dark:text-nimbus-primary-dark">{n.body}</p>
                          <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark mt-0.5">{formatDate(n.date)}{customer.ownerName ? ` · ${formatOwnerShort(customer.ownerName)}` : ''}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Card>
          </div>

          <Card
            title="Contacts"
            action={
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-nimbus-muted dark:text-nimbus-muted-dark">{customer.contacts.length}</span>
                <Button size="sm" variant="secondary" onClick={() => setShowNewContact(true)}>
                  <Plus size={13} /> Add
                </Button>
              </div>
            }
          >
            {customer.contacts.length === 0 ? (
              <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark text-center py-6">No contacts yet</p>
            ) : (
              <ul className="divide-y divide-nimbus-border dark:divide-nimbus-border-dark -mx-1">
                {customer.contacts.map(c => (
                  <li key={c.id} className="flex items-start gap-3 px-1 py-3 group">
                    <div
                      className="h-8 w-8 rounded-full flex items-center justify-center text-white text-[10px] font-semibold shrink-0"
                      style={{ background: getOwnerGradient(c.name) }}
                    >
                      {getOwnerInitials(c.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark truncate">{c.name}</p>
                        {c.stakeholderType && <Badge label={CONTACT_STAKEHOLDER_LABELS[c.stakeholderType]} color={STAKEHOLDER_BADGE_COLOR[c.stakeholderType]} />}
                      </div>
                      <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark truncate">{c.role || '—'}</p>
                      {c.email && (
                        <a href={`mailto:${c.email}`} className="text-xs text-nimbus-accent hover:underline flex items-center gap-1 mt-0.5 truncate">
                          <Mail size={11} className="shrink-0" /> {c.email}
                        </a>
                      )}
                    </div>
                    <button
                      onClick={() => deleteContact(customer.id, c.id)}
                      className="text-nimbus-icon dark:text-nimbus-icon-dark hover:text-nimbus-danger opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <NewOpportunityModal open={showNewDeal} onClose={() => setShowNewDeal(false)} customerId={customer.id} customerName={customer.company} />
      <NewAccountContactModal open={showNewContact} onClose={() => setShowNewContact(false)} customerId={customer.id} customerName={customer.company} ownerName={customer.ownerName} />
    </div>
  )
}

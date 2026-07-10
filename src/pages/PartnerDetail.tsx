import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Plus, Trash2, Menu, Mail } from 'lucide-react'
import { usePartnerStore } from '@/store/partnerStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { getCountryFlag } from '@/utils/countryFlags'
import { CountrySelect } from '@/components/ui/CountrySelect'
import { getOwnerInitials, getOwnerGradient } from '@/utils/dealUtils'
import { PARTNER_TYPES, PARTNER_TYPE_LABELS, PARTNER_TIERS, PARTNER_TIER_LABELS, CONTINENT_REGIONS, CONTINENT_REGION_LABELS } from '@/types'
import type { PartnerType, PartnerTier, ContinentRegion } from '@/types'
import { TYPE_BADGE_COLOR, TIER_BADGE_COLOR, REGION_BADGE_COLOR } from './Partners'

const selectCls = 'w-full rounded-lg border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

function NewPartnerContactModal({ open, onClose, partnerId }: { open: boolean; onClose: () => void; partnerId: string }) {
  const { addContact } = usePartnerStore()
  const [form, setForm] = useState({ name: '', role: '', email: '', phone: '' })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  const reset = () => setForm({ name: '', role: '', email: '', phone: '' })
  const handleClose = () => { reset(); onClose() }

  const handleSave = () => {
    if (!form.name) return
    addContact(partnerId, form)
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title="New Contact">
      <div className="space-y-4">
        <Input label="Name *" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Alan Pierce" />
        <Input label="Title" value={form.role} onChange={e => set('role', e.target.value)} placeholder="Managing Partner" />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Email" type="email" value={form.email} onChange={e => set('email', e.target.value)} />
          <Input label="Phone" value={form.phone} onChange={e => set('phone', e.target.value)} />
        </div>
        <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!form.name}>Add Contact</Button>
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

export function PartnerDetail({ onMenuClick }: { onMenuClick: () => void }) {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { partners, updatePartner, deletePartner, deleteContact } = usePartnerStore()

  const [showNewContact, setShowNewContact] = useState(false)
  const [editing, setEditing] = useState(false)

  const partner = partners.find(p => p.id === id)

  const [editForm, setEditForm] = useState(() => ({
    name: partner?.name ?? '', type: (partner?.type ?? '') as PartnerType | '', tier: (partner?.tier ?? 'bronze') as PartnerTier,
    specialization: partner?.specialization ?? '', country: partner?.country ?? '',
    region: (partner?.region ?? '') as ContinentRegion | '', website: partner?.website ?? '',
  }))

  if (!partner) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 bg-nimbus-page dark:bg-nimbus-page-dark">
        <p className="text-nimbus-muted dark:text-nimbus-muted-dark">Partner not found.</p>
        <Link to="/partners" className="text-nimbus-accent hover:underline text-sm">← Back to Partners</Link>
      </div>
    )
  }

  const startEdit = () => {
    setEditForm({
      name: partner.name, type: partner.type, tier: partner.tier ?? 'bronze',
      specialization: partner.specialization ?? '', country: partner.country ?? '',
      region: partner.region ?? '', website: partner.website ?? '',
    })
    setEditing(true)
  }

  const saveEdit = () => {
    if (!editForm.type) return
    updatePartner(partner.id, {
      name: editForm.name, type: editForm.type, tier: editForm.tier,
      specialization: editForm.specialization || undefined, country: editForm.country || undefined,
      region: editForm.region || undefined, website: editForm.website || undefined,
    })
    setEditing(false)
  }

  const handleDelete = () => {
    deletePartner(partner.id)
    navigate('/partners')
  }

  const initials = partner.name.slice(0, 2).toUpperCase()

  return (
    <div className="flex flex-col h-full bg-nimbus-page dark:bg-nimbus-page-dark">
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
        {/* Top bar */}
        <div className="flex items-center gap-3">
          <button onClick={onMenuClick} className="rounded-lg p-1.5 text-nimbus-muted dark:text-nimbus-muted-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark lg:hidden transition-colors">
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/partners" className="inline-flex items-center gap-1.5 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark px-3 py-1.5 text-sm font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors shrink-0">
            <ArrowLeft size={14} /> Partners
          </Link>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-xl bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 flex items-center justify-center text-sm font-semibold shrink-0">
              {initials}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">{partner.name}</h1>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5 flex items-center gap-1.5 flex-wrap">
                {partner.country && <span>{getCountryFlag(partner.country)}</span>}
                <span>{PARTNER_TYPE_LABELS[partner.type]}</span>
                {partner.country && <span>· {partner.country}</span>}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={startEdit}>Edit</Button>
            <button onClick={handleDelete} className="rounded-lg p-1.5 text-nimbus-icon dark:text-nimbus-icon-dark hover:text-nimbus-danger hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark" title="Delete partner">
              <Trash2 size={16} />
            </button>
            {partner.tier && <Badge label={`${PARTNER_TIER_LABELS[partner.tier]} tier`} color={TIER_BADGE_COLOR[partner.tier]} />}
          </div>
        </div>

        {editing && (
          <div className="rounded-2xl border border-nimbus-accent/30 bg-nimbus-accent/5 p-4 space-y-3">
            <Input label="Partner Name" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Partner Type</label>
                <select value={editForm.type} onChange={e => setEditForm(f => ({ ...f, type: e.target.value as PartnerType }))} className={`mt-1 ${selectCls}`}>
                  {PARTNER_TYPES.map(t => <option key={t} value={t}>{PARTNER_TYPE_LABELS[t]}</option>)}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Tier</label>
                <select value={editForm.tier} onChange={e => setEditForm(f => ({ ...f, tier: e.target.value as PartnerTier }))} className={`mt-1 ${selectCls}`}>
                  {PARTNER_TIERS.map(t => <option key={t} value={t}>{PARTNER_TIER_LABELS[t]}</option>)}
                </select>
              </div>
            </div>
            <Input label="Specializes In" value={editForm.specialization} onChange={e => setEditForm(f => ({ ...f, specialization: e.target.value }))} />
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
            <Input label="Website URL" value={editForm.website} onChange={e => setEditForm(f => ({ ...f, website: e.target.value }))} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
              <Button size="sm" onClick={saveEdit}>Save</Button>
            </div>
          </div>
        )}

        {/* Content grid */}
        <div className="grid lg:grid-cols-3 gap-4 items-start min-w-0">
          <div className="lg:col-span-2 space-y-4 min-w-0">
            <Card title="Partner details">
              <div className="grid grid-cols-2 gap-x-6 gap-y-4 text-sm">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Partner Type</p>
                  <p className="font-semibold text-nimbus-primary dark:text-nimbus-primary-dark mt-0.5">{PARTNER_TYPE_LABELS[partner.type]}</p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Tier</p>
                  <p className="text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{partner.tier ? PARTNER_TIER_LABELS[partner.tier] : '—'}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Specializes In</p>
                  <p className="text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{partner.specialization ?? '—'}</p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Country</p>
                  <p className="text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">
                    {partner.country ? <>{getCountryFlag(partner.country)} {partner.country}</> : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Region</p>
                  <p className="mt-0.5">
                    {partner.region ? <Badge label={CONTINENT_REGION_LABELS[partner.region]} color={REGION_BADGE_COLOR[partner.region]} /> : <span className="text-nimbus-secondary dark:text-nimbus-secondary-dark">—</span>}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">Website</p>
                  <p className="mt-0.5">{partner.website ? <a href={`https://${partner.website.replace(/^https?:\/\//, '')}`} target="_blank" rel="noreferrer" className="text-nimbus-accent hover:underline">{partner.website}</a> : <span className="text-nimbus-secondary dark:text-nimbus-secondary-dark">—</span>}</p>
                </div>
              </div>
            </Card>
          </div>

          <Card
            title="Contacts"
            action={
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-nimbus-muted dark:text-nimbus-muted-dark">{partner.contacts.length}</span>
                <Button size="sm" variant="secondary" onClick={() => setShowNewContact(true)}>
                  <Plus size={13} /> Add
                </Button>
              </div>
            }
          >
            {partner.contacts.length === 0 ? (
              <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark text-center py-6">No contacts yet</p>
            ) : (
              <ul className="divide-y divide-nimbus-border dark:divide-nimbus-border-dark -mx-1">
                {partner.contacts.map(c => (
                  <li key={c.id} className="flex items-start gap-3 px-1 py-3 group">
                    <div
                      className="h-8 w-8 rounded-full flex items-center justify-center text-white text-[10px] font-semibold shrink-0"
                      style={{ background: getOwnerGradient(c.name) }}
                    >
                      {getOwnerInitials(c.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark truncate">{c.name}</p>
                      <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark truncate">{c.role || '—'}</p>
                      {c.email && (
                        <a href={`mailto:${c.email}`} className="text-xs text-nimbus-accent hover:underline flex items-center gap-1 mt-0.5 truncate">
                          <Mail size={11} className="shrink-0" /> {c.email}
                        </a>
                      )}
                    </div>
                    <button
                      onClick={() => deleteContact(partner.id, c.id)}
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

      <NewPartnerContactModal open={showNewContact} onClose={() => setShowNewContact(false)} partnerId={partner.id} />
    </div>
  )
}

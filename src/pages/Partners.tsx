import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Network, Menu } from 'lucide-react'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { usePartnerStore } from '@/store/partnerStore'
import { useCustomerStore } from '@/store/customerStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { getCountryFlag } from '@/utils/countryFlags'
import { CountrySelect } from '@/components/ui/CountrySelect'
import { PARTNER_TYPES, PARTNER_TYPE_LABELS, PARTNER_TIERS, PARTNER_TIER_LABELS, CONTINENT_REGIONS, CONTINENT_REGION_LABELS } from '@/types'
import type { PartnerType, PartnerTier, ContinentRegion } from '@/types'

const selectCls = 'w-full rounded-lg border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

export const TYPE_BADGE_COLOR: Record<PartnerType, 'blue' | 'purple' | 'green' | 'yellow' | 'gray'> = {
  system_integrator: 'purple', reseller: 'blue', technology: 'green', referral: 'yellow', other: 'gray',
}

export const TIER_BADGE_COLOR: Record<PartnerTier, 'yellow' | 'gray' | 'blue'> = {
  gold: 'yellow', silver: 'gray', bronze: 'blue',
}

export const REGION_BADGE_COLOR: Record<ContinentRegion, 'blue' | 'purple' | 'green' | 'yellow'> = {
  NA: 'blue', APAC: 'purple', EMEA: 'green', LATAM: 'yellow',
}

const TIER_COLOR_HEX: Record<PartnerTier, string> = {
  gold: '#e0a021', silver: '#9aa0aa', bronze: '#c9784a',
}

const REGION_COLOR_HEX: Record<ContinentRegion, string> = {
  NA: '#2f6bed', APAC: '#9333ea', EMEA: '#3aae6a', LATAM: '#e0a021',
}

function NewPartnerModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addPartner } = usePartnerStore()
  const [form, setForm] = useState({
    name: '', type: '' as PartnerType | '', tier: 'bronze' as PartnerTier, specialization: '',
    country: '', region: '' as ContinentRegion | '', website: '', contactName: '', contactRole: '', contactEmail: '',
  })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  const reset = () => setForm({ name: '', type: '', tier: 'bronze', specialization: '', country: '', region: '', website: '', contactName: '', contactRole: '', contactEmail: '' })
  const handleClose = () => { reset(); onClose() }

  const handleSave = () => {
    if (!form.name || !form.type) return
    addPartner({
      name: form.name, type: form.type, tier: form.tier,
      specialization: form.specialization || undefined, country: form.country || undefined, region: form.region || undefined, website: form.website || undefined,
      primaryContact: form.contactName ? { name: form.contactName, role: form.contactRole, email: form.contactEmail } : undefined,
    })
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title="New partner" size="lg">
      <div className="space-y-4">
        <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark -mt-2">Add a channel partner</p>

        <Input label="Partner name" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Cloudbridge Partners" />

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Partner type</label>
            <select value={form.type} onChange={e => set('type', e.target.value)} className={`mt-1 ${selectCls}`}>
              <option value="">Select type…</option>
              {PARTNER_TYPES.map(t => <option key={t} value={t}>{PARTNER_TYPE_LABELS[t]}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Tier</label>
            <select value={form.tier} onChange={e => set('tier', e.target.value)} className={`mt-1 ${selectCls}`}>
              {PARTNER_TIERS.map(t => <option key={t} value={t}>{PARTNER_TIER_LABELS[t]}</option>)}
            </select>
          </div>
        </div>

        <Input label="Specializes in" value={form.specialization} onChange={e => set('specialization', e.target.value)} placeholder="e.g. Cloud migration & DevOps" />

        <div className="grid grid-cols-2 gap-3">
          <CountrySelect label="Country" value={form.country} onChange={v => set('country', v)} />
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Region</label>
            <select value={form.region} onChange={e => set('region', e.target.value)} className={`mt-1 ${selectCls}`}>
              <option value="">Select region…</option>
              {CONTINENT_REGIONS.map(r => <option key={r} value={r}>{CONTINENT_REGION_LABELS[r]}</option>)}
            </select>
          </div>
        </div>

        <Input label="Website URL" value={form.website} onChange={e => set('website', e.target.value)} placeholder="www.partner.com" />

        <p className="text-[11px] font-mono uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">Primary Contact</p>

        <div className="grid grid-cols-2 gap-3">
          <Input label="Name" value={form.contactName} onChange={e => set('contactName', e.target.value)} placeholder="Alan Pierce" />
          <Input label="Title" value={form.contactRole} onChange={e => set('contactRole', e.target.value)} placeholder="Managing Partner" />
        </div>
        <Input label="Email" type="email" value={form.contactEmail} onChange={e => set('contactEmail', e.target.value)} placeholder="alan@partner.com" />

        <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!form.name || !form.type}>Create partner</Button>
        </div>
      </div>
    </Modal>
  )
}

export function Partners({ onMenuClick }: { onMenuClick: () => void }) {
  const partners = usePartnerStore(s => s.partners)
  const customers = useCustomerStore(s => s.customers)
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [showNew, setShowNew] = useState(false)

  const filtered = partners.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))

  const byRegion = CONTINENT_REGIONS.map(r => ({
    label: CONTINENT_REGION_LABELS[r], value: partners.filter(p => p.region === r).length, color: REGION_COLOR_HEX[r],
  })).filter(d => d.value > 0)

  const byTier = PARTNER_TIERS.map(t => ({
    label: PARTNER_TIER_LABELS[t], value: partners.filter(p => p.tier === t).length, color: TIER_COLOR_HEX[t],
  })).filter(d => d.value > 0)

  const accountsByPartner = partners
    .map(p => ({ name: p.name.length > 13 ? `${p.name.slice(0, 12)}…` : p.name, count: customers.filter(c => c.partnerId === p.id).length }))
    .sort((a, b) => b.count - a.count)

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
              <h2 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">Partners</h2>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{partners.length} channel partners</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-nimbus-muted dark:text-nimbus-muted-dark" />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search partners"
                className="w-44 sm:w-56 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark pl-9 pr-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none placeholder-nimbus-muted dark:placeholder-nimbus-muted-dark"
              />
            </div>
            <Button size="sm" onClick={() => setShowNew(true)}>
              <Plus size={14} /> New Partner
            </Button>
          </div>
        </div>

        {partners.length > 0 && (
          <div className="grid md:grid-cols-3 gap-4">
            <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-5">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Partners by Region</h3>
              {byRegion.length === 0 ? (
                <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark text-center py-16">No region data</p>
              ) : (
                <div className="relative">
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie data={byRegion} cx="50%" cy="50%" innerRadius={46} outerRadius={61} paddingAngle={3} dataKey="value" stroke="none">
                        {byRegion.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                      <Tooltip formatter={(v: number, _n, p) => [`${v} partner${v === 1 ? '' : 's'}`, p.payload.label]} contentStyle={{ borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ height: 160 }}>
                    <p className="text-lg font-bold text-nimbus-primary dark:text-nimbus-primary-dark">{partners.length}</p>
                    <p className="text-[11px] text-nimbus-muted dark:text-nimbus-muted-dark">total</p>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-3 justify-center">
                {byRegion.map(d => (
                  <span key={d.label} className="flex items-center gap-1.5 text-xs text-nimbus-secondary dark:text-nimbus-secondary-dark">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />{d.label} ({d.value})
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-5">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Partners by Tier</h3>
              {byTier.length === 0 ? (
                <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark text-center py-16">No tier data</p>
              ) : (
                <div className="relative">
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie data={byTier} cx="50%" cy="50%" innerRadius={46} outerRadius={61} paddingAngle={3} dataKey="value" stroke="none">
                        {byTier.map((d, i) => <Cell key={i} fill={d.color} />)}
                      </Pie>
                      <Tooltip formatter={(v: number, _n, p) => [`${v} partner${v === 1 ? '' : 's'}`, p.payload.label]} contentStyle={{ borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ height: 160 }}>
                    <p className="text-lg font-bold text-nimbus-primary dark:text-nimbus-primary-dark">{partners.length}</p>
                    <p className="text-[11px] text-nimbus-muted dark:text-nimbus-muted-dark">total</p>
                  </div>
                </div>
              )}
              <div className="flex flex-wrap gap-x-3 gap-y-1.5 mt-3 justify-center">
                {byTier.map(d => (
                  <span key={d.label} className="flex items-center gap-1.5 text-xs text-nimbus-secondary dark:text-nimbus-secondary-dark">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }} />{d.label} ({d.value})
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-5">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Accounts by Partner</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={accountsByPartner} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(156,163,175,0.2)" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                  <YAxis
                    type="category" dataKey="name" width={110} tickLine={false} axisLine={false}
                    tick={({ x, y, payload }) => (
                      <text x={x} y={y} dy={4} textAnchor="end" fontSize={11} fill="#9ca3af">{payload.value}</text>
                    )}
                  />
                  <Tooltip formatter={(v: number) => [`${v} account${v === 1 ? '' : 's'}`, '']} contentStyle={{ borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', fontSize: 12 }} />
                  <Bar dataKey="count" radius={[0, 6, 6, 0]} fill="#ff5a1f" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        <div className="rounded-xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark overflow-hidden shrink-0">
          {filtered.length === 0 ? (
            <div className="p-12 text-center">
              <Network className="h-8 w-8 text-nimbus-icon dark:text-nimbus-icon-dark mx-auto mb-2" />
              <p className="text-nimbus-muted dark:text-nimbus-muted-dark">No partners yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-nimbus-header dark:bg-nimbus-header-dark border-b border-nimbus-border dark:border-nimbus-border-dark">
                  <tr>
                    {['Partner', 'Type', 'Specialization', 'Country', 'Region', 'Contacts', 'Tier'].map((h, i) => (
                      <th key={i} className="px-4 py-3 text-left font-mono font-medium text-nimbus-muted dark:text-nimbus-muted-dark text-[11px] uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(p => (
                    <tr key={p.id} className="border-b border-nimbus-border dark:border-nimbus-border-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors cursor-pointer" onClick={() => navigate(`/partners/${p.id}`)}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-lg bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 flex items-center justify-center text-[10px] font-semibold shrink-0">
                            {p.name.slice(0, 2).toUpperCase()}
                          </div>
                          <span className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark whitespace-nowrap hover:underline">{p.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3"><Badge label={PARTNER_TYPE_LABELS[p.type]} color={TYPE_BADGE_COLOR[p.type]} /></td>
                      <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark max-w-xs">{p.specialization || '—'}</td>
                      <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark whitespace-nowrap">
                        {p.country ? <span>{getCountryFlag(p.country)} {p.country}</span> : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {p.region ? <Badge label={CONTINENT_REGION_LABELS[p.region]} color={REGION_BADGE_COLOR[p.region]} /> : '—'}
                      </td>
                      <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark">{p.contacts.length}</td>
                      <td className="px-4 py-3">{p.tier ? <Badge label={PARTNER_TIER_LABELS[p.tier]} color={TIER_BADGE_COLOR[p.tier]} /> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <NewPartnerModal open={showNew} onClose={() => setShowNew(false)} />
    </div>
  )
}

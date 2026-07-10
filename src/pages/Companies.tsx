import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search, Trash2, Users, Upload, Menu, SlidersHorizontal } from 'lucide-react'
import { useCustomerStore } from '@/store/customerStore'
import { useDealStore } from '@/store/dealStore'
import { usePartnerStore } from '@/store/partnerStore'
import { useCurrency } from '@/utils/useCurrency'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { formatNumber } from '@/utils/formatters'
import { getCountryFlag } from '@/utils/countryFlags'
import { getOwnerInitials, getOwnerGradient, formatOwnerShort } from '@/utils/dealUtils'
import { CountrySelect } from '@/components/ui/CountrySelect'
import { ImportCustomersModal } from '@/components/companies/ImportCustomersModal'
import { OPEN_STAGES, CUSTOMER_HEALTHS, CUSTOMER_HEALTH_LABELS, CONTINENT_REGIONS, CONTINENT_REGION_LABELS } from '@/types'
import type { CustomerHealth, ContinentRegion } from '@/types'

const selectCls = 'w-full rounded-lg border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

const HEALTH_BADGE_COLOR: Record<CustomerHealth, 'green' | 'gray' | 'yellow' | 'red'> = {
  healthy: 'green', neutral: 'gray', at_risk: 'yellow', churn_risk: 'red',
}

const REGION_BADGE_COLOR: Record<ContinentRegion, 'blue' | 'purple' | 'green' | 'yellow'> = {
  NA: 'blue', APAC: 'purple', EMEA: 'green', LATAM: 'yellow',
}

const INDUSTRIES = ['Manufacturing', 'Technology', 'SaaS', 'Finance', 'Retail', 'Healthcare', 'Education', 'Real Estate', 'Other']

function NewCompanyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addCustomer } = useCustomerStore()
  const partners = usePartnerStore(s => s.partners)
  const [form, setForm] = useState({ company: '', country: '', region: '' as ContinentRegion | '', industry: '', address: '', size: '', website: '', systemsUsed: '', partnerId: '' })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  const reset = () => setForm({ company: '', country: '', region: '', industry: '', address: '', size: '', website: '', systemsUsed: '', partnerId: '' })
  const handleClose = () => { reset(); onClose() }

  const handleSave = () => {
    if (!form.company) return
    addCustomer({
      company: form.company, name: '', email: '', phone: '', address: form.address,
      country: form.country || undefined, region: form.region || undefined, industry: form.industry || undefined,
      size: form.size ? Number(form.size) : undefined, website: form.website || undefined,
      systemsUsed: form.systemsUsed || undefined, partnerId: form.partnerId || undefined, health: 'healthy',
      tags: [],
    })
    reset()
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title="New account">
      <div className="space-y-4">
        <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark -mt-2">Add a company to your accounts</p>

        <Input label="Company name" value={form.company} onChange={e => set('company', e.target.value)} placeholder="Acme Corp" />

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

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Industry</label>
          <select value={form.industry} onChange={e => set('industry', e.target.value)} className={`mt-1 ${selectCls}`}>
            <option value="">Select industry…</option>
            {INDUSTRIES.map(i => <option key={i} value={i}>{i}</option>)}
          </select>
        </div>

        <Input label="Address" value={form.address} onChange={e => set('address', e.target.value)} placeholder="123 Main St, City, Country" />

        <div className="grid grid-cols-2 gap-3">
          <Input label="Company size" type="number" min={0} value={form.size} onChange={e => set('size', e.target.value)} placeholder="e.g. 500" />
          <Input label="Website URL" value={form.website} onChange={e => set('website', e.target.value)} placeholder="www.acme.com" />
        </div>

        <Input label="Systems used" value={form.systemsUsed} onChange={e => set('systemsUsed', e.target.value)} placeholder="e.g. Salesforce, Slack" />

        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Partner</label>
          <select value={form.partnerId} onChange={e => set('partnerId', e.target.value)} className={`mt-1 ${selectCls}`}>
            <option value="">No partner</option>
            {partners.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!form.company}>Create account</Button>
        </div>
      </div>
    </Modal>
  )
}

export function Companies({ onMenuClick }: { onMenuClick: () => void }) {
  const { customers } = useCustomerStore()
  const deals = useDealStore(s => s.deals)
  const partners = usePartnerStore(s => s.partners)
  const fmt = useCurrency()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [showImport, setShowImport] = useState(false)
  const [showFilter, setShowFilter] = useState(false)
  const [industryFilter, setIndustryFilter] = useState('all')
  const [healthFilter, setHealthFilter] = useState<CustomerHealth | 'all'>('all')
  const [regionFilter, setRegionFilter] = useState<ContinentRegion | 'all'>('all')

  const industries = Array.from(new Set(customers.map(c => c.industry).filter(Boolean))) as string[]
  const filterActive = industryFilter !== 'all' || healthFilter !== 'all' || regionFilter !== 'all'

  const filtered = customers.filter(c => {
    if (industryFilter !== 'all' && c.industry !== industryFilter) return false
    if (healthFilter !== 'all' && c.health !== healthFilter) return false
    if (regionFilter !== 'all' && c.region !== regionFilter) return false
    const q = search.toLowerCase()
    if (q && !(c.company.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))) return false
    return true
  })

  const dealsFor = (id: string) => deals.filter(d => d.customerId === id)
  const pipelineFor = (id: string) => dealsFor(id).filter(d => OPEN_STAGES.includes(d.stage)).reduce((sum, d) => sum + d.value, 0)
  const partnerName = (id?: string) => partners.find(p => p.id === id)?.name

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
              <h2 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">Accounts</h2>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{customers.length} accounts</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-nimbus-muted dark:text-nimbus-muted-dark" />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search accounts"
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
                      <label className="text-xs font-medium text-nimbus-muted dark:text-nimbus-muted-dark">Industry</label>
                      <select value={industryFilter} onChange={e => setIndustryFilter(e.target.value)} className={`mt-1 ${selectCls}`}>
                        <option value="all">All Industries</option>
                        {industries.map(i => <option key={i} value={i}>{i}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-nimbus-muted dark:text-nimbus-muted-dark">Health</label>
                      <select value={healthFilter} onChange={e => setHealthFilter(e.target.value as CustomerHealth | 'all')} className={`mt-1 ${selectCls}`}>
                        <option value="all">All Health</option>
                        {CUSTOMER_HEALTHS.map(h => <option key={h} value={h}>{CUSTOMER_HEALTH_LABELS[h]}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-nimbus-muted dark:text-nimbus-muted-dark">Region</label>
                      <select value={regionFilter} onChange={e => setRegionFilter(e.target.value as ContinentRegion | 'all')} className={`mt-1 ${selectCls}`}>
                        <option value="all">All Regions</option>
                        {CONTINENT_REGIONS.map(r => <option key={r} value={r}>{CONTINENT_REGION_LABELS[r]}</option>)}
                      </select>
                    </div>
                    {filterActive && (
                      <button
                        onClick={() => { setIndustryFilter('all'); setHealthFilter('all'); setRegionFilter('all') }}
                        className="text-xs font-medium text-nimbus-accent hover:underline"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            <Button variant="secondary" size="sm" onClick={() => setShowImport(true)}>
              <Upload size={14} /> Import CSV / Excel
            </Button>
            <Button size="sm" onClick={() => setShowNew(true)}>
              <Plus size={14} /> New Account
            </Button>
          </div>
        </div>

        <div className="rounded-xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark overflow-hidden shrink-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-nimbus-header dark:bg-nimbus-header-dark border-b border-nimbus-border dark:border-nimbus-border-dark">
                <tr>
                  {['Account Name', 'Industry', 'Country', 'Region', 'Size', 'Partner', 'Contacts', 'Deals', 'Pipeline', 'Health', 'Owner'].map((h, i) => (
                    <th key={i} className="px-4 py-3 text-left font-mono font-medium text-nimbus-muted dark:text-nimbus-muted-dark text-[11px] uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id} className="border-b border-nimbus-border dark:border-nimbus-border-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors cursor-pointer" onClick={() => navigate(`/companies/${c.id}`)}>
                    <td className="px-4 py-3 font-medium text-nimbus-primary dark:text-nimbus-primary-dark">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 flex items-center justify-center text-[10px] font-semibold shrink-0">
                          {c.company.slice(0, 2).toUpperCase()}
                        </div>
                        <span className="hover:underline">{c.company}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark whitespace-nowrap">{c.industry ?? '—'}</td>
                    <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark whitespace-nowrap">
                      {c.country ? <span>{getCountryFlag(c.country)} {c.country}</span> : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {c.region ? <Badge label={CONTINENT_REGION_LABELS[c.region]} color={REGION_BADGE_COLOR[c.region]} /> : '—'}
                    </td>
                    <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark whitespace-nowrap">{c.size !== undefined ? formatNumber(c.size) : '—'}</td>
                    <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark whitespace-nowrap">{partnerName(c.partnerId) ?? '—'}</td>
                    <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark">{c.contacts.length}</td>
                    <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark">{dealsFor(c.id).length}</td>
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums text-nimbus-primary dark:text-nimbus-primary-dark whitespace-nowrap">{fmt(pipelineFor(c.id))}</td>
                    <td className="px-4 py-3">
                      {c.health ? <Badge label={CUSTOMER_HEALTH_LABELS[c.health]} color={HEALTH_BADGE_COLOR[c.health]} /> : '—'}
                    </td>
                    <td className="px-4 py-3">
                      {c.ownerName ? (
                        <div className="flex items-center gap-2 whitespace-nowrap">
                          <div
                            className="h-6 w-6 rounded-full flex items-center justify-center text-white text-[9px] font-semibold shrink-0"
                            style={{ background: getOwnerGradient(c.ownerName) }}
                          >
                            {getOwnerInitials(c.ownerName)}
                          </div>
                          <span className="text-nimbus-secondary dark:text-nimbus-secondary-dark">{formatOwnerShort(c.ownerName)}</span>
                        </div>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={11} className="px-4 py-12 text-center">
                      <Users className="h-8 w-8 text-nimbus-icon dark:text-nimbus-icon-dark mx-auto mb-2" />
                      <p className="text-nimbus-muted dark:text-nimbus-muted-dark">No accounts found</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <NewCompanyModal open={showNew} onClose={() => setShowNew(false)} />

      <ImportCustomersModal open={showImport} onClose={() => setShowImport(false)} />
    </div>
  )
}

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Search, Users, Plus, Menu, Pencil, Trash2 } from 'lucide-react'
import { useCustomerStore } from '@/store/customerStore'
import { useAccountStore } from '@/store/accountStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { getOwnerInitials, getOwnerGradient, formatOwnerShort } from '@/utils/dealUtils'
import { formatRelativeShort } from '@/utils/formatters'
import { CONTACT_STAKEHOLDER_TYPES, CONTACT_STAKEHOLDER_LABELS } from '@/types'
import type { ContactStakeholderType } from '@/types'

const selectCls = 'w-full rounded-lg border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

const STAKEHOLDER_BADGE_COLOR: Record<ContactStakeholderType, 'green' | 'blue' | 'purple' | 'yellow'> = {
  champion: 'green', decision_maker: 'blue', point_of_contact: 'purple', influencer: 'yellow',
}

function NewContactModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { customers, addContact } = useCustomerStore()
  const { firstName, lastName } = useAccountStore(s => s.settings)
  const ownerLabel = formatOwnerShort(`${firstName} ${lastName}`.trim())
  const [form, setForm] = useState({ customerId: '', name: '', role: '', email: '', phone: '', stakeholderType: '' as ContactStakeholderType | '' })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  const reset = () => setForm({ customerId: '', name: '', role: '', email: '', phone: '', stakeholderType: '' })
  const handleClose = () => { reset(); onClose() }

  const handleSave = () => {
    if (!form.customerId || !form.name) return
    addContact(form.customerId, {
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
            <select value={form.customerId} onChange={e => set('customerId', e.target.value)} className={`mt-1 ${selectCls}`}>
              <option value="">Select company…</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.company}</option>)}
            </select>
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
            <input value={ownerLabel} disabled className={`mt-1 ${selectCls} opacity-70 cursor-not-allowed`} />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={!form.customerId || !form.name}>Create contact</Button>
        </div>
      </div>
    </Modal>
  )
}

interface EditableContact {
  id: string
  companyId: string
  companyName: string
  ownerName?: string
  name: string
  role: string
  email: string
  phone: string
  stakeholderType?: ContactStakeholderType
}

function EditContactModal({ contact, onClose }: { contact: EditableContact | null; onClose: () => void }) {
  const { updateContact, deleteContact } = useCustomerStore()
  const [form, setForm] = useState({ name: '', role: '', email: '', phone: '', stakeholderType: '' as ContactStakeholderType | '' })
  const set = (k: keyof typeof form, v: string) => setForm(f => ({ ...f, [k]: v }))

  useEffect(() => {
    if (contact) {
      setForm({ name: contact.name, role: contact.role, email: contact.email, phone: contact.phone, stakeholderType: contact.stakeholderType ?? '' })
    }
  }, [contact])

  if (!contact) return null

  const handleSave = () => {
    if (!form.name) return
    updateContact(contact.companyId, contact.id, {
      name: form.name, role: form.role, email: form.email, phone: form.phone,
      stakeholderType: form.stakeholderType || undefined,
    })
    onClose()
  }

  const handleDelete = () => {
    deleteContact(contact.companyId, contact.id)
    onClose()
  }

  return (
    <Modal open={Boolean(contact)} onClose={onClose} title="Edit contact">
      <div className="space-y-4">
        <Input label="Full name" value={form.name} onChange={e => set('name', e.target.value)} placeholder="Jane Doe" />

        <div className="grid grid-cols-2 gap-3">
          <Input label="Job title" value={form.role} onChange={e => set('role', e.target.value)} placeholder="VP Sales" />
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Company</label>
            <input value={contact.companyName} disabled className={`mt-1 ${selectCls} opacity-70 cursor-not-allowed`} />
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
            <input value={formatOwnerShort(contact.ownerName)} disabled className={`mt-1 ${selectCls} opacity-70 cursor-not-allowed`} />
          </div>
        </div>

        <div className="flex justify-between items-center gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
          <button onClick={handleDelete} className="text-sm font-medium text-nimbus-danger hover:underline flex items-center gap-1.5">
            <Trash2 size={13} /> Delete Contact
          </button>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave} disabled={!form.name}>Save</Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}

export function Contacts({ onMenuClick }: { onMenuClick: () => void }) {
  const { customers, deleteContact } = useCustomerStore()
  const [search, setSearch] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [editingContact, setEditingContact] = useState<EditableContact | null>(null)

  const allContacts = customers.flatMap(c =>
    c.contacts.map(contact => ({ ...contact, companyId: c.id, companyName: c.company, ownerName: c.ownerName }))
  )

  const filtered = allContacts.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.companyName.toLowerCase().includes(search.toLowerCase()) ||
    c.email.toLowerCase().includes(search.toLowerCase())
  )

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
              <h2 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">Contacts</h2>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{allContacts.length} people</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-nimbus-muted dark:text-nimbus-muted-dark" />
              <input
                value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search contacts"
                className="w-44 sm:w-56 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark pl-9 pr-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none placeholder-nimbus-muted dark:placeholder-nimbus-muted-dark"
              />
            </div>
            <Button size="sm" onClick={() => setShowNew(true)}>
              <Plus size={14} /> New Contact
            </Button>
          </div>
        </div>

        <div className="rounded-xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark overflow-hidden shrink-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-nimbus-header dark:bg-nimbus-header-dark border-b border-nimbus-border dark:border-nimbus-border-dark">
                <tr>
                  {['Name', 'Email', 'Title', 'Company', 'Last Activity', 'Owner', ''].map((h, i) => (
                    <th key={i} className="px-4 py-3 text-left font-mono font-medium text-nimbus-muted dark:text-nimbus-muted-dark text-[11px] uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(c => (
                  <tr key={c.id} className="border-b border-nimbus-border dark:border-nimbus-border-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="h-8 w-8 rounded-full flex items-center justify-center text-white text-[10px] font-semibold shrink-0"
                          style={{ background: getOwnerGradient(c.name) }}
                        >
                          {getOwnerInitials(c.name)}
                        </div>
                        <span className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark whitespace-nowrap">{c.name}</span>
                        {c.stakeholderType && (
                          <Badge label={CONTACT_STAKEHOLDER_LABELS[c.stakeholderType]} color={STAKEHOLDER_BADGE_COLOR[c.stakeholderType]} />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-nimbus-muted dark:text-nimbus-muted-dark">{c.email || '—'}</td>
                    <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark whitespace-nowrap">{c.role || '—'}</td>
                    <td className="px-4 py-3">
                      <Link to={`/companies/${c.companyId}`} className="text-nimbus-accent hover:underline">{c.companyName}</Link>
                    </td>
                    <td className="px-4 py-3 text-nimbus-muted dark:text-nimbus-muted-dark whitespace-nowrap">{c.lastActivityAt ? formatRelativeShort(c.lastActivityAt) : '—'}</td>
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
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1 justify-end">
                        <button
                          onClick={() => setEditingContact({ id: c.id, companyId: c.companyId, companyName: c.companyName, ownerName: c.ownerName, name: c.name, role: c.role, email: c.email, phone: c.phone, stakeholderType: c.stakeholderType })}
                          className="rounded-lg p-1.5 text-nimbus-icon dark:text-nimbus-icon-dark hover:text-nimbus-accent hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors"
                          title="Edit contact"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => deleteContact(c.companyId, c.id)}
                          className="rounded-lg p-1.5 text-nimbus-icon dark:text-nimbus-icon-dark hover:text-nimbus-danger hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors"
                          title="Delete contact"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center">
                      <Users className="h-8 w-8 text-nimbus-icon dark:text-nimbus-icon-dark mx-auto mb-2" />
                      <p className="text-nimbus-muted dark:text-nimbus-muted-dark">No contacts found</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <NewContactModal open={showNew} onClose={() => setShowNew(false)} />
      <EditContactModal contact={editingContact} onClose={() => setEditingContact(null)} />
    </div>
  )
}

import { useState } from 'react'
import { Upload, AlertCircle, CheckCircle2, Copy } from 'lucide-react'
import { useCustomerStore } from '@/store/customerStore'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { parseImportFile, mapRowsToCustomers, findDuplicate, mergeCustomerFields } from '@/utils/importUtils'
import type { ImportCustomerRow } from '@/utils/importUtils'
import type { Customer } from '@/types'

type Step = 'upload' | 'preview'
type RowAction = 'create' | 'skip' | 'merge'

export function ImportCustomersModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { customers, addCustomers, updateCustomer } = useCustomerStore()
  const [step, setStep] = useState<Step>('upload')
  const [fileName, setFileName] = useState('')
  const [valid, setValid] = useState<ImportCustomerRow[]>([])
  const [invalid, setInvalid] = useState<{ row: number; reason: string }[]>([])
  const [duplicates, setDuplicates] = useState<(Customer | undefined)[]>([])
  const [actions, setActions] = useState<RowAction[]>([])
  const [parsing, setParsing] = useState(false)
  const [parseError, setParseError] = useState('')

  const reset = () => {
    setStep('upload')
    setFileName('')
    setValid([])
    setInvalid([])
    setDuplicates([])
    setActions([])
    setParseError('')
  }

  const handleClose = () => { reset(); onClose() }

  const handleFile = async (file: File) => {
    setParsing(true)
    setParseError('')
    setFileName(file.name)
    try {
      const { rows } = await parseImportFile(file)
      const { valid: v, invalid: inv } = mapRowsToCustomers(rows)
      const dupes = v.map(row => findDuplicate(row, customers))
      setValid(v)
      setInvalid(inv)
      setDuplicates(dupes)
      setActions(dupes.map(d => d ? 'skip' : 'create'))
      setStep('preview')
    } catch (e) {
      setParseError(e instanceof Error ? e.message : 'Failed to parse file.')
    } finally {
      setParsing(false)
    }
  }

  const toggleMerge = (i: number, merge: boolean) => {
    setActions(a => a.map((act, idx) => idx === i ? (merge ? 'merge' : 'skip') : act))
  }

  const handleConfirm = () => {
    const toCreate = valid.filter((_, i) => actions[i] === 'create')
    if (toCreate.length > 0) addCustomers(toCreate)

    valid.forEach((row, i) => {
      if (actions[i] !== 'merge') return
      const existing = duplicates[i]
      if (!existing) return
      const patch = mergeCustomerFields(existing, row)
      if (Object.keys(patch).length > 0) updateCustomer(existing.id, patch)
    })

    handleClose()
  }

  const duplicateCount = duplicates.filter(Boolean).length
  const createCount = actions.filter(a => a === 'create').length
  const mergeCount = actions.filter(a => a === 'merge').length

  return (
    <Modal open={open} onClose={handleClose} title="Import Companies" size="xl">
      {step === 'upload' && (
        <div className="space-y-4">
          <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark">
            Upload a CSV or Excel file with columns like Company, Contact, Email, Phone, Address, Country, Region, Industry, Size, Website, Systems Used, Health, Tags. Only "Company" is required.
          </p>
          <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-nimbus-border dark:border-nimbus-border-dark p-10 cursor-pointer hover:border-nimbus-accent transition-colors">
            <Upload className="h-8 w-8 text-nimbus-icon dark:text-nimbus-icon-dark" />
            <span className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark">
              {parsing ? 'Parsing…' : fileName || 'Click to choose a .csv or .xlsx file'}
            </span>
            <input
              type="file" accept=".csv,.xlsx,.xls" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
            />
          </label>
          {parseError && <p className="text-sm text-nimbus-danger">{parseError}</p>}
          <div className="flex justify-end pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
            <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          </div>
        </div>
      )}

      {step === 'preview' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge label={`${createCount} new`} color="green" />
            {duplicateCount > 0 && <Badge label={`${duplicateCount} duplicate${duplicateCount === 1 ? '' : 's'} found`} color="yellow" />}
            {mergeCount > 0 && <Badge label={`${mergeCount} will merge`} color="blue" />}
            {invalid.length > 0 && <Badge label={`${invalid.length} skipped`} color="red" />}
          </div>

          {duplicateCount > 0 && (
            <div className="rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-header dark:bg-nimbus-header-dark p-3 text-xs text-nimbus-secondary dark:text-nimbus-secondary-dark flex items-start gap-1.5">
              <Copy size={12} className="shrink-0 mt-0.5" />
              Rows highlighted below already exist in your Accounts by company name. By default they're skipped — check "Merge" to fill in any blank fields on the existing record without overwriting what's already there.
            </div>
          )}

          {invalid.length > 0 && (
            <div className="rounded-xl border border-nimbus-danger/30 bg-nimbus-danger/5 p-3 space-y-1 max-h-32 overflow-y-auto">
              {invalid.map((e, i) => (
                <p key={i} className="text-xs text-nimbus-danger flex items-center gap-1.5">
                  <AlertCircle size={12} className="shrink-0" /> {e.reason}
                </p>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-nimbus-border dark:border-nimbus-border-dark overflow-hidden">
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-nimbus-header dark:bg-nimbus-header-dark border-b border-nimbus-border dark:border-nimbus-border-dark sticky top-0">
                  <tr>
                    {['', 'Company', 'Contact', 'Email', 'Phone', 'Country', 'Region', 'Industry', 'Size', 'Website', 'Systems Used', 'Health', 'Tags'].map(h => (
                      <th key={h} className="px-3 py-2 text-left font-mono font-medium text-nimbus-muted dark:text-nimbus-muted-dark text-[11px] uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {valid.map((row, i) => {
                    const isDuplicate = !!duplicates[i]
                    return (
                      <tr key={i} className={`border-b border-nimbus-border dark:border-nimbus-border-dark ${isDuplicate ? 'bg-nimbus-amber/5' : ''}`}>
                        <td className="px-3 py-2">
                          {isDuplicate && (
                            <label className="flex items-center gap-1.5 text-[11px] text-nimbus-secondary dark:text-nimbus-secondary-dark whitespace-nowrap cursor-pointer">
                              <input
                                type="checkbox"
                                checked={actions[i] === 'merge'}
                                onChange={e => toggleMerge(i, e.target.checked)}
                                className="h-3.5 w-3.5 rounded border-nimbus-border dark:border-nimbus-border-dark text-nimbus-accent focus:ring-nimbus-accent"
                              />
                              Merge
                            </label>
                          )}
                        </td>
                        <td className="px-3 py-2 font-medium text-nimbus-primary dark:text-nimbus-primary-dark">
                          {row.company}
                          {isDuplicate && <span className="ml-1.5 text-[10px] text-nimbus-amber font-normal">duplicate</span>}
                        </td>
                        <td className="px-3 py-2 text-nimbus-secondary dark:text-nimbus-secondary-dark">{row.name || '—'}</td>
                        <td className="px-3 py-2 text-nimbus-muted dark:text-nimbus-muted-dark">{row.email || '—'}</td>
                        <td className="px-3 py-2 text-nimbus-muted dark:text-nimbus-muted-dark">{row.phone || '—'}</td>
                        <td className="px-3 py-2 text-nimbus-muted dark:text-nimbus-muted-dark">{row.country || '—'}</td>
                        <td className="px-3 py-2 text-nimbus-muted dark:text-nimbus-muted-dark">{row.region || '—'}</td>
                        <td className="px-3 py-2 text-nimbus-muted dark:text-nimbus-muted-dark">{row.industry || '—'}</td>
                        <td className="px-3 py-2 text-nimbus-muted dark:text-nimbus-muted-dark">{row.size ?? '—'}</td>
                        <td className="px-3 py-2 text-nimbus-muted dark:text-nimbus-muted-dark">{row.website || '—'}</td>
                        <td className="px-3 py-2 text-nimbus-muted dark:text-nimbus-muted-dark">{row.systemsUsed || '—'}</td>
                        <td className="px-3 py-2 text-nimbus-muted dark:text-nimbus-muted-dark">{row.health || '—'}</td>
                        <td className="px-3 py-2 text-nimbus-muted dark:text-nimbus-muted-dark">{row.tags.join(', ') || '—'}</td>
                      </tr>
                    )
                  })}
                  {valid.length === 0 && (
                    <tr><td colSpan={13} className="px-3 py-8 text-center text-nimbus-muted dark:text-nimbus-muted-dark">No valid rows found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
            <Button variant="secondary" onClick={() => setStep('upload')}>Back</Button>
            <Button onClick={handleConfirm} disabled={createCount === 0 && mergeCount === 0}>
              <CheckCircle2 size={14} />
              {createCount > 0 && `Import ${createCount} ${createCount === 1 ? 'Company' : 'Companies'}`}
              {createCount > 0 && mergeCount > 0 && ', '}
              {mergeCount > 0 && `Merge ${mergeCount}`}
              {createCount === 0 && mergeCount === 0 && 'Nothing to import'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

import { useState } from 'react'
import { Upload, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useCustomerStore } from '@/store/customerStore'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Badge } from '@/components/ui/Badge'
import { parseImportFile, mapRowsToCustomers } from '@/utils/importUtils'
import type { ImportCustomerRow } from '@/utils/importUtils'

type Step = 'upload' | 'preview'

export function ImportCustomersModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addCustomers } = useCustomerStore()
  const [step, setStep] = useState<Step>('upload')
  const [fileName, setFileName] = useState('')
  const [valid, setValid] = useState<ImportCustomerRow[]>([])
  const [invalid, setInvalid] = useState<{ row: number; reason: string }[]>([])
  const [parsing, setParsing] = useState(false)
  const [parseError, setParseError] = useState('')

  const reset = () => {
    setStep('upload')
    setFileName('')
    setValid([])
    setInvalid([])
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
      setValid(v)
      setInvalid(inv)
      setStep('preview')
    } catch (e) {
      setParseError(e instanceof Error ? e.message : 'Failed to parse file.')
    } finally {
      setParsing(false)
    }
  }

  const handleConfirm = () => {
    if (valid.length > 0) addCustomers(valid)
    handleClose()
  }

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
            <Badge label={`${valid.length} ready to import`} color="green" />
            {invalid.length > 0 && <Badge label={`${invalid.length} skipped`} color="red" />}
          </div>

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
                    {['Company', 'Contact', 'Email', 'Phone', 'Country', 'Region', 'Industry', 'Size', 'Website', 'Systems Used', 'Health', 'Tags'].map(h => (
                      <th key={h} className="px-3 py-2 text-left font-mono font-medium text-nimbus-muted dark:text-nimbus-muted-dark text-[11px] uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {valid.map((row, i) => (
                    <tr key={i} className="border-b border-nimbus-border dark:border-nimbus-border-dark">
                      <td className="px-3 py-2 font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{row.company}</td>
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
                  ))}
                  {valid.length === 0 && (
                    <tr><td colSpan={12} className="px-3 py-8 text-center text-nimbus-muted dark:text-nimbus-muted-dark">No valid rows found</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-nimbus-border dark:border-nimbus-border-dark">
            <Button variant="secondary" onClick={() => setStep('upload')}>Back</Button>
            <Button onClick={handleConfirm} disabled={valid.length === 0}>
              <CheckCircle2 size={14} /> Import {valid.length} {valid.length === 1 ? 'Company' : 'Companies'}
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

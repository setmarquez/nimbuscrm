import { Fragment } from 'react'
import { Trash2 } from 'lucide-react'
import { useCustomerStore } from '@/store/customerStore'
import { useCurrency } from '@/utils/useCurrency'
import { DEAL_STAGES } from '@/types'
import type { Deal } from '@/types'
import { STAGE_LABELS, STAGE_COLOR_HEX, getProbability, getOwnerInitials, getOwnerGradient, formatOwnerShort } from '@/utils/dealUtils'
import { formatDateShort } from '@/utils/formatters'
import { getCountryFlag } from '@/utils/countryFlags'

interface DealsTableGroupedProps {
  deals: Deal[]
  onSelect: (deal: Deal) => void
  onDelete: (id: string) => void
}

export function DealsTableGrouped({ deals, onSelect, onDelete }: DealsTableGroupedProps) {
  const customers = useCustomerStore(s => s.customers)
  const fmt = useCurrency()

  return (
    <div className="rounded-xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark overflow-hidden shrink-0">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-nimbus-header dark:bg-nimbus-header-dark border-b border-nimbus-border dark:border-nimbus-border-dark">
            <tr>
              {['Deal / Company', 'Value', 'Country', 'Probability', 'Owner', 'Close Date', ''].map((h, i) => (
                <th key={i} className={`px-4 py-3 font-mono font-medium text-nimbus-muted dark:text-nimbus-muted-dark text-[11px] uppercase tracking-wider ${i === 1 ? 'text-right' : 'text-left'}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DEAL_STAGES.map(stage => {
              const stageDeals = deals.filter(d => d.stage === stage)
              if (stageDeals.length === 0) return null
              const stageTotal = stageDeals.reduce((sum, d) => sum + d.value, 0)
              const color = STAGE_COLOR_HEX[stage]
              return (
                <Fragment key={stage}>
                  <tr className="bg-nimbus-header dark:bg-nimbus-header-dark">
                    <td colSpan={7} className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                        <span className="text-sm font-semibold text-nimbus-primary dark:text-nimbus-primary-dark">{STAGE_LABELS[stage]}</span>
                        <span className="text-xs font-mono text-nimbus-muted dark:text-nimbus-muted-dark">{stageDeals.length} deals</span>
                        <span className="text-sm font-mono font-bold tabular-nums" style={{ color }}>{fmt(stageTotal)}</span>
                      </div>
                    </td>
                  </tr>
                  {stageDeals.map(d => {
                    const probability = getProbability(d)
                    const country = customers.find(c => c.id === d.customerId)?.country
                    return (
                      <tr key={d.id} className="border-b border-nimbus-border dark:border-nimbus-border-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark transition-colors cursor-pointer" onClick={() => onSelect(d)}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="h-8 w-8 rounded-lg bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 flex items-center justify-center text-[10px] font-semibold shrink-0">
                              {getOwnerInitials(d.customerName)}
                            </div>
                            <div className="min-w-0">
                              <p className="font-medium text-nimbus-primary dark:text-nimbus-primary-dark truncate hover:underline">{d.title}</p>
                              <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark truncate">{d.customerName}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-nimbus-primary dark:text-nimbus-primary-dark whitespace-nowrap">{fmt(d.value)}</td>
                        <td className="px-4 py-3 text-nimbus-secondary dark:text-nimbus-secondary-dark whitespace-nowrap">
                          {country ? <span>{getCountryFlag(country)} {country}</span> : <span className="text-nimbus-muted dark:text-nimbus-muted-dark">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2 w-28">
                            <div className="h-1.5 flex-1 rounded-full bg-nimbus-border dark:bg-nimbus-border-dark overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${probability}%`, backgroundColor: color }} />
                            </div>
                            <span className="text-xs font-mono text-nimbus-secondary dark:text-nimbus-secondary-dark w-8 text-right">{probability}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div
                              className="h-6 w-6 rounded-full flex items-center justify-center text-white text-[9px] font-semibold shrink-0"
                              style={{ background: getOwnerGradient(d.ownerName) }}
                            >
                              {getOwnerInitials(d.ownerName)}
                            </div>
                            <span className="text-nimbus-secondary dark:text-nimbus-secondary-dark truncate">{formatOwnerShort(d.ownerName)}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-nimbus-muted dark:text-nimbus-muted-dark whitespace-nowrap">
                          {d.expectedCloseDate ? formatDateShort(d.expectedCloseDate) : '—'}
                        </td>
                        <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                          <button onClick={() => onDelete(d.id)} className="text-nimbus-icon dark:text-nimbus-icon-dark hover:text-nimbus-danger transition-colors">
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </Fragment>
              )
            })}
            {deals.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center text-nimbus-muted dark:text-nimbus-muted-dark">No deals found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

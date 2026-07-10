import { useState } from 'react'
import { AlertCircle, Ban } from 'lucide-react'
import { useDealStore } from '@/store/dealStore'
import { useCurrency } from '@/utils/useCurrency'
import { DEAL_STAGES } from '@/types'
import type { Deal, DealStage } from '@/types'
import { STAGE_LABELS, STAGE_COLOR_HEX, isStale, daysSinceActivity, getProbability, getOwnerInitials, getOwnerGradient } from '@/utils/dealUtils'

interface DealsKanbanProps {
  deals: Deal[]
  onSelect: (deal: Deal) => void
}

function DealCard({ deal, onSelect, onDragStart }: {
  deal: Deal
  onSelect: (deal: Deal) => void
  onDragStart: (e: React.DragEvent, dealId: string) => void
}) {
  const fmt = useCurrency()
  const { moveStage } = useDealStore()
  const stale = isStale(deal)
  const stageColor = STAGE_COLOR_HEX[deal.stage]
  const probability = getProbability(deal)

  return (
    <div
      draggable
      onDragStart={e => onDragStart(e, deal.id)}
      onClick={() => onSelect(deal)}
      className="rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark p-3 space-y-2.5 cursor-grab active:cursor-grabbing hover:border-nimbus-accent/40 transition-colors"
    >
      <div className="flex items-start justify-between gap-2">
        <p className="font-semibold text-[13.5px] text-nimbus-primary dark:text-nimbus-primary-dark line-clamp-2 hover:underline">{deal.title}</p>
        {deal.disqualified && (
          <span title="Disqualified">
            <Ban size={14} className="text-nimbus-muted dark:text-nimbus-muted-dark shrink-0 mt-0.5" />
          </span>
        )}
      </div>
      <p className="text-[11.5px] text-nimbus-muted dark:text-nimbus-muted-dark -mt-1.5">{deal.customerName}{deal.contactName ? ` · ${deal.contactName}` : ''}</p>

      <div className="h-[5px] rounded-full bg-nimbus-border dark:bg-nimbus-border-dark overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${probability}%`, backgroundColor: stageColor }} />
      </div>

      <div className="flex items-center justify-between">
        <span className="font-mono font-bold text-sm tabular-nums text-nimbus-primary dark:text-nimbus-primary-dark">{fmt(deal.value)}</span>
        <div
          className="h-[23px] w-[23px] rounded-full flex items-center justify-center text-white text-[9px] font-semibold shrink-0"
          style={{ background: getOwnerGradient(deal.ownerName) }}
          title={deal.ownerName}
        >
          {getOwnerInitials(deal.ownerName)}
        </div>
      </div>

      {stale && (
        <span className="inline-flex items-center gap-1 text-[11px] text-nimbus-amber">
          <AlertCircle size={11} /> {daysSinceActivity(deal)}d inactive
        </span>
      )}

      <select
        value={deal.stage}
        onClick={e => e.stopPropagation()}
        onChange={e => moveStage(deal.id, e.target.value as DealStage)}
        className="w-full text-xs rounded-lg border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-page dark:bg-nimbus-page-dark text-nimbus-secondary dark:text-nimbus-secondary-dark px-2 py-1 focus:border-nimbus-accent focus:outline-none"
      >
        {DEAL_STAGES.map(s => <option key={s} value={s}>{STAGE_LABELS[s]}</option>)}
      </select>
    </div>
  )
}

export function DealsKanban({ deals, onSelect }: DealsKanbanProps) {
  const { moveStage } = useDealStore()
  const fmt = useCurrency()
  const [dragOverStage, setDragOverStage] = useState<DealStage | null>(null)

  const onDragStart = (e: React.DragEvent, dealId: string) => {
    e.dataTransfer.setData('text/plain', dealId)
  }

  const onDrop = (e: React.DragEvent, stage: DealStage) => {
    e.preventDefault()
    setDragOverStage(null)
    const dealId = e.dataTransfer.getData('text/plain')
    if (dealId) moveStage(dealId, stage)
  }

  return (
    <div className="flex-1 overflow-x-auto">
      <div className="flex gap-4 h-full min-w-max px-1 pb-2">
        {DEAL_STAGES.map(stage => {
          const stageDeals = deals.filter(d => d.stage === stage)
          const stageValue = stageDeals.reduce((sum, d) => sum + d.value, 0)
          const color = STAGE_COLOR_HEX[stage]
          return (
            <div
              key={stage}
              onDragOver={e => { e.preventDefault(); setDragOverStage(stage) }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={e => onDrop(e, stage)}
              className={`w-72 shrink-0 rounded-xl border p-3 flex flex-col gap-3 transition-colors ${
                dragOverStage === stage
                  ? 'border-nimbus-accent bg-nimbus-accent/5'
                  : 'border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-header dark:bg-nimbus-header-dark'
              }`}
            >
              <div className="flex items-center gap-2 px-1">
                <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                <p className="text-sm font-semibold text-nimbus-primary dark:text-nimbus-primary-dark">{STAGE_LABELS[stage]}</p>
                <span className="ml-auto text-[11px] font-mono font-bold" style={{ color }}>{fmt(stageValue)}</span>
              </div>
              <div className="flex flex-col gap-2 overflow-y-auto min-h-[80px]">
                {stageDeals.map(deal => (
                  <DealCard key={deal.id} deal={deal} onSelect={onSelect} onDragStart={onDragStart} />
                ))}
                {stageDeals.length === 0 && (
                  <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark text-center py-6">No deals</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

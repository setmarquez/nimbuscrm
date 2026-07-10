import { differenceInDays, parseISO } from 'date-fns'
import type { Deal, DealStage, DerivedDealStatus } from '@/types'

// Single source of truth for how many days without activity before an open deal is considered "inactive"
export const STALE_THRESHOLD_DAYS = 14

export function daysSinceActivity(deal: Deal, now: Date = new Date()): number {
  return differenceInDays(now, parseISO(deal.lastActivityAt))
}

export function isStale(deal: Deal, now: Date = new Date()): boolean {
  return daysSinceActivity(deal, now) > STALE_THRESHOLD_DAYS
}

export function getDerivedStatus(deal: Deal, now: Date = new Date()): DerivedDealStatus {
  if (deal.stage === 'won') return 'won'
  if (deal.stage === 'lost') return 'lost'
  if (deal.disqualified) return 'inactive'
  return isStale(deal, now) ? 'inactive' : 'active'
}

export const DEFAULT_STAGE_PROBABILITY: Record<DealStage, number> = {
  lead: 10,
  qualified: 30,
  proposal: 60,
  negotiation: 80,
  won: 100,
  lost: 0,
}

export function getProbability(deal: Deal): number {
  return deal.probability ?? DEFAULT_STAGE_PROBABILITY[deal.stage]
}

export const STAGE_LABELS: Record<DealStage, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  proposal: 'Proposal',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
}

export const STATUS_LABELS: Record<DerivedDealStatus, string> = {
  active: 'Active',
  inactive: 'Inactive',
  won: 'Won',
  lost: 'Lost',
}

// Hex accents used for stage dots, progress bars, and stage-total text (Nimbus palette)
export const STAGE_COLOR_HEX: Record<DealStage, string> = {
  lead: '#9aa0aa',
  qualified: '#2f6bed',
  proposal: '#9333ea',
  negotiation: '#e0a021',
  won: '#3aae6a',
  lost: '#c9503a',
}

const OWNER_GRADIENTS: [string, string][] = [
  ['#5b8def', '#2f6bed'],
  ['#f2a65a', '#e0812b'],
  ['#6ee7c9', '#20a37c'],
  ['#f0819a', '#d94f70'],
  ['#c4a6f5', '#8b5cf6'],
  ['#7fd0e6', '#2094b8'],
]

function hashString(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) >>> 0
  return hash
}

export function getOwnerInitials(name: string | undefined | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  return parts.slice(0, 2).map(p => p[0].toUpperCase()).join('')
}

export function getOwnerGradient(name: string | undefined | null): string {
  const [from, to] = OWNER_GRADIENTS[hashString(name ?? '') % OWNER_GRADIENTS.length]
  return `linear-gradient(135deg, ${from}, ${to})`
}

// "Maya Reyes" -> "Maya R."
export function formatOwnerShort(name: string | undefined | null): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '—'
  if (parts.length === 1) return parts[0]
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`
}

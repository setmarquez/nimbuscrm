export interface LineItem {
  productId: string
  productName: string
  sku: string
  qty: number
  unitPrice: number
}

export type PaymentStatus = 'paid' | 'unpaid' | 'partial'

export interface Sale {
  id: string
  date: string // ISO string
  customerId: string
  customerName: string
  lineItems: LineItem[]
  total: number
  notes: string
  paymentStatus: PaymentStatus
}

export interface Product {
  id: string
  name: string
  sku: string
  category: string
  unitPrice: number
  cost: number
  stock: number
}

export interface Note {
  id: string
  date: string
  body: string
}

export type ContactStakeholderType = 'champion' | 'decision_maker' | 'point_of_contact' | 'influencer'
export const CONTACT_STAKEHOLDER_TYPES: ContactStakeholderType[] = ['champion', 'decision_maker', 'point_of_contact', 'influencer']
export const CONTACT_STAKEHOLDER_LABELS: Record<ContactStakeholderType, string> = {
  champion: 'Champion',
  decision_maker: 'Decision Maker',
  point_of_contact: 'Point of Contact',
  influencer: 'Influencer',
}

export interface Contact {
  id: string
  name: string
  role: string // job title, e.g. "VP Engineering"
  email: string
  phone: string
  stakeholderType?: ContactStakeholderType
  lastActivityAt?: string // ISO string
}

export type CustomerHealth = 'healthy' | 'neutral' | 'at_risk' | 'churn_risk'
export const CUSTOMER_HEALTHS: CustomerHealth[] = ['healthy', 'neutral', 'at_risk', 'churn_risk']
export const CUSTOMER_HEALTH_LABELS: Record<CustomerHealth, string> = {
  healthy: 'Healthy',
  neutral: 'Neutral',
  at_risk: 'At risk',
  churn_risk: 'Churn risk',
}

export type ContinentRegion = 'NA' | 'APAC' | 'EMEA' | 'LATAM'
export const CONTINENT_REGIONS: ContinentRegion[] = ['NA', 'APAC', 'EMEA', 'LATAM']
export const CONTINENT_REGION_LABELS: Record<ContinentRegion, string> = {
  NA: 'NA',
  APAC: 'APAC',
  EMEA: 'EMEA',
  LATAM: 'LATAM',
}

export interface Customer {
  id: string
  company: string
  name: string
  email: string
  phone: string
  address: string
  country?: string // country name, shown with a flag on the Opportunities/Accounts tables
  region?: ContinentRegion // continent-level grouping: NA / APAC / EMEA / LATAM
  industry?: string
  size?: number // employee count
  website?: string
  systemsUsed?: string
  health?: CustomerHealth
  partnerId?: string // channel partner referring/supporting this account, if any
  ownerName?: string // internal rep who owns the account; defaults to the account holder (single-user app)
  tags: string[]
  notes: Note[]
  contacts: Contact[]
  createdAt: string
}

export type Period = 'daily' | 'weekly' | 'monthly' | 'yearly'

export type DealStage = 'lead' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'

export const DEAL_STAGES: DealStage[] = ['lead', 'qualified', 'proposal', 'negotiation', 'won', 'lost']
export const OPEN_STAGES: DealStage[] = ['lead', 'qualified', 'proposal', 'negotiation']

export type DealSource = 'referral' | 'website' | 'cold-outreach' | 'event' | 'partner' | 'inbound' | 'other'

export const DEAL_SOURCES: DealSource[] = ['referral', 'website', 'cold-outreach', 'event', 'partner', 'inbound', 'other']

export type DerivedDealStatus = 'active' | 'inactive' | 'won' | 'lost'

export interface Deal {
  id: string
  title: string
  customerId: string
  customerName: string // denormalized snapshot, same convention as Sale.customerName — not cascaded on rename/delete
  contactId?: string
  contactName?: string // denormalized snapshot, same convention
  value: number
  stage: DealStage
  probability?: number // 0-100 manual override; falls back to a per-stage default if unset
  source: DealSource
  expectedCloseDate?: string // ISO string
  createdAt: string // ISO string
  lastActivityAt: string // ISO string, bumped on edit/stage-move/note-add
  disqualified: boolean // manual "mark cold" override for open-stage deals
  ownerName: string // internal rep who owns the deal; defaults to the account holder (single-user app)
  productProposed?: string
  notes: Note[]
}

export type CalendarEventType = 'meeting' | 'call' | 'follow-up' | 'task' | 'other'
export const CALENDAR_EVENT_TYPES: CalendarEventType[] = ['meeting', 'call', 'follow-up', 'task', 'other']

export type CalendarEventPriority = 'urgent' | 'high' | 'medium' | 'low'
export const CALENDAR_EVENT_PRIORITIES: CalendarEventPriority[] = ['urgent', 'high', 'medium', 'low']

export interface CalendarEvent {
  id: string
  title: string
  type: CalendarEventType
  priority: CalendarEventPriority
  start: string // ISO string
  end: string // ISO string
  allDay: boolean
  dealId?: string
  dealTitle?: string // denormalized snapshot, same convention as Deal.customerName — not cascaded on rename/delete
  customerId?: string
  customerName?: string // denormalized snapshot, same convention
  description?: string
  completed: boolean
  createdAt: string // ISO string
}

export interface Task {
  id: string
  title: string
  dueDate?: string // ISO string
  priority: CalendarEventPriority
  completed: boolean
  relatedDealId?: string
  relatedDealTitle?: string // denormalized snapshot, same convention as Deal.customerName — not cascaded on rename/delete
  relatedCustomerId?: string
  relatedCustomerName?: string // denormalized snapshot, same convention
  createdAt: string // ISO string
}

export type PartnerType = 'system_integrator' | 'reseller' | 'technology' | 'referral' | 'other'
export const PARTNER_TYPES: PartnerType[] = ['system_integrator', 'reseller', 'technology', 'referral', 'other']
export const PARTNER_TYPE_LABELS: Record<PartnerType, string> = {
  system_integrator: 'System Integrator',
  reseller: 'Reseller',
  technology: 'Technology Partner',
  referral: 'Referral Partner',
  other: 'Other',
}

export type PartnerTier = 'gold' | 'silver' | 'bronze'
export const PARTNER_TIERS: PartnerTier[] = ['gold', 'silver', 'bronze']
export const PARTNER_TIER_LABELS: Record<PartnerTier, string> = {
  gold: 'Gold',
  silver: 'Silver',
  bronze: 'Bronze',
}

export interface Partner {
  id: string
  name: string
  type: PartnerType
  specialization?: string
  country?: string
  region?: ContinentRegion // continent-level grouping: NA / APAC / EMEA / LATAM
  website?: string
  tier?: PartnerTier
  contacts: Contact[]
  notes: Note[]
  createdAt: string // ISO string
}

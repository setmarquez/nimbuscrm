import { v4 as uuid } from 'uuid'
import type { Product, Customer, Sale, Deal, CalendarEvent, Task, Partner } from '@/types'
import { subDays, subMonths, format, addDays, setHours, setMinutes, addHours, subHours } from 'date-fns'

export const seedProducts: Product[] = [
  { id: uuid(), name: 'Widget Pro', sku: 'WGT-001', category: 'Hardware', unitPrice: 149.99, cost: 62.00, stock: 120 },
  { id: uuid(), name: 'Widget Lite', sku: 'WGT-002', category: 'Hardware', unitPrice: 79.99, cost: 28.00, stock: 250 },
  { id: uuid(), name: 'Service Plan — Basic', sku: 'SVC-001', category: 'Services', unitPrice: 29.99, cost: 5.00, stock: 999 },
  { id: uuid(), name: 'Service Plan — Premium', sku: 'SVC-002', category: 'Services', unitPrice: 89.99, cost: 12.00, stock: 999 },
  { id: uuid(), name: 'Connector Cable', sku: 'ACC-001', category: 'Accessories', unitPrice: 19.99, cost: 4.50, stock: 500 },
  { id: uuid(), name: 'Mounting Kit', sku: 'ACC-002', category: 'Accessories', unitPrice: 34.99, cost: 9.00, stock: 180 },
]

export const seedCustomers: Customer[] = [
  {
    id: uuid(), company: 'Acme Corp', name: 'Jane Smith', email: 'jane@acme.com',
    phone: '555-0101', address: '100 Main St, Austin TX 78701', country: 'United States', region: 'NA',
    industry: 'Manufacturing', size: 1200, website: 'www.acmecorp.com', systemsUsed: 'SAP, Salesforce',
    health: 'healthy', ownerName: 'Maya Reyes',
    tags: ['Enterprise', 'Recurring'],
    createdAt: subMonths(new Date(), 8).toISOString(),
    contacts: [
      { id: uuid(), name: 'Jane Smith', role: 'CEO', email: 'jane@acme.com', phone: '555-0101', stakeholderType: 'decision_maker', lastActivityAt: subDays(new Date(), 2).toISOString() },
      { id: uuid(), name: 'Bob Lee', role: 'Procurement', email: 'bob@acme.com', phone: '555-0102', stakeholderType: 'point_of_contact', lastActivityAt: subDays(new Date(), 6).toISOString() },
    ],
    notes: [
      { id: uuid(), date: subDays(new Date(), 10).toISOString(), body: 'Interested in bulk hardware discount for Q3.' },
    ],
  },
  {
    id: uuid(), company: 'Globex LLC', name: 'Tom Rivera', email: 'tom@globex.com',
    phone: '555-0200', address: '200 Tech Park, Dallas TX 75201', country: 'Canada', region: 'NA',
    industry: 'SaaS', size: 180, website: 'www.globexllc.com', systemsUsed: 'HubSpot',
    health: 'churn_risk', ownerName: 'Jordan Tran',
    tags: ['SMB'],
    createdAt: subMonths(new Date(), 5).toISOString(),
    contacts: [
      { id: uuid(), name: 'Tom Rivera', role: 'Owner', email: 'tom@globex.com', phone: '555-0200', stakeholderType: 'champion', lastActivityAt: subHours(new Date(), 5).toISOString() },
    ],
    notes: [],
  },
  {
    id: uuid(), company: 'Initech Inc', name: 'Sara Kim', email: 'sara@initech.com',
    phone: '555-0300', address: '300 Corporate Blvd, Houston TX 77001', country: 'United Kingdom', region: 'EMEA',
    industry: 'Finance', size: 8900, website: 'www.initech.com', systemsUsed: 'NetSuite, Salesforce',
    health: 'at_risk', ownerName: 'Priya Shah',
    tags: ['Enterprise'],
    createdAt: subMonths(new Date(), 12).toISOString(),
    contacts: [
      { id: uuid(), name: 'Sara Kim', role: 'VP Sales', email: 'sara@initech.com', phone: '555-0300', stakeholderType: 'decision_maker', lastActivityAt: subDays(new Date(), 3).toISOString() },
    ],
    notes: [
      { id: uuid(), date: subDays(new Date(), 3).toISOString(), body: 'Requested quote for 50x Widget Pro units.' },
    ],
  },
]

function makeDate(daysAgo: number): string {
  return subDays(new Date(), daysAgo).toISOString()
}

export function buildSeedSales(products: Product[], customers: Customer[]): Sale[] {
  const [wp, wl, sb, sp, cc] = products
  const [acme, globex, initech] = customers

  return [
    { id: uuid(), date: makeDate(0), customerId: acme.id, customerName: acme.company, total: 449.97, notes: '', paymentStatus: 'unpaid', lineItems: [{ productId: wp.id, productName: wp.name, sku: wp.sku, qty: 3, unitPrice: wp.unitPrice }] },
    { id: uuid(), date: makeDate(1), customerId: globex.id, customerName: globex.company, total: 179.97, notes: '', paymentStatus: 'paid', lineItems: [{ productId: wl.id, productName: wl.name, sku: wl.sku, qty: 2, unitPrice: wl.unitPrice }, { productId: cc.id, productName: cc.name, sku: cc.sku, qty: 1, unitPrice: cc.unitPrice }] },
    { id: uuid(), date: makeDate(2), customerId: initech.id, customerName: initech.company, total: 899.94, notes: 'Q2 bulk order', paymentStatus: 'partial', lineItems: [{ productId: wp.id, productName: wp.name, sku: wp.sku, qty: 6, unitPrice: wp.unitPrice }] },
    { id: uuid(), date: makeDate(5), customerId: acme.id, customerName: acme.company, total: 89.99, notes: '', paymentStatus: 'paid', lineItems: [{ productId: sp.id, productName: sp.name, sku: sp.sku, qty: 1, unitPrice: sp.unitPrice }] },
    { id: uuid(), date: makeDate(7), customerId: globex.id, customerName: globex.company, total: 299.97, notes: '', paymentStatus: 'unpaid', lineItems: [{ productId: wp.id, productName: wp.name, sku: wp.sku, qty: 2, unitPrice: wp.unitPrice }] },
    { id: uuid(), date: makeDate(12), customerId: initech.id, customerName: initech.company, total: 119.97, notes: '', paymentStatus: 'paid', lineItems: [{ productId: sb.id, productName: sb.name, sku: sb.sku, qty: 4, unitPrice: sb.unitPrice }] },
    { id: uuid(), date: makeDate(18), customerId: acme.id, customerName: acme.company, total: 629.94, notes: '', paymentStatus: 'paid', lineItems: [{ productId: wp.id, productName: wp.name, sku: wp.sku, qty: 4, unitPrice: wp.unitPrice }, { productId: cc.id, productName: cc.name, sku: cc.sku, qty: 1, unitPrice: cc.unitPrice }] },
    { id: uuid(), date: makeDate(25), customerId: globex.id, customerName: globex.company, total: 239.97, notes: '', paymentStatus: 'unpaid', lineItems: [{ productId: wl.id, productName: wl.name, sku: wl.sku, qty: 3, unitPrice: wl.unitPrice }] },
    { id: uuid(), date: makeDate(35), customerId: initech.id, customerName: initech.company, total: 1349.91, notes: 'Annual renewal', paymentStatus: 'paid', lineItems: [{ productId: wp.id, productName: wp.name, sku: wp.sku, qty: 9, unitPrice: wp.unitPrice }] },
    { id: uuid(), date: makeDate(45), customerId: acme.id, customerName: acme.company, total: 179.96, notes: '', paymentStatus: 'paid', lineItems: [{ productId: sb.id, productName: sb.name, sku: sb.sku, qty: 6, unitPrice: sb.unitPrice }] },
    { id: uuid(), date: makeDate(60), customerId: globex.id, customerName: globex.company, total: 374.94, notes: '', paymentStatus: 'partial', lineItems: [{ productId: wp.id, productName: wp.name, sku: wp.sku, qty: 2, unitPrice: wp.unitPrice }, { productId: wl.id, productName: wl.name, sku: wl.sku, qty: 1, unitPrice: wl.unitPrice }] },
    { id: uuid(), date: makeDate(75), customerId: initech.id, customerName: initech.company, total: 539.94, notes: '', paymentStatus: 'paid', lineItems: [{ productId: wl.id, productName: wl.name, sku: wl.sku, qty: 6, unitPrice: wl.unitPrice }, { productId: sp.id, productName: sp.name, sku: sp.sku, qty: 1, unitPrice: sp.unitPrice }] },
    { id: uuid(), date: makeDate(90), customerId: acme.id, customerName: acme.company, total: 989.91, notes: '', paymentStatus: 'paid', lineItems: [{ productId: wp.id, productName: wp.name, sku: wp.sku, qty: 6, unitPrice: wp.unitPrice }, { productId: cc.id, productName: cc.name, sku: cc.sku, qty: 3, unitPrice: cc.unitPrice }] },
    { id: uuid(), date: makeDate(120), customerId: globex.id, customerName: globex.company, total: 269.94, notes: '', paymentStatus: 'paid', lineItems: [{ productId: wl.id, productName: wl.name, sku: wl.sku, qty: 3, unitPrice: wl.unitPrice }, { productId: sb.id, productName: sb.name, sku: sb.sku, qty: 1, unitPrice: sb.unitPrice }] },
    { id: uuid(), date: makeDate(150), customerId: initech.id, customerName: initech.company, total: 449.97, notes: '', paymentStatus: 'paid', lineItems: [{ productId: wp.id, productName: wp.name, sku: wp.sku, qty: 3, unitPrice: wp.unitPrice }] },
    { id: uuid(), date: makeDate(180), customerId: acme.id, customerName: acme.company, total: 719.92, notes: '', paymentStatus: 'paid', lineItems: [{ productId: wp.id, productName: wp.name, sku: wp.sku, qty: 4, unitPrice: wp.unitPrice }, { productId: cc.id, productName: cc.name, sku: cc.sku, qty: 4, unitPrice: cc.unitPrice }] },
  ]
}

export function buildSeedDeals(customers: Customer[]): Deal[] {
  const [acme, globex, initech] = customers
  const acmeContact = acme.contacts[0]
  const acmeContact2 = acme.contacts[1]
  const globexContact = globex.contacts[0]
  const initechContact = initech.contacts[0]

  return [
    {
      id: uuid(), title: 'Widget Pro bulk order', customerId: acme.id, customerName: acme.company,
      contactId: acmeContact.id, contactName: acmeContact.name, value: 24000, stage: 'lead', source: 'referral',
      expectedCloseDate: subDays(new Date(), -30).toISOString(), createdAt: makeDate(1), lastActivityAt: makeDate(0),
      disqualified: false, ownerName: 'Maya Reyes', notes: [],
    },
    {
      id: uuid(), title: 'Q3 hardware refresh', customerId: acme.id, customerName: acme.company,
      contactId: acmeContact2.id, contactName: acmeContact2.name, value: 15500, stage: 'qualified', source: 'event',
      expectedCloseDate: subDays(new Date(), -45).toISOString(), createdAt: makeDate(20), lastActivityAt: makeDate(3),
      disqualified: false, ownerName: 'Jordan Tran', notes: [{ id: uuid(), date: makeDate(3), body: 'Sent updated pricing sheet.' }],
    },
    {
      id: uuid(), title: 'Service plan upsell', customerId: globex.id, customerName: globex.company,
      contactId: globexContact.id, contactName: globexContact.name, value: 3600, stage: 'proposal', source: 'inbound',
      expectedCloseDate: subDays(new Date(), -14).toISOString(), createdAt: makeDate(30), lastActivityAt: makeDate(5),
      disqualified: false, ownerName: 'Priya Shah', notes: [],
    },
    {
      id: uuid(), title: 'Initech annual renewal', customerId: initech.id, customerName: initech.company,
      contactId: initechContact.id, contactName: initechContact.name, value: 42000, stage: 'negotiation', source: 'partner',
      expectedCloseDate: subDays(new Date(), -7).toISOString(), createdAt: makeDate(40), lastActivityAt: makeDate(1),
      disqualified: false, ownerName: 'Maya Reyes', notes: [{ id: uuid(), date: makeDate(10), body: 'Legal reviewing contract terms.' }],
    },
    {
      id: uuid(), title: 'Globex accessories restock', customerId: globex.id, customerName: globex.company,
      contactId: globexContact.id, contactName: globexContact.name, value: 2200, stage: 'won', source: 'website',
      expectedCloseDate: makeDate(15), createdAt: makeDate(60), lastActivityAt: makeDate(15),
      disqualified: false, ownerName: 'Jordan Tran', notes: [],
    },
    {
      id: uuid(), title: 'Cold outreach — new site', customerId: initech.id, customerName: initech.company,
      value: 8000, stage: 'lost', source: 'cold-outreach',
      expectedCloseDate: makeDate(20), createdAt: makeDate(90), lastActivityAt: makeDate(45),
      disqualified: false, ownerName: 'Priya Shah', notes: [{ id: uuid(), date: makeDate(45), body: 'Went with a competitor.' }],
    },
    {
      id: uuid(), title: 'Mounting kit trial order', customerId: acme.id, customerName: acme.company,
      contactId: acmeContact.id, contactName: acmeContact.name, value: 1800, stage: 'qualified', source: 'other',
      expectedCloseDate: subDays(new Date(), -60).toISOString(), createdAt: makeDate(25), lastActivityAt: makeDate(20),
      disqualified: false, ownerName: 'Maya Reyes', notes: [],
    },
    {
      id: uuid(), title: 'Unresponsive lead — connector cables', customerId: globex.id, customerName: globex.company,
      contactId: globexContact.id, contactName: globexContact.name, value: 950, stage: 'lead', source: 'website',
      expectedCloseDate: subDays(new Date(), -90).toISOString(), createdAt: makeDate(35), lastActivityAt: makeDate(28),
      disqualified: true, ownerName: 'Jordan Tran', notes: [{ id: uuid(), date: makeDate(28), body: 'No response after 3 follow-ups, marking cold.' }],
    },
  ]
}

function future(daysFromNow: number, hour: number, durationHours: number): { start: string; end: string } {
  const day = setMinutes(setHours(addDays(new Date(), daysFromNow), hour), 0)
  return { start: day.toISOString(), end: addHours(day, durationHours).toISOString() }
}

export function buildSeedEvents(customers: Customer[], deals: Deal[]): CalendarEvent[] {
  const [acme, globex, initech] = customers
  const dealByTitle = (title: string) => deals.find(d => d.title === title)
  const hardwareRefresh = dealByTitle('Q3 hardware refresh')
  const annualRenewal = dealByTitle('Initech annual renewal')

  const t1 = future(1, 10, 1)
  const t2 = future(2, 14, 1)
  const t3 = future(3, 9, 1)
  const t4 = future(4, 11, 2)
  const t5 = future(6, 15, 1)
  const t6 = future(8, 13, 1)
  const t7 = future(9, 10, 1)
  const allDay = future(5, 0, 24)

  return [
    {
      id: uuid(), title: 'Call — Q3 hardware refresh', type: 'call', priority: 'high',
      start: t1.start, end: t1.end, allDay: false,
      dealId: hardwareRefresh?.id, dealTitle: hardwareRefresh?.title,
      customerId: acme.id, customerName: acme.company,
      description: 'Discuss updated pricing sheet.', completed: false, createdAt: makeDate(0),
    },
    {
      id: uuid(), title: 'Demo for Initech renewal', type: 'meeting', priority: 'urgent',
      start: t2.start, end: t2.end, allDay: false,
      dealId: annualRenewal?.id, dealTitle: annualRenewal?.title,
      customerId: initech.id, customerName: initech.company,
      description: 'Walk legal through contract terms.', completed: false, createdAt: makeDate(0),
    },
    {
      id: uuid(), title: 'Follow up with Globex', type: 'follow-up', priority: 'medium',
      start: t3.start, end: t3.end, allDay: false,
      customerId: globex.id, customerName: globex.company,
      completed: false, createdAt: makeDate(0),
    },
    {
      id: uuid(), title: 'Quarterly team sync', type: 'meeting', priority: 'low',
      start: t4.start, end: t4.end, allDay: false,
      completed: false, createdAt: makeDate(0),
    },
    {
      id: uuid(), title: 'Prep renewal paperwork', type: 'task', priority: 'high',
      start: allDay.start, end: allDay.end, allDay: true,
      customerId: initech.id, customerName: initech.company,
      completed: false, createdAt: makeDate(0),
    },
    {
      id: uuid(), title: 'Call — new lead intro', type: 'call', priority: 'medium',
      start: t5.start, end: t5.end, allDay: false,
      customerId: acme.id, customerName: acme.company,
      completed: false, createdAt: makeDate(0),
    },
    {
      id: uuid(), title: 'Internal pipeline review', type: 'other', priority: 'low',
      start: t6.start, end: t6.end, allDay: false,
      completed: false, createdAt: makeDate(0),
    },
    {
      id: uuid(), title: 'Follow up — mounting kit trial', type: 'follow-up', priority: 'low',
      start: t7.start, end: t7.end, allDay: false,
      customerId: acme.id, customerName: acme.company,
      completed: false, createdAt: makeDate(0),
    },
  ]
}

export function buildSeedTasks(customers: Customer[], deals: Deal[]): Task[] {
  const [acme, globex, initech] = customers
  const dealByTitle = (title: string) => deals.find(d => d.title === title)
  const hardwareRefresh = dealByTitle('Q3 hardware refresh')
  const annualRenewal = dealByTitle('Initech annual renewal')
  const serviceUpsell = dealByTitle('Service plan upsell')

  const overdueToday = future(0, 9, 0).start
  const laterToday = future(0, 16, 0).start
  const tomorrow = future(1, 11, 0).start
  const laterThisWeek = future(3, 14, 0).start
  const doneYesterday = future(-1, 10, 0).start

  return [
    {
      id: uuid(), title: 'Send updated contract', dueDate: overdueToday, priority: 'urgent',
      completed: false, relatedDealId: annualRenewal?.id, relatedDealTitle: annualRenewal?.title,
      relatedCustomerId: initech.id, relatedCustomerName: initech.company, createdAt: makeDate(3),
    },
    {
      id: uuid(), title: 'Prep pricing sheet for review', dueDate: laterToday, priority: 'high',
      completed: false, relatedDealId: hardwareRefresh?.id, relatedDealTitle: hardwareRefresh?.title,
      relatedCustomerId: acme.id, relatedCustomerName: acme.company, createdAt: makeDate(2),
    },
    {
      id: uuid(), title: 'Follow up with Globex procurement', dueDate: tomorrow, priority: 'medium',
      completed: false, relatedDealId: serviceUpsell?.id, relatedDealTitle: serviceUpsell?.title,
      relatedCustomerId: globex.id, relatedCustomerName: globex.company, createdAt: makeDate(1),
    },
    {
      id: uuid(), title: 'Log call notes', dueDate: laterThisWeek, priority: 'low',
      completed: false, relatedCustomerId: acme.id, relatedCustomerName: acme.company, createdAt: makeDate(1),
    },
    {
      id: uuid(), title: 'Renew service agreement paperwork', dueDate: doneYesterday, priority: 'medium',
      completed: true, relatedCustomerId: initech.id, relatedCustomerName: initech.company, createdAt: makeDate(4),
    },
  ]
}

export const seedPartners: Partner[] = [
  {
    id: uuid(), name: 'Cloudbridge Partners', type: 'system_integrator',
    specialization: 'Cloud migration, DevOps & platform integration', country: 'United States', region: 'NA', website: 'www.cloudbridge.io',
    tier: 'gold',
    contacts: [
      { id: uuid(), name: 'Alan Pierce', role: 'Managing Partner', email: 'alan@cloudbridge.io', phone: '555-0410' },
      { id: uuid(), name: 'Rosa Gil', role: 'Solutions Lead', email: 'rosa@cloudbridge.io', phone: '555-0411' },
    ],
    notes: [], createdAt: subMonths(new Date(), 10).toISOString(),
  },
  {
    id: uuid(), name: 'NorthLoop Consulting', type: 'reseller',
    specialization: 'CRM implementation & sales enablement training', country: 'United Kingdom', region: 'EMEA', website: 'www.northloop.co',
    tier: 'silver',
    contacts: [
      { id: uuid(), name: 'Ellie Marsh', role: 'Founder', email: 'ellie@northloop.co', phone: '555-0420' },
      { id: uuid(), name: 'Owen Clarke', role: 'Delivery Lead', email: 'owen@northloop.co', phone: '555-0421' },
    ],
    notes: [], createdAt: subMonths(new Date(), 6).toISOString(),
  },
  {
    id: uuid(), name: 'Dataline Analytics', type: 'technology',
    specialization: 'Data integration, warehousing & analytics', country: 'Germany', region: 'EMEA', website: 'www.dataline.de',
    tier: 'gold',
    contacts: [
      { id: uuid(), name: 'Lena Fischer', role: 'Partnerships Director', email: 'lena@dataline.de', phone: '555-0430' },
    ],
    notes: [], createdAt: subMonths(new Date(), 4).toISOString(),
  },
  {
    id: uuid(), name: 'Meridian Advisory Group', type: 'referral',
    specialization: 'Enterprise advisory & digital transformation', country: 'Australia', region: 'APAC', website: 'www.meridiangroup.com',
    tier: 'silver',
    contacts: [
      { id: uuid(), name: 'Noah Bennett', role: 'Principal Advisor', email: 'noah@meridiangroup.com', phone: '555-0440' },
      { id: uuid(), name: 'Grace Wilson', role: 'Client Partner', email: 'grace@meridiangroup.com', phone: '555-0441' },
    ],
    notes: [], createdAt: subMonths(new Date(), 2).toISOString(),
  },
]

import Papa from 'papaparse'
import * as XLSX from 'xlsx'
import type { Customer, ContinentRegion, CustomerHealth } from '@/types'
import { CONTINENT_REGIONS, CUSTOMER_HEALTHS } from '@/types'

export type RawImportRow = Record<string, string>

const HEADER_ALIASES: Record<string, keyof RawImportRow> = {
  company: 'company', 'company name': 'company', 'company_name': 'company', name: 'company',
  contact: 'contact', 'contact name': 'contact', 'contact_name': 'contact', 'primary contact': 'contact',
  email: 'email', 'email address': 'email',
  phone: 'phone', 'phone number': 'phone',
  address: 'address',
  tags: 'tags',
  country: 'country',
  region: 'region', continent: 'region',
  industry: 'industry',
  size: 'size', 'company size': 'size', 'employee count': 'size', employees: 'size',
  website: 'website', url: 'website',
  'systems used': 'systemsUsed', 'systems_used': 'systemsUsed', systemsused: 'systemsUsed', systems: 'systemsUsed',
  health: 'health', status: 'health',
}

function normalizeHeader(header: string): string {
  const key = header.trim().toLowerCase()
  return HEADER_ALIASES[key] ?? key
}

function normalizeRows(rawRows: Record<string, unknown>[]): RawImportRow[] {
  return rawRows.map(row => {
    const normalized: RawImportRow = {}
    for (const [key, value] of Object.entries(row)) {
      normalized[normalizeHeader(key)] = value == null ? '' : String(value).trim()
    }
    return normalized
  })
}

function parseCsv(file: File): Promise<{ rows: RawImportRow[]; errors: string[] }> {
  return new Promise((resolve) => {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        resolve({
          rows: normalizeRows(result.data),
          errors: result.errors.map(e => `Row ${e.row ?? '?'}: ${e.message}`),
        })
      },
    })
  })
}

async function parseXlsx(file: File): Promise<{ rows: RawImportRow[]; errors: string[] }> {
  const buffer = await file.arrayBuffer()
  const workbook = XLSX.read(buffer, { type: 'array' })
  const firstSheet = workbook.SheetNames[0]
  if (!firstSheet) return { rows: [], errors: ['No sheets found in workbook.'] }
  const sheet = workbook.Sheets[firstSheet]
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
  return { rows: normalizeRows(rawRows), errors: [] }
}

export function parseImportFile(file: File): Promise<{ rows: RawImportRow[]; errors: string[] }> {
  const ext = file.name.split('.').pop()?.toLowerCase()
  if (ext === 'csv') return parseCsv(file)
  if (ext === 'xlsx' || ext === 'xls') return parseXlsx(file)
  if (file.type === 'text/csv') return parseCsv(file)
  return parseXlsx(file)
}

export type ImportCustomerRow = Omit<Customer, 'id' | 'createdAt' | 'notes' | 'contacts'>

export function mapRowsToCustomers(rows: RawImportRow[]): { valid: ImportCustomerRow[]; invalid: { row: number; reason: string }[] } {
  const valid: ImportCustomerRow[] = []
  const invalid: { row: number; reason: string }[] = []

  rows.forEach((row, i) => {
    const company = row.company?.trim()
    if (!company) {
      invalid.push({ row: i + 1, reason: 'Missing company name — skipped' })
      return
    }
    const region = CONTINENT_REGIONS.find(r => r.toLowerCase() === row.region?.trim().toLowerCase()) as ContinentRegion | undefined
    const health = CUSTOMER_HEALTHS.find(h => h.toLowerCase() === row.health?.trim().toLowerCase().replace(/\s+/g, '_')) as CustomerHealth | undefined
    const size = row.size ? Number(row.size.replace(/[^0-9.]/g, '')) : undefined

    valid.push({
      company,
      name: row.contact ?? '',
      email: row.email ?? '',
      phone: row.phone ?? '',
      address: row.address ?? '',
      country: row.country || undefined,
      region,
      industry: row.industry || undefined,
      size: size && !isNaN(size) ? size : undefined,
      website: row.website || undefined,
      systemsUsed: row.systemsUsed || undefined,
      health,
      tags: row.tags ? row.tags.split(',').map(t => t.trim()).filter(Boolean) : [],
    })
  })

  return { valid, invalid }
}

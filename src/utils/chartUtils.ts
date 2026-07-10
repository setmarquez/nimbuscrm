import {
  startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth,
  subDays, subWeeks, subMonths, parseISO, isWithinInterval,
} from 'date-fns'

export interface Bucket {
  label: string
  start: Date
  end: Date
}

export function getDailyBuckets(daysBack: number): Bucket[] {
  const now = new Date()
  return Array.from({ length: daysBack }, (_, i) => {
    const day = subDays(now, daysBack - 1 - i)
    return { label: day.toISOString(), start: startOfDay(day), end: endOfDay(day) }
  })
}

export function getWeeklyBuckets(weeksBack: number): Bucket[] {
  const now = new Date()
  return Array.from({ length: weeksBack }, (_, i) => {
    const week = subWeeks(now, weeksBack - 1 - i)
    return { label: week.toISOString(), start: startOfWeek(week), end: endOfWeek(week) }
  })
}

export function getMonthlyBuckets(monthsBack: number): Bucket[] {
  const now = new Date()
  return Array.from({ length: monthsBack }, (_, i) => {
    const month = subMonths(now, monthsBack - 1 - i)
    return { label: month.toISOString(), start: startOfMonth(month), end: endOfMonth(month) }
  })
}

function inBucket(iso: string, bucket: Bucket): boolean {
  return isWithinInterval(parseISO(iso), { start: bucket.start, end: bucket.end })
}

export function countByBucket<T>(items: T[], buckets: Bucket[], dateGetter: (item: T) => string): number[] {
  return buckets.map(b => items.filter(item => inBucket(dateGetter(item), b)).length)
}

export function sumByBucket<T>(items: T[], buckets: Bucket[], dateGetter: (item: T) => string, valueGetter: (item: T) => number): number[] {
  return buckets.map(b => items.filter(item => inBucket(dateGetter(item), b)).reduce((sum, item) => sum + valueGetter(item), 0))
}

export function avgByBucket<T>(items: T[], buckets: Bucket[], dateGetter: (item: T) => string, valueGetter: (item: T) => number): number[] {
  return buckets.map(b => {
    const matched = items.filter(item => inBucket(dateGetter(item), b))
    if (matched.length === 0) return 0
    return matched.reduce((sum, item) => sum + valueGetter(item), 0) / matched.length
  })
}

// Rounds a value up to a "nice" round number, suitable for a chart axis max (e.g. 2340 -> 2500, 690 -> 700).
export function niceMax(value: number): number {
  if (value <= 0) return 0
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)))
  const residual = value / magnitude
  const niceResidual = residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10
  return niceResidual * magnitude
}

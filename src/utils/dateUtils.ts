import {
  startOfDay, startOfWeek, startOfMonth, startOfYear,
  endOfDay, endOfWeek, endOfMonth, endOfYear,
  eachDayOfInterval, eachWeekOfInterval, eachMonthOfInterval,
  format, parseISO, isWithinInterval,
  subDays, subWeeks, subMonths, subYears,
} from 'date-fns'
import type { Sale, Period } from '@/types'

export function getPeriodRange(period: Period, offset = 0): { start: Date; end: Date } {
  const now = new Date()
  switch (period) {
    case 'daily':
      return { start: startOfDay(subDays(now, offset)), end: endOfDay(subDays(now, offset)) }
    case 'weekly':
      return { start: startOfWeek(subWeeks(now, offset)), end: endOfWeek(subWeeks(now, offset)) }
    case 'monthly':
      return { start: startOfMonth(subMonths(now, offset)), end: endOfMonth(subMonths(now, offset)) }
    case 'yearly':
      return { start: startOfYear(subYears(now, offset)), end: endOfYear(subYears(now, offset)) }
  }
}

export function filterSalesByRange(sales: Sale[], start: Date, end: Date): Sale[] {
  return sales.filter(s => {
    const d = parseISO(s.date)
    return isWithinInterval(d, { start, end })
  })
}

export interface ChartPoint {
  label: string
  revenue: number
  count: number
}

export function groupSalesForChart(sales: Sale[], period: 'weekly' | 'monthly' | 'yearly'): ChartPoint[] {
  const now = new Date()

  if (period === 'weekly') {
    const start = subDays(now, 83) // ~12 weeks
    const days = eachDayOfInterval({ start, end: now })
    const weeks = eachWeekOfInterval({ start, end: now })
    return weeks.map(weekStart => {
      const weekEnd = endOfWeek(weekStart)
      const weekSales = sales.filter(s => {
        const d = parseISO(s.date)
        return isWithinInterval(d, { start: weekStart, end: weekEnd })
      })
      return {
        label: format(weekStart, 'MMM d'),
        revenue: weekSales.reduce((sum, s) => sum + s.total, 0),
        count: weekSales.length,
      }
    })
    void days
  }

  if (period === 'monthly') {
    const start = startOfMonth(subMonths(now, 11))
    const months = eachMonthOfInterval({ start, end: now })
    return months.map(monthStart => {
      const monthEnd = endOfMonth(monthStart)
      const monthSales = sales.filter(s => {
        const d = parseISO(s.date)
        return isWithinInterval(d, { start: monthStart, end: monthEnd })
      })
      return {
        label: format(monthStart, 'MMM yy'),
        revenue: monthSales.reduce((sum, s) => sum + s.total, 0),
        count: monthSales.length,
      }
    })
  }

  // yearly — last 5 years
  const years = [-4, -3, -2, -1, 0].map(offset => subYears(now, -offset))
  return years.map(yr => {
    const yStart = startOfYear(yr)
    const yEnd = endOfYear(yr)
    const ySales = sales.filter(s => {
      const d = parseISO(s.date)
      return isWithinInterval(d, { start: yStart, end: yEnd })
    })
    return {
      label: format(yStart, 'yyyy'),
      revenue: ySales.reduce((sum, s) => sum + s.total, 0),
      count: ySales.length,
    }
  })
}

export function sparklineData(sales: Sale[]): { day: string; revenue: number }[] {
  const now = new Date()
  const days = eachDayOfInterval({ start: subDays(now, 29), end: now })
  return days.map(day => {
    const daySales = sales.filter(s => {
      const d = parseISO(s.date)
      return isWithinInterval(d, { start: startOfDay(day), end: endOfDay(day) })
    })
    return { day: format(day, 'MMM d'), revenue: daySales.reduce((sum, s) => sum + s.total, 0) }
  })
}

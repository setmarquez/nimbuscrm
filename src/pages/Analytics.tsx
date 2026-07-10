import { useState } from 'react'
import { Menu } from 'lucide-react'
import { useSalesStore } from '@/store/salesStore'
import { useCalendarStore } from '@/store/calendarStore'
import { useDealStore } from '@/store/dealStore'
import { useCurrency, useAxisCurrency } from '@/utils/useCurrency'
import { groupSalesForChart } from '@/utils/dateUtils'
import { getDailyBuckets, getWeeklyBuckets, countByBucket, sumByBucket } from '@/utils/chartUtils'
import { ActivityHeatmap } from '@/components/charts/ActivityHeatmap'
import { Sparkline } from '@/components/charts/Sparkline'
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid,
} from 'recharts'

const COLORS = ['#2f6bed', '#34d399', '#f59e0b', '#f87171', '#a78bfa', '#38bdf8']

type ChartPeriod = 'weekly' | 'monthly' | 'yearly'

export function Analytics({ onMenuClick }: { onMenuClick: () => void }) {
  const sales = useSalesStore(s => s.sales)
  const events = useCalendarStore(s => s.events)
  const deals = useDealStore(s => s.deals)
  const fmt = useCurrency()
  const axisFmt = useAxisCurrency()
  const [period, setPeriod] = useState<ChartPeriod>('monthly')

  // Activity heatmap — Meetings (CalendarEvent 'meeting'), Demos (CalendarEvent 'call'), Leads (Deal createdAt)
  const days = getDailyBuckets(126)
  const meetings = events.filter(e => e.type === 'meeting')
  const calls = events.filter(e => e.type === 'call')
  const heatmapGrids = [
    { label: 'Meetings', color: '#2f6bed', counts: countByBucket(meetings, days, e => e.start) },
    { label: 'Demos', color: '#3aae6a', counts: countByBucket(calls, days, e => e.start) },
    { label: 'Leads', color: '#e0a021', counts: countByBucket(deals, days, d => d.createdAt) },
  ]

  // Weekly sparkline row
  const weeks = getWeeklyBuckets(7)
  const weeklyRevenue = sumByBucket(sales, weeks, s => s.date, s => s.total)
  const weeklyLeads = countByBucket(deals, weeks, d => d.createdAt)
  const weeklyDemos = countByBucket(calls, weeks, e => e.start)

  const chartData = groupSalesForChart(sales, period)

  const productMap: Record<string, { name: string; value: number }> = {}
  sales.forEach(s => s.lineItems.forEach(li => {
    if (!productMap[li.productId]) productMap[li.productId] = { name: li.productName, value: 0 }
    productMap[li.productId].value += li.qty * li.unitPrice
  }))
  const productPie = Object.values(productMap).sort((a, b) => b.value - a.value)

  const customerMap: Record<string, { name: string; revenue: number; orders: number }> = {}
  sales.forEach(s => {
    if (!customerMap[s.customerId]) customerMap[s.customerId] = { name: s.customerName, revenue: 0, orders: 0 }
    customerMap[s.customerId].revenue += s.total
    customerMap[s.customerId].orders += 1
  })
  const customerRank = Object.values(customerMap).sort((a, b) => b.revenue - a.revenue)

  const totalRevenue = sales.reduce((s, x) => s + x.total, 0)
  const avgOrder = sales.length ? totalRevenue / sales.length : 0

  const card = 'rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-5'
  const tooltipStyle = { borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', fontSize: 12 }

  return (
    <div className="flex flex-col h-full bg-nimbus-page dark:bg-nimbus-page-dark">
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {/* Page header */}
        <div className="flex items-start gap-3">
          <button onClick={onMenuClick} className="rounded-lg p-1.5 mt-1 text-nimbus-muted dark:text-nimbus-muted-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark lg:hidden transition-colors">
            <Menu className="h-5 w-5" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">Analytics</h2>
            <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">Track revenue trends and business performance over time.</p>
          </div>
        </div>

        <div className="flex gap-1 bg-gray-100 dark:bg-white/5 rounded-xl p-1 w-fit">
          {(['weekly', 'monthly', 'yearly'] as ChartPeriod[]).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${period === p ? 'bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark' : 'text-nimbus-secondary dark:text-nimbus-secondary-dark hover:text-gray-700 dark:hover:text-gray-300'}`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-4">
          {[
            { label: 'Total Revenue', value: fmt(totalRevenue) },
            { label: 'Total Orders', value: String(sales.length) },
            { label: 'Avg Order Value', value: fmt(avgOrder) },
          ].map(stat => (
            <div key={stat.label} className={`${card} text-center`}>
              <p className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">{stat.value}</p>
              <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        <div className={card}>
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Revenue Over Time</h3>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={chartData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ff5a1f" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ff5a1f" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(156,163,175,0.2)" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} tickFormatter={v => axisFmt(v)} />
              <Tooltip formatter={(v: number) => fmt(v)} contentStyle={tooltipStyle} />
              <Area type="monotone" dataKey="revenue" stroke="#ff5a1f" strokeWidth={2.5} fill="url(#revGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className={card}>
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Order Count</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(156,163,175,0.2)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" fill="#ff5a1f" radius={[4, 4, 0, 0]} name="Orders" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className={card}>
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Revenue by Product</h3>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={productPie} cx="40%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="value">
                  {productPie.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => fmt(v)} contentStyle={tooltipStyle} />
                <Legend layout="vertical" align="right" verticalAlign="middle" iconSize={10} wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className={card}>
            <p className="text-xs font-medium text-nimbus-muted dark:text-nimbus-muted-dark mb-2">Weekly Revenue</p>
            <Sparkline variant="area" data={weeklyRevenue} color="#ff5a1f" height={34} />
          </div>
          <div className={card}>
            <p className="text-xs font-medium text-nimbus-muted dark:text-nimbus-muted-dark mb-2">Weekly Leads</p>
            <Sparkline variant="bars" data={weeklyLeads} color="#e0a021" height={34} />
          </div>
          <div className={card}>
            <p className="text-xs font-medium text-nimbus-muted dark:text-nimbus-muted-dark mb-2">Weekly Demos</p>
            <Sparkline variant="bars" data={weeklyDemos} color="#3aae6a" height={34} />
          </div>
        </div>

        <div className={card}>
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Activity Heatmap</h3>
          <ActivityHeatmap grids={heatmapGrids} />
        </div>

        <div className={card}>
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Customer Revenue Ranking</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-nimbus-border dark:border-nimbus-border-dark">
                <tr>
                  {['#', 'Customer', 'Orders', 'Revenue', 'Share'].map((h, i) => (
                    <th key={h} className={`pb-2 font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark text-xs uppercase ${i === 0 ? 'text-left' : i <= 1 ? 'text-left' : i === 2 ? 'text-center' : 'text-right'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {customerRank.map((c, i) => (
                  <tr key={i} className="border-b border-gray-50 dark:border-white/5">
                    <td className="py-2.5 text-gray-400 font-medium">{i + 1}</td>
                    <td className="py-2.5 font-medium text-nimbus-primary dark:text-nimbus-primary-dark">{c.name}</td>
                    <td className="py-2.5 text-center text-nimbus-secondary dark:text-nimbus-secondary-dark">{c.orders}</td>
                    <td className="py-2.5 text-right font-semibold dark:text-white">{fmt(c.revenue)}</td>
                    <td className="py-2.5 text-right text-nimbus-secondary dark:text-nimbus-secondary-dark">
                      {totalRevenue ? `${((c.revenue / totalRevenue) * 100).toFixed(1)}%` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

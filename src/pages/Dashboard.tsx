import { useState } from 'react'
import { useDealStore } from '@/store/dealStore'
import { useTaskStore } from '@/store/taskStore'
import { useCalendarStore } from '@/store/calendarStore'
import { useAccountStore } from '@/store/accountStore'
import { useCurrency, useAxisCurrency } from '@/utils/useCurrency'
import { getPeriodRange } from '@/utils/dateUtils'
import { getMonthlyBuckets, getWeeklyBuckets, countByBucket, sumByBucket } from '@/utils/chartUtils'
import { STAGE_LABELS, STAGE_COLOR_HEX } from '@/utils/dealUtils'
import { OPEN_STAGES } from '@/types'
import { Sparkline } from '@/components/charts/Sparkline'
import {
  XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, ComposedChart, Area, Line, CartesianGrid,
} from 'recharts'
import {
  Menu, Handshake, UserPlus, CheckSquare, Users, ArrowUpRight, ArrowDownRight,
} from 'lucide-react'
import {
  format, parseISO, isWithinInterval, isSameDay, differenceInMinutes,
  startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear,
  subMonths, subQuarters, subYears, eachDayOfInterval,
} from 'date-fns'

type DashPeriod = 'month' | 'quarter' | 'year'
const PERIOD_LABELS: Record<DashPeriod, string> = { month: 'This month', quarter: 'This quarter', year: 'This year' }

function getDashRange(period: DashPeriod, offset = 0): { start: Date; end: Date } {
  const now = new Date()
  if (period === 'month') { const d = subMonths(now, offset); return { start: startOfMonth(d), end: endOfMonth(d) } }
  if (period === 'year') { const d = subYears(now, offset); return { start: startOfYear(d), end: endOfYear(d) } }
  const d = subQuarters(now, offset)
  return { start: startOfQuarter(d), end: endOfQuarter(d) }
}

function KpiCard({ label, value, icon: Icon, sparkline, footer }: {
  label: string
  value: string
  icon: React.ElementType
  sparkline?: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-5 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-nimbus-secondary dark:text-nimbus-secondary-dark">{label}</p>
        <div className="h-9 w-9 rounded-xl bg-nimbus-accent/5 dark:bg-nimbus-accent/20 flex items-center justify-center shrink-0">
          <Icon className="h-4.5 w-4.5 text-nimbus-accent" size={18} />
        </div>
      </div>
      <p className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark tracking-tight">{value}</p>
      {sparkline}
      {footer}
    </div>
  )
}

export function Dashboard({ onMenuClick }: { onMenuClick: () => void }) {
  const deals = useDealStore(s => s.deals)
  const { tasks, toggleComplete } = useTaskStore()
  const events = useCalendarStore(s => s.events)
  const { settings } = useAccountStore()
  const fmt = useCurrency()
  const fmtCompact = useAxisCurrency()
  const [dashPeriod, setDashPeriod] = useState<DashPeriod>('quarter')

  const now = new Date()
  const weeks = getWeeklyBuckets(8)
  const weekRange = getPeriodRange('weekly')
  const todayRange = getPeriodRange('daily')

  // Open Opportunities KPI
  const openDeals = deals.filter(d => OPEN_STAGES.includes(d.stage))
  const openPipelineValue = openDeals.reduce((s, d) => s + d.value, 0)
  const openPipelineTrend = sumByBucket(openDeals, weeks, d => d.createdAt, d => d.value)
  const trendStart = openPipelineTrend[0] || 0
  const trendEnd = openPipelineTrend[openPipelineTrend.length - 1] || 0
  const pipelineDeltaPct = trendStart > 0 ? ((trendEnd - trendStart) / trendStart) * 100 : 0

  // Leads Added KPI
  const dashRange = getDashRange(dashPeriod)
  const prevDashRange = getDashRange(dashPeriod, 1)
  const leadsThisPeriod = deals.filter(d => isWithinInterval(parseISO(d.createdAt), dashRange)).length
  const leadsPrevPeriod = deals.filter(d => isWithinInterval(parseISO(d.createdAt), prevDashRange)).length
  const leadsDelta = leadsThisPeriod - leadsPrevPeriod
  const leadsWeeklyTrend = countByBucket(deals, weeks, d => d.createdAt)

  // Tasks Due This Week KPI
  const incompleteTasks = tasks.filter(t => !t.completed)
  const tasksThisWeek = incompleteTasks.filter(t => t.dueDate && isWithinInterval(parseISO(t.dueDate), weekRange))
  const overdueTasks = tasksThisWeek.filter(t => parseISO(t.dueDate!) < now)
  const upcomingTasks = tasksThisWeek.filter(t => parseISO(t.dueDate!) >= now)
  const taskSegments = [
    { value: overdueTasks.length, color: '#c9503a' },
    { value: upcomingTasks.length, color: '#e0a021' },
    { value: Math.max(3 - overdueTasks.length - upcomingTasks.length, 0.5), color: 'track' },
  ]

  // Meetings This Week KPI
  const meetings = events.filter(e => e.type === 'meeting')
  const meetingsThisWeek = meetings.filter(e => isWithinInterval(parseISO(e.start), weekRange))
  const meetingsToday = meetingsThisWeek.filter(e => isWithinInterval(parseISO(e.start), todayRange))
  const weekDays = eachDayOfInterval({ start: weekRange.start, end: weekRange.end })
  const meetingsPerDay = weekDays.map(day => meetings.filter(e => isSameDay(parseISO(e.start), day)).length)

  // Pipeline by stage — donut
  const pipelineByStage = OPEN_STAGES.map(stage => ({
    stage,
    label: STAGE_LABELS[stage],
    value: openDeals.filter(d => d.stage === stage).reduce((s, d) => s + d.value, 0),
    color: STAGE_COLOR_HEX[stage],
  })).filter(s => s.value > 0)

  // Pipeline created vs closed — last 6 months
  const months = getMonthlyBuckets(6)
  const closedDeals = deals.filter(d => d.stage === 'won' || d.stage === 'lost')
  const createdPerMonth = countByBucket(deals, months, d => d.createdAt)
  const closedPerMonth = countByBucket(closedDeals, months, d => d.lastActivityAt)
  const pipelineTrend = months.map((m, i) => ({
    label: format(m.start, 'MMM'),
    created: createdPerMonth[i],
    closed: closedPerMonth[i],
  }))

  // Tasks due today
  const tasksDueToday = incompleteTasks
    .filter(t => t.dueDate && isWithinInterval(parseISO(t.dueDate), todayRange))
    .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))

  // Upcoming meetings
  const upcomingMeetings = meetings
    .filter(e => parseISO(e.start) >= now)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 4)

  const initials = settings.firstName || settings.lastName
    ? `${settings.firstName.charAt(0)}${settings.lastName.charAt(0)}`.toUpperCase()
    : 'SF'
  const firstName = settings.firstName || 'there'

  return (
    <div className="flex flex-col h-full bg-nimbus-page dark:bg-nimbus-page-dark">
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">

        {/* Page header */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <button
              onClick={onMenuClick}
              className="rounded-lg p-1.5 text-nimbus-muted dark:text-nimbus-muted-dark hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark lg:hidden transition-colors"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-baseline gap-2">
              <h1 className="text-2xl font-bold text-nimbus-primary dark:text-nimbus-primary-dark">Dashboard</h1>
              <span className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark">{PERIOD_LABELS[dashPeriod]} to date</span>
            </div>
          </div>
          <select
            value={dashPeriod}
            onChange={e => setDashPeriod(e.target.value as DashPeriod)}
            className="rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark text-sm font-medium px-3 py-2 focus:border-nimbus-accent focus:outline-none"
          >
            <option value="month">This month</option>
            <option value="quarter">This quarter</option>
            <option value="year">This year</option>
          </select>
        </div>

        {/* Greeting */}
        <p className="text-lg text-nimbus-primary dark:text-nimbus-primary-dark -mt-2">
          Welcome back, <span className="font-semibold text-nimbus-accent">{firstName}</span> — here's your {dashPeriod} so far
        </p>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Open Opportunities" value={fmt(openPipelineValue)} icon={Handshake}
            sparkline={<Sparkline variant="line" data={openPipelineTrend} color="#ff5a1f" height={30} />}
            footer={
              <p className={`text-xs font-medium flex items-center gap-1 ${pipelineDeltaPct >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>
                {pipelineDeltaPct >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />} {Math.abs(pipelineDeltaPct).toFixed(1)}% QoQ
              </p>
            }
          />
          <KpiCard
            label={`Leads Added · ${format(now, 'MMM')}`} value={String(leadsThisPeriod)} icon={UserPlus}
            sparkline={<Sparkline variant="bars" data={leadsWeeklyTrend} color="#ff5a1f" height={30} />}
            footer={
              <p className={`text-xs font-medium flex items-center gap-1 ${leadsDelta >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'}`}>
                {leadsDelta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />} {Math.abs(leadsDelta)} vs last {dashPeriod}
              </p>
            }
          />
          <KpiCard
            label="Tasks Due This Week" value={String(tasksThisWeek.length)} icon={CheckSquare}
            sparkline={<Sparkline variant="segments" segments={taskSegments} />}
            footer={<p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark">{overdueTasks.length} overdue · {upcomingTasks.length} upcoming</p>}
          />
          <KpiCard
            label="Meetings This Week" value={String(meetingsThisWeek.length)} icon={Users}
            sparkline={<Sparkline variant="bars" data={meetingsPerDay} color="#ff5a1f" height={30} />}
            footer={<p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark">{meetingsToday.length} today · Mon–Fri</p>}
          />
        </div>

        {/* Pipeline charts */}
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-5">
            <div className="flex items-center gap-4 mb-4">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Pipeline Created vs Closed</h3>
              <div className="flex items-center gap-3 ml-auto text-xs text-nimbus-muted dark:text-nimbus-muted-dark">
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-nimbus-accent" />Created</span>
                <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-nimbus-success" />Closed</span>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={196}>
              <ComposedChart data={pipelineTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ff5a1f" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#ff5a1f" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(156,163,175,0.2)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', fontSize: 12 }} />
                <Area type="monotone" dataKey="created" name="Created" stroke="#ff5a1f" strokeWidth={2.5} fill="url(#colorCreated)" dot={false} />
                <Line type="monotone" dataKey="closed" name="Closed" stroke="#3aae6a" strokeWidth={2.5} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-5">
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Pipeline by Stage</h3>
            {pipelineByStage.length === 0 ? (
              <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark text-center py-16">No open pipeline</p>
            ) : (
              <div className="relative">
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie data={pipelineByStage} cx="50%" cy="50%" innerRadius={46} outerRadius={61} paddingAngle={3} dataKey="value" stroke="none">
                      {pipelineByStage.map((s, i) => <Cell key={i} fill={s.color} />)}
                    </Pie>
                    <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ height: 160 }}>
                  <p className="text-lg font-bold text-nimbus-primary dark:text-nimbus-primary-dark">{fmtCompact(openPipelineValue)}</p>
                  <p className="text-[11px] text-nimbus-muted dark:text-nimbus-muted-dark">total</p>
                </div>
              </div>
            )}
            <div className="space-y-1.5 mt-2">
              {pipelineByStage.map(s => (
                <div key={s.stage} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-nimbus-secondary dark:text-nimbus-secondary-dark">
                    <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: s.color }} />
                    {s.label}
                  </span>
                  <span className="font-mono text-nimbus-primary dark:text-nimbus-primary-dark">{fmt(s.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tasks due today + Upcoming meetings */}
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Tasks Due Today</h3>
              <span className="text-xs font-mono text-nimbus-muted dark:text-nimbus-muted-dark">{tasksDueToday.length}</span>
            </div>
            {tasksDueToday.length === 0 ? (
              <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark text-center py-8">No tasks due today</p>
            ) : (
              <ul className="divide-y divide-nimbus-border dark:divide-nimbus-border-dark -mx-1">
                {tasksDueToday.map(t => {
                  const overdue = t.dueDate ? parseISO(t.dueDate) < now : false
                  const subtitle = [t.relatedDealTitle, t.relatedCustomerName].filter(Boolean).join(' · ')
                  return (
                    <li key={t.id} className="flex items-center gap-3 px-1 py-2.5">
                      <input
                        type="checkbox" checked={t.completed} onChange={() => toggleComplete(t.id)}
                        className="rounded border-nimbus-border dark:border-nimbus-border-dark text-nimbus-accent focus:ring-nimbus-accent shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-nimbus-primary dark:text-nimbus-primary-dark truncate">{t.title}</p>
                        {subtitle && <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark truncate">{subtitle}</p>}
                      </div>
                      <span className={`text-xs font-mono shrink-0 ${overdue ? 'text-nimbus-danger font-semibold' : 'text-nimbus-muted dark:text-nimbus-muted-dark'}`}>
                        {t.dueDate ? format(parseISO(t.dueDate), 'HH:mm') : ''}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Upcoming Meetings</h3>
              <span className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark">Today</span>
            </div>
            {upcomingMeetings.length === 0 ? (
              <p className="text-sm text-nimbus-muted dark:text-nimbus-muted-dark text-center py-8">No upcoming meetings</p>
            ) : (
              <ul className="divide-y divide-nimbus-border dark:divide-nimbus-border-dark -mx-1">
                {upcomingMeetings.map(e => {
                  const start = parseISO(e.start)
                  const duration = differenceInMinutes(parseISO(e.end), start)
                  return (
                    <li key={e.id} className="flex items-center gap-3 px-1 py-2.5">
                      <div className="text-right shrink-0 w-12">
                        <p className="text-xs font-mono font-semibold text-nimbus-primary dark:text-nimbus-primary-dark">{format(start, 'HH:mm')}</p>
                        <p className="text-[10px] text-nimbus-muted dark:text-nimbus-muted-dark">{duration}m</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-nimbus-primary dark:text-nimbus-primary-dark truncate">{e.title}</p>
                        <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark truncate">{e.description || e.customerName || '—'}</p>
                      </div>
                      <div
                        className="h-7 w-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0"
                        style={{ backgroundColor: settings.avatarColor }}
                      >
                        {initials}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

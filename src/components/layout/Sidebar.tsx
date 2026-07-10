import { NavLink, Link } from 'react-router-dom'
import {
  LayoutDashboard, TrendingUp, CalendarDays,
  User, Settings, ChevronRight, ChevronLeft, Zap, CircleDot,
  CheckSquare, FileText, Infinity as InfinityIcon, BarChart3, Package
} from 'lucide-react'
import { cn } from '@/utils/formatters'
import { useDealStore } from '@/store/dealStore'
import { useTaskStore } from '@/store/taskStore'
import { useAccountStore } from '@/store/accountStore'
import { useUIStore } from '@/store/uiStore'
import { OPEN_STAGES } from '@/types'

const workspaceNav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/products', icon: Package, label: 'Products' },
  { to: '/sales', icon: TrendingUp, label: 'Sales' },
  { to: '/deals', icon: CircleDot, label: 'Opportunities', countKey: 'openDeals' as const },
  { to: '/analytics', icon: BarChart3, label: 'Analytics' },
  { to: '/calendar', icon: CalendarDays, label: 'Calendar' },
  { to: '/tasks', icon: CheckSquare, label: 'Tasks', countKey: 'openTasks' as const },
]

const recordsNav = [
  { to: '/companies', icon: FileText, label: 'Accounts' },
  { to: '/contacts', icon: User, label: 'Contacts' },
  { to: '/partners', icon: InfinityIcon, label: 'Partners' },
]

const viewsNav = [
  { to: '/deals?view=open', label: 'My open deals', dot: '#ff5a1f' },
  { to: '/deals?view=closing', label: 'Closing this month', dot: '#e0a021' },
  { to: '/deals?view=enterprise', label: 'Enterprise', dot: '#3aae6a' },
]

interface Props {
  collapsed: boolean
  onToggle: () => void
  mobileOpen: boolean
  onMobileClose: () => void
}

export function Sidebar({ collapsed, onToggle, mobileOpen, onMobileClose }: Props) {
  const w = collapsed ? 'w-[68px]' : 'w-[220px]'
  const openDealsCount = useDealStore(s => s.deals.filter(d => OPEN_STAGES.includes(d.stage)).length)
  const openTasksCount = useTaskStore(s => s.tasks.filter(t => !t.completed).length)
  const settings = useAccountStore(s => s.settings)
  const openSettings = useUIStore(s => s.openSettings)
  const countFor = (key?: 'openDeals' | 'openTasks') => {
    if (key === 'openDeals') return openDealsCount
    if (key === 'openTasks') return openTasksCount
    return undefined
  }

  const initials = settings.firstName || settings.lastName
    ? `${settings.firstName.charAt(0)}${settings.lastName.charAt(0)}`.toUpperCase()
    : 'SF'
  const displayName = settings.firstName || settings.lastName
    ? `${settings.firstName} ${settings.lastName}`.trim()
    : 'Your Name'
  const displayRole = settings.role || 'Account Exec'

  const CountPill = ({ count }: { count: number }) => (
    <span className="ml-auto shrink-0 font-mono text-[11px] font-medium bg-nimbus-accent text-white px-1.5 py-px rounded-full">
      {count}
    </span>
  )

  const SectionLabel = ({ children }: { children: string }) => (
    collapsed
      ? <div className="mx-3 my-2 border-t border-nimbus-border dark:border-white/5" />
      : <p className="px-3 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-nimbus-muted dark:text-gray-600">{children}</p>
  )

  const NavItem = ({ to, icon: Icon, label, countKey, onClick }: { to: string; icon: React.ElementType; label: string; countKey?: 'openDeals' | 'openTasks'; onClick?: () => void }) => {
    const count = countFor(countKey)
    return (
      <NavLink
        to={to}
        end={to === '/'}
        onClick={() => { onClick?.(); if (window.innerWidth < 1024) onMobileClose() }}
        title={collapsed ? label : undefined}
        className={({ isActive }) => cn(
          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 group relative',
          isActive
            ? 'bg-nimbus-accent text-white'
            : 'text-nimbus-secondary dark:text-gray-400 hover:bg-nimbus-header dark:hover:bg-white/10 hover:text-nimbus-primary dark:hover:text-white'
        )}
      >
        <Icon size={18} className="shrink-0" />
        {!collapsed && <span className="truncate">{label}</span>}
        {!collapsed && count !== undefined && count > 0 && <CountPill count={count} />}
      </NavLink>
    )
  }

  const ViewItem = ({ to, label, dot }: { to: string; label: string; dot: string }) => (
    <Link
      to={to}
      title={collapsed ? label : undefined}
      onClick={() => { if (window.innerWidth < 1024) onMobileClose() }}
      className={cn(
        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-nimbus-secondary dark:text-gray-400 hover:bg-nimbus-header dark:hover:bg-white/10 hover:text-nimbus-primary dark:hover:text-white transition-all duration-200',
        collapsed && 'justify-center'
      )}
    >
      <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: dot }} />
      {!collapsed && <span className="truncate">{label}</span>}
    </Link>
  )

  const ProfileBlock = ({ onMobileClick }: { onMobileClick?: () => void }) => (
    <div className={cn('flex items-center gap-2.5 px-2 py-2', collapsed && 'justify-center px-0')}>
      <div
        className="h-8 w-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
        style={{ backgroundColor: settings.avatarColor }}
      >
        {initials}
      </div>
      {!collapsed && (
        <>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-nimbus-primary dark:text-white truncate">{displayName}</p>
            <p className="text-xs text-nimbus-muted dark:text-gray-500 truncate">{displayRole}</p>
          </div>
          <button
            onClick={() => { openSettings(); onMobileClick?.() }}
            title="Settings"
            className="shrink-0 text-nimbus-muted dark:text-gray-500 hover:text-nimbus-secondary dark:hover:text-gray-300 p-1 rounded-lg hover:bg-nimbus-header dark:hover:bg-white/10 transition-colors"
          >
            <Settings size={16} />
          </button>
        </>
      )}
    </div>
  )

  const sidebarContent = (
    <aside className={cn(
      'flex flex-col h-full bg-white dark:bg-gray-950 border-r border-nimbus-border dark:border-white/5 transition-all duration-300 ease-in-out',
      w
    )}>
      {/* Logo + toggle */}
      <div className={cn(
        'flex items-center h-16 border-b border-nimbus-border dark:border-white/5 shrink-0',
        collapsed ? 'justify-center px-0' : 'justify-between px-4'
      )}>
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            {settings.companyLogo ? (
              <img src={settings.companyLogo} alt="" className="h-7 w-7 rounded-lg object-cover shrink-0" />
            ) : (
              <div className="h-7 w-7 rounded-lg bg-nimbus-accent flex items-center justify-center shrink-0">
                <Zap className="h-4 w-4 text-white" />
              </div>
            )}
            <span className="text-nimbus-primary dark:text-white font-semibold text-base tracking-tight truncate">{settings.companyName || 'SalesFlow'}</span>
          </div>
        )}
        {collapsed && (
          settings.companyLogo ? (
            <img src={settings.companyLogo} alt="" className="h-8 w-8 rounded-lg object-cover" />
          ) : (
            <div className="h-8 w-8 rounded-lg bg-nimbus-accent flex items-center justify-center">
              <Zap className="h-4 w-4 text-white" />
            </div>
          )
        )}
        <button
          onClick={onToggle}
          className="hidden lg:flex h-6 w-6 items-center justify-center rounded-md text-nimbus-muted dark:text-gray-500 hover:text-nimbus-secondary dark:hover:text-gray-300 hover:bg-nimbus-header dark:hover:bg-white/10 transition-colors shrink-0"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* Main nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        <SectionLabel>Workspace</SectionLabel>
        {workspaceNav.map(item => <NavItem key={item.to} {...item} />)}

        <SectionLabel>Records</SectionLabel>
        {recordsNav.map(item => <NavItem key={item.to} {...item} />)}

        <SectionLabel>Views</SectionLabel>
        {viewsNav.map(item => <ViewItem key={item.to} {...item} />)}
      </nav>

      {/* Profile at bottom */}
      <div className="px-2 py-3 border-t border-nimbus-border dark:border-white/5">
        <ProfileBlock />
      </div>
    </aside>
  )

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-20 bg-black/60 lg:hidden" onClick={onMobileClose} />
      )}

      {/* Mobile drawer */}
      <div className={cn(
        'fixed inset-y-0 left-0 z-30 lg:hidden transition-transform duration-300',
        mobileOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="w-[220px] h-full">
          {/* Force expanded on mobile */}
          <aside className="flex flex-col h-full bg-white dark:bg-gray-950 border-r border-nimbus-border dark:border-white/5 w-[220px]">
            <div className="flex items-center justify-between h-16 border-b border-nimbus-border dark:border-white/5 shrink-0 px-4">
              <div className="flex items-center gap-2 min-w-0">
                {settings.companyLogo ? (
                  <img src={settings.companyLogo} alt="" className="h-7 w-7 rounded-lg object-cover shrink-0" />
                ) : (
                  <div className="h-7 w-7 rounded-lg bg-nimbus-accent flex items-center justify-center shrink-0">
                    <Zap className="h-4 w-4 text-white" />
                  </div>
                )}
                <span className="text-nimbus-primary dark:text-white font-semibold text-base truncate">{settings.companyName || 'SalesFlow'}</span>
              </div>
              <button onClick={onMobileClose} className="text-nimbus-muted dark:text-gray-500 hover:text-nimbus-secondary dark:hover:text-gray-300">
                <ChevronLeft size={18} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
              <p className="px-3 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-nimbus-muted dark:text-gray-600">Workspace</p>
              {workspaceNav.map(({ to, icon: Icon, label, countKey }) => {
                const count = countFor(countKey)
                return (
                  <NavLink key={to} to={to} end={to === '/'} onClick={onMobileClose}
                    className={({ isActive }) => cn(
                      'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                      isActive ? 'bg-nimbus-accent text-white' : 'text-nimbus-secondary dark:text-gray-400 hover:bg-nimbus-header dark:hover:bg-white/10 hover:text-nimbus-primary dark:hover:text-white'
                    )}>
                    <Icon size={18} />
                    <span>{label}</span>
                    {count !== undefined && count > 0 && <CountPill count={count} />}
                  </NavLink>
                )
              })}

              <p className="px-3 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-nimbus-muted dark:text-gray-600">Records</p>
              {recordsNav.map(({ to, icon: Icon, label }) => (
                <NavLink key={to} to={to} onClick={onMobileClose}
                  className={({ isActive }) => cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    isActive ? 'bg-nimbus-accent text-white' : 'text-nimbus-secondary dark:text-gray-400 hover:bg-nimbus-header dark:hover:bg-white/10 hover:text-nimbus-primary dark:hover:text-white'
                  )}>
                  <Icon size={18} />
                  <span>{label}</span>
                </NavLink>
              ))}

              <p className="px-3 pt-4 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-nimbus-muted dark:text-gray-600">Views</p>
              {viewsNav.map(({ to, label, dot }) => (
                <Link key={to} to={to} onClick={onMobileClose}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-nimbus-secondary dark:text-gray-400 hover:bg-nimbus-header dark:hover:bg-white/10 hover:text-nimbus-primary dark:hover:text-white transition-all duration-200">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: dot }} />
                  <span>{label}</span>
                </Link>
              ))}
            </nav>
            <div className="px-2 py-3 border-t border-nimbus-border dark:border-white/5">
              <ProfileBlock onMobileClick={onMobileClose} />
            </div>
          </aside>
        </div>
      </div>

      {/* Desktop static sidebar */}
      <div className="hidden lg:flex h-full">
        {sidebarContent}
      </div>
    </>
  )
}

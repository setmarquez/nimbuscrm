import { useState, useEffect } from 'react'
import { Routes, Route } from 'react-router-dom'
import { Sidebar } from '@/components/layout/Sidebar'
import { Dashboard } from '@/pages/Dashboard'
import { Calendar } from '@/pages/Calendar'
import { Sales } from '@/pages/Sales'
import { Deals } from '@/pages/Deals'
import { DealDetail } from '@/pages/DealDetail'
import { Analytics } from '@/pages/Analytics'
import { Products } from '@/pages/Products'
import { Companies } from '@/pages/Companies'
import { AccountDetail } from '@/pages/AccountDetail'
import { Contacts } from '@/pages/Contacts'
import { Partners } from '@/pages/Partners'
import { PartnerDetail } from '@/pages/PartnerDetail'
import { Tasks } from '@/pages/Tasks'
import { Login } from '@/pages/Login'
import { WorkspaceOnboarding } from '@/pages/WorkspaceOnboarding'
import { SettingsModal } from '@/components/settings/SettingsModal'
import { useAccountStore } from '@/store/accountStore'
import { useWorkspaceStore } from '@/store/workspaceStore'

export default function App() {
  const [collapsed, setCollapsed] = useState(true)
  const [mobileOpen, setMobileOpen] = useState(false)
  const theme = useAccountStore(s => s.settings.theme)
  const { status, init } = useWorkspaceStore()

  useEffect(() => {
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  const menuClick = () => setMobileOpen(o => !o)

  if (status === 'loading') {
    return <div className="flex items-center justify-center h-screen bg-nimbus-page dark:bg-nimbus-page-dark" />
  }

  if (status === 'signed-out') {
    return <Login />
  }

  if (status === 'no-workspace') {
    return <WorkspaceOnboarding />
  }

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-950 overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(c => !c)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Routes>
          <Route path="/" element={<Dashboard onMenuClick={menuClick} />} />
          <Route path="/calendar" element={<Calendar onMenuClick={menuClick} />} />
          <Route path="/sales" element={<Sales onMenuClick={menuClick} />} />
          <Route path="/deals" element={<Deals onMenuClick={menuClick} />} />
          <Route path="/deals/:id" element={<DealDetail onMenuClick={menuClick} />} />
          <Route path="/analytics" element={<Analytics onMenuClick={menuClick} />} />
          <Route path="/products" element={<Products onMenuClick={menuClick} />} />
          <Route path="/customers" element={<Companies onMenuClick={menuClick} />} />
          <Route path="/companies" element={<Companies onMenuClick={menuClick} />} />
          <Route path="/companies/:id" element={<AccountDetail onMenuClick={menuClick} />} />
          <Route path="/contacts" element={<Contacts onMenuClick={menuClick} />} />
          <Route path="/partners" element={<Partners onMenuClick={menuClick} />} />
          <Route path="/partners/:id" element={<PartnerDetail onMenuClick={menuClick} />} />
          <Route path="/tasks" element={<Tasks onMenuClick={menuClick} />} />
        </Routes>
      </main>
      <SettingsModal />
    </div>
  )
}

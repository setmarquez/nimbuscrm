import { useEffect, useRef, useState } from 'react'
import { Check, Eye, EyeOff, Image, Upload, X, Zap } from 'lucide-react'
import { useAccountStore } from '@/store/accountStore'
import { useUIStore } from '@/store/uiStore'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { CountrySelect } from '@/components/ui/CountrySelect'
import { US_STATES } from '@/utils/usStates'
import { TIMEZONES } from '@/utils/timezones'
import type { AccountSettings } from '@/store/accountStore'

type Tab = 'profile' | 'company' | 'preferences'

const CURRENCIES = [
  { code: 'USD', label: 'US Dollar ($)' },
  { code: 'EUR', label: 'Euro (€)' },
  { code: 'GBP', label: 'British Pound (£)' },
  { code: 'CAD', label: 'Canadian Dollar (C$)' },
  { code: 'AUD', label: 'Australian Dollar (A$)' },
  { code: 'JPY', label: 'Japanese Yen (¥)' },
  { code: 'MXN', label: 'Mexican Peso (MX$)' },
  { code: 'BRL', label: 'Brazilian Real (R$)' },
  { code: 'INR', label: 'Indian Rupee (₹)' },
  { code: 'PHP', label: 'Philippine Peso (₱)' },
]

const AVATAR_COLORS = [
  '#ff5a1f', '#34d399', '#f59e0b', '#f87171',
  '#a78bfa', '#38bdf8', '#fb923c', '#ec4899',
]

const selectCls = 'w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20'

function SectionLabel({ children }: { children: string }) {
  return <p className="text-[11px] font-semibold uppercase tracking-wider text-nimbus-muted dark:text-nimbus-muted-dark">{children}</p>
}

export function SettingsModal() {
  const { settings, update, setTheme } = useAccountStore()
  const { settingsOpen, closeSettings } = useUIStore()
  const [tab, setTab] = useState<Tab>('profile')
  const [form, setForm] = useState<AccountSettings>(settings)
  const [showPassword, setShowPassword] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showAvatarPicker, setShowAvatarPicker] = useState(false)
  const [fullNameDraft, setFullNameDraft] = useState('')
  const logoInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (settingsOpen) {
      setForm(settings)
      setFullNameDraft(`${settings.firstName} ${settings.lastName}`.trim())
      setTab('profile')
      setChangingPassword(false)
      setNewPassword('')
      setConfirmPassword('')
      setShowAvatarPicker(false)
      setShowPassword(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settingsOpen])

  const set = <K extends keyof AccountSettings>(k: K, v: AccountSettings[K]) => setForm(f => ({ ...f, [k]: v }))

  const handleClose = () => closeSettings()

  const handleSave = () => {
    update(form)
    closeSettings()
  }

  const handleLogoSelect = (file: File | undefined) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => set('companyLogo', reader.result as string)
    reader.readAsDataURL(file)
  }

  const savePasswordChange = () => {
    if (!newPassword || newPassword !== confirmPassword) return
    set('password', newPassword)
    setChangingPassword(false)
    setNewPassword('')
    setConfirmPassword('')
  }

  const setFullName = (value: string) => {
    setFullNameDraft(value)
    const trimmed = value.trim()
    const [first, ...rest] = trimmed.split(/\s+/)
    setForm(f => ({ ...f, firstName: trimmed ? (first ?? '') : '', lastName: trimmed ? rest.join(' ') : '' }))
  }

  const initials = form.firstName || form.lastName
    ? `${form.firstName.charAt(0)}${form.lastName.charAt(0)}`.toUpperCase()
    : 'SF'
  const displayName = form.firstName || form.lastName ? `${form.firstName} ${form.lastName}`.trim() : 'Your Name'
  const displaySubtitle = `${form.role || 'Account Exec'} · ${form.companyName || 'Your Company'}`

  const tabs: { id: Tab; label: string }[] = [
    { id: 'profile', label: 'Profile' },
    { id: 'company', label: 'Company' },
    { id: 'preferences', label: 'Preferences' },
  ]

  return (
    <Modal open={settingsOpen} onClose={handleClose} title="Settings" subtitle="Manage your account & appearance" size="2xl">
      <div className="space-y-5">
        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 dark:bg-white/5 rounded-xl p-1 w-fit">
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                tab === t.id
                  ? 'bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark'
                  : 'text-nimbus-secondary dark:text-nimbus-secondary-dark hover:text-gray-700 dark:hover:text-gray-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'profile' && (
          <div className="space-y-6">
            {/* Avatar row */}
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-4">
                <div
                  className="h-16 w-16 rounded-full flex items-center justify-center text-white text-xl font-bold shrink-0"
                  style={{ backgroundColor: form.avatarColor }}
                >
                  {initials}
                </div>
                <div>
                  <p className="text-base font-semibold text-nimbus-primary dark:text-nimbus-primary-dark">{displayName}</p>
                  <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">{displaySubtitle}</p>
                </div>
              </div>
              <div className="relative">
                <Button variant="secondary" size="sm" onClick={() => setShowAvatarPicker(s => !s)}>
                  <Image size={14} /> Change photo
                </Button>
                {showAvatarPicker && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowAvatarPicker(false)} />
                    <div className="absolute right-0 top-11 z-20 rounded-xl border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark shadow-lg p-3">
                      <p className="text-xs font-medium text-nimbus-muted dark:text-nimbus-muted-dark mb-2">Choose an avatar color</p>
                      <div className="flex gap-2 flex-wrap max-w-[180px]">
                        {AVATAR_COLORS.map(color => (
                          <button
                            key={color}
                            onClick={() => set('avatarColor', color)}
                            className="h-7 w-7 rounded-full transition-transform hover:scale-110 relative"
                            style={{ backgroundColor: color }}
                          >
                            {form.avatarColor === color && <Check size={12} className="text-white absolute inset-0 m-auto" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Account details */}
            <div className="space-y-3">
              <SectionLabel>Account Details</SectionLabel>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Full name" value={fullNameDraft} onChange={e => setFullName(e.target.value)} placeholder="Jane Smith" />
                <Input label="Email" type="email" value={form.email} onChange={e => set('email', e.target.value)} placeholder="jane@company.com" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <CountrySelect label="Country" value={form.country} onChange={v => set('country', v)} />
                {form.country === 'United States' ? (
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Region / State</label>
                    <select value={form.regionState} onChange={e => set('regionState', e.target.value)} className={`mt-1 ${selectCls}`}>
                      {US_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                ) : (
                  <Input label="Region / State" value={form.regionState} onChange={e => set('regionState', e.target.value)} placeholder="e.g. Ontario" />
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Timezone</label>
                  <select value={form.timezone} onChange={e => set('timezone', e.target.value)} className={`mt-1 ${selectCls}`}>
                    {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Time format</label>
                  <div className="mt-1 flex gap-1 bg-gray-100 dark:bg-white/5 rounded-lg p-1">
                    {(['12h', '24h'] as const).map(fmt => (
                      <button
                        key={fmt}
                        onClick={() => set('timeFormat', fmt)}
                        className={`flex-1 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                          form.timeFormat === fmt
                            ? 'bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark shadow-sm'
                            : 'text-nimbus-secondary dark:text-nimbus-secondary-dark'
                        }`}
                      >
                        {fmt === '12h' ? '12-hour' : '24-hour'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Security */}
            <div className="space-y-3">
              <SectionLabel>Security</SectionLabel>
              {!changingPassword ? (
                <div className="flex items-end gap-3">
                  <div className="flex-1">
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Password</label>
                    <div className="relative mt-1">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        readOnly
                        value={form.password}
                        className={`${selectCls} pr-9`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(s => !s)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                  </div>
                  <Button variant="secondary" size="md" onClick={() => setChangingPassword(true)}>Change password</Button>
                </div>
              ) : (
                <div className="rounded-xl border border-nimbus-accent/30 bg-nimbus-accent/5 p-4 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Input label="New password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="••••••••" />
                    <Input
                      label="Confirm password" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      error={confirmPassword && newPassword !== confirmPassword ? "Passwords don't match" : undefined}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" size="sm" onClick={() => { setChangingPassword(false); setNewPassword(''); setConfirmPassword('') }}>Cancel</Button>
                    <Button size="sm" onClick={savePasswordChange} disabled={!newPassword || newPassword !== confirmPassword}>Save password</Button>
                  </div>
                </div>
              )}
            </div>

            {/* Appearance */}
            <div className="space-y-3">
              <SectionLabel>Appearance</SectionLabel>
              <div className="rounded-xl border border-nimbus-border dark:border-nimbus-border-dark p-4 flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <p className="text-sm font-semibold text-nimbus-primary dark:text-nimbus-primary-dark">Theme</p>
                  <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mt-0.5">Only you can change how the app looks. Applies to your account.</p>
                </div>
                <div className="flex gap-1 bg-gray-100 dark:bg-white/5 rounded-lg p-1 shrink-0">
                  {(['light', 'dark'] as const).map(t => (
                    <button
                      key={t}
                      onClick={() => { setTheme(t); set('theme', t) }}
                      className={`px-4 py-1.5 rounded-md text-sm font-medium capitalize transition-colors ${
                        settings.theme === t
                          ? 'bg-white dark:bg-gray-800 text-nimbus-primary dark:text-nimbus-primary-dark shadow-sm'
                          : 'text-nimbus-secondary dark:text-nimbus-secondary-dark'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'company' && (
          <div className="space-y-4">
            <SectionLabel>Company Details</SectionLabel>

            <div>
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Logo</label>
              <p className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark mb-2">Shown in the sidebar next to your company name.</p>
              <div className="flex items-center gap-3">
                {form.companyLogo ? (
                  <img src={form.companyLogo} alt="Company logo" className="h-10 w-10 rounded-lg object-cover border border-nimbus-border dark:border-nimbus-border-dark" />
                ) : (
                  <div className="h-10 w-10 rounded-lg bg-nimbus-accent flex items-center justify-center shrink-0">
                    <Zap className="h-5 w-5 text-white" />
                  </div>
                )}
                <input
                  ref={logoInputRef} type="file" accept="image/*" className="hidden"
                  onChange={e => handleLogoSelect(e.target.files?.[0])}
                />
                <Button variant="secondary" size="sm" onClick={() => logoInputRef.current?.click()}>
                  <Upload size={13} /> Upload logo
                </Button>
                {form.companyLogo && (
                  <Button variant="ghost" size="sm" onClick={() => set('companyLogo', '')}>
                    <X size={13} /> Remove
                  </Button>
                )}
              </div>
            </div>

            <Input label="Company Name" value={form.companyName} onChange={e => set('companyName', e.target.value)} placeholder="SalesFlow" />
            <Input label="Address" value={form.companyAddress} onChange={e => set('companyAddress', e.target.value)} placeholder="100 Main St, Austin TX 78701" />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Phone" value={form.companyPhone} onChange={e => set('companyPhone', e.target.value)} placeholder="555-0100" />
              <Input label="Email" type="email" value={form.companyEmail} onChange={e => set('companyEmail', e.target.value)} placeholder="hello@company.com" />
            </div>
            <Input label="Website" value={form.companyWebsite} onChange={e => set('companyWebsite', e.target.value)} placeholder="https://company.com" />
          </div>
        )}

        {tab === 'preferences' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <SectionLabel>Currency</SectionLabel>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark">
                Select the currency used across the app for all sales and revenue figures.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {CURRENCIES.map(c => (
                  <button
                    key={c.code}
                    onClick={() => set('currency', c.code)}
                    className={`flex items-center justify-between px-4 py-2.5 rounded-xl border text-sm font-medium transition-colors ${
                      form.currency === c.code
                        ? 'border-nimbus-accent bg-nimbus-accent/5 dark:bg-nimbus-accent/10 text-nimbus-accent'
                        : 'border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:border-gray-300 dark:hover:border-white/20 hover:bg-gray-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <span>{c.label}</span>
                    {form.currency === c.code && <Check size={14} className="text-nimbus-accent" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <SectionLabel>Sales Target</SectionLabel>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark">
                Set your monthly sales target. This is shown as a reference line on the Sales chart.
              </p>
              <Input
                label="Monthly Target" type="number" min={0} value={String(form.monthlyTarget)}
                onChange={e => set('monthlyTarget', Number(e.target.value) || 0)}
                placeholder="2000"
              />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-end gap-2 pt-2 border-t border-gray-100 dark:border-white/10">
          <Button variant="secondary" onClick={handleClose}>Cancel</Button>
          <Button onClick={handleSave}>Save changes</Button>
        </div>
      </div>
    </Modal>
  )
}

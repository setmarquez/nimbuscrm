import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface AccountSettings {
  firstName: string
  lastName: string
  email: string
  role: string
  avatarColor: string
  country: string
  regionState: string
  timezone: string
  timeFormat: '12h' | '24h'
  password: string
  companyName: string
  companyLogo: string // data URL of an uploaded logo image; empty string falls back to the default mark
  companyAddress: string
  companyPhone: string
  companyEmail: string
  companyWebsite: string
  currency: string
  theme: 'light' | 'dark'
  monthlyTarget: number
}

const defaults: AccountSettings = {
  firstName: '',
  lastName: '',
  email: '',
  role: '',
  avatarColor: '#ff5a1f',
  country: 'United States',
  regionState: 'California',
  timezone: '(GMT-08:00) Pacific',
  timeFormat: '12h',
  password: 'password123',
  companyName: 'SalesFlow',
  companyLogo: '',
  companyAddress: '',
  companyPhone: '',
  companyEmail: '',
  companyWebsite: '',
  currency: 'USD',
  theme: 'light',
  monthlyTarget: 2000,
}

interface AccountStore {
  settings: AccountSettings
  update: (patch: Partial<AccountSettings>) => void
  setTheme: (theme: 'light' | 'dark') => void
}

export const useAccountStore = create<AccountStore>()(
  persist(
    (set) => ({
      settings: defaults,
      update: (patch) => set(s => ({ settings: { ...s.settings, ...patch } })),
      setTheme: (theme) => set(s => ({ settings: { ...s.settings, theme } })),
    }),
    {
      name: 'sm_account',
      // Deep-merge settings so newly-added fields (like monthlyTarget) get their default
      // value for existing users instead of being wiped out by persisted-state overwrite.
      merge: (persisted, current) => {
        const persistedState = persisted as Partial<AccountStore> | undefined
        return {
          ...current,
          ...persistedState,
          settings: { ...current.settings, ...persistedState?.settings },
        }
      },
    }
  )
)

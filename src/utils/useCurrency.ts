import { useAccountStore } from '@/store/accountStore'
import { formatCurrency } from './formatters'

export function useCurrency() {
  const currency = useAccountStore(s => s.settings.currency)
  return (value: number) => formatCurrency(value, currency)
}

export function useAxisCurrency() {
  const currency = useAccountStore(s => s.settings.currency)
  return (value: number) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      notation: 'compact',
      maximumFractionDigits: 0,
    }).format(value)
}

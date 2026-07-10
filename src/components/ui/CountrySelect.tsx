import { useState, useRef, useEffect } from 'react'
import { COUNTRIES, getCountryFlag } from '@/utils/countryFlags'
import { cn } from '@/utils/formatters'

interface CountrySelectProps {
  label?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export function CountrySelect({ label, value, onChange, placeholder = 'Select country…', className }: CountrySelectProps) {
  const [query, setQuery] = useState(value)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => setQuery(value), [value])

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        const exact = COUNTRIES.find(c => c.toLowerCase() === query.trim().toLowerCase())
        if (exact) { onChange(exact); setQuery(exact) } else { setQuery(value) }
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open, query, value, onChange])

  const q = query.trim().toLowerCase()
  const matches = COUNTRIES.filter(c => c.toLowerCase().split(/\s+/).some(word => word.startsWith(q))).slice(0, 8)

  const selectCountry = (c: string) => {
    onChange(c)
    setQuery(c)
    setOpen(false)
  }

  return (
    <div ref={ref} className="relative flex flex-col gap-1">
      {label && <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>}
      <input
        value={query}
        onChange={e => { setQuery(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onKeyDown={e => {
          if (e.key === 'Enter' && matches[0]) { e.preventDefault(); selectCountry(matches[0]) }
          if (e.key === 'Escape') { setQuery(value); setOpen(false) }
        }}
        placeholder={placeholder}
        autoComplete="off"
        className={cn(
          'w-full rounded-lg border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark text-nimbus-primary dark:text-nimbus-primary-dark px-3 py-2 text-sm focus:border-nimbus-accent focus:outline-none focus:ring-2 focus:ring-nimbus-accent/20',
          className
        )}
      />
      {open && matches.length > 0 && (
        <div className="absolute z-30 top-full mt-1 w-full max-h-52 overflow-y-auto rounded-lg border border-nimbus-border dark:border-nimbus-border-dark bg-nimbus-surface dark:bg-nimbus-surface-dark shadow-lg py-1">
          {matches.map(c => (
            <button
              key={c}
              type="button"
              onClick={() => selectCountry(c)}
              className="w-full flex items-center gap-2 px-3 py-1.5 text-sm text-left hover:bg-nimbus-header dark:hover:bg-nimbus-header-dark text-nimbus-primary dark:text-nimbus-primary-dark"
            >
              <span>{getCountryFlag(c)}</span> {c}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

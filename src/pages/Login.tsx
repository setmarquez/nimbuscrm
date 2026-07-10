import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import nimbusMark from '@/assets/nimbus-mark.svg'

const REMEMBER_KEY = 'nimbus_remember_email'

type Mode = 'sign-in' | 'sign-up'

export function Login() {
  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [confirmSent, setConfirmSent] = useState(false)

  useEffect(() => {
    const remembered = localStorage.getItem(REMEMBER_KEY)
    if (remembered) {
      setEmail(remembered)
      setRememberMe(true)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      if (mode === 'sign-up') {
        const { error: signUpError } = await supabase.auth.signUp({ email, password })
        if (signUpError) throw signUpError
        setConfirmSent(true)
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        if (signInError) throw signInError
      }
      if (rememberMe) {
        localStorage.setItem(REMEMBER_KEY, email)
      } else {
        localStorage.removeItem(REMEMBER_KEY)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-nimbus-page dark:bg-nimbus-page-dark px-4">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2 justify-center mb-6">
          <img src={nimbusMark} alt="Nimbus CRM" className="h-8 w-8" />
          <span className="text-nimbus-primary dark:text-white font-semibold text-lg tracking-tight">SalesFlow</span>
        </div>

        <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-6 shadow-sm">
          {confirmSent ? (
            <div className="text-center space-y-3 py-4">
              <p className="text-base font-semibold text-nimbus-primary dark:text-nimbus-primary-dark">Check your email</p>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark">
                We sent a confirmation link to <span className="font-medium">{email}</span>. Click it, then come back and sign in.
              </p>
              <Button variant="secondary" size="sm" onClick={() => { setConfirmSent(false); setMode('sign-in') }}>
                Back to sign in
              </Button>
            </div>
          ) : (
            <>
              <h1 className="text-lg font-semibold text-nimbus-primary dark:text-nimbus-primary-dark mb-1">
                {mode === 'sign-in' ? 'Sign in' : 'Create an account'}
              </h1>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mb-5">
                {mode === 'sign-in' ? 'Welcome back — enter your details to continue.' : 'Set up your login to get started.'}
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <Input label="Email" type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com" />
                <Input label="Password" type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" />

                <label className="flex items-center gap-2 text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={e => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-nimbus-border dark:border-nimbus-border-dark text-nimbus-accent focus:ring-nimbus-accent"
                  />
                  Remember me
                </label>

                {error && <p className="text-sm text-nimbus-danger">{error}</p>}

                <Button type="submit" disabled={loading} className="w-full justify-center">
                  {loading ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Sign up'}
                </Button>
              </form>

              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark text-center mt-5">
                {mode === 'sign-in' ? (
                  <>Don't have an account?{' '}
                    <button className="text-nimbus-accent hover:underline font-medium" onClick={() => setMode('sign-up')}>Sign up</button>
                  </>
                ) : (
                  <>Already have an account?{' '}
                    <button className="text-nimbus-accent hover:underline font-medium" onClick={() => setMode('sign-in')}>Sign in</button>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

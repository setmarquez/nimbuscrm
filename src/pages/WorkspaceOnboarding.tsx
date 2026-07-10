import { useState } from 'react'
import { LogOut } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useWorkspaceStore } from '@/store/workspaceStore'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'

type Mode = 'choose' | 'create' | 'join'

export function WorkspaceOnboarding() {
  const { user, refreshMembership, signOut } = useWorkspaceStore()
  const [mode, setMode] = useState<Mode>('choose')
  const [workspaceName, setWorkspaceName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setError('')
    setLoading(true)
    try {
      const { data: workspace, error: createError } = await supabase
        .from('workspaces')
        .insert({ name: workspaceName, created_by: user.id })
        .select()
        .single()
      if (createError) throw createError

      const { error: memberError } = await supabase
        .from('workspace_members')
        .insert({ workspace_id: workspace.id, user_id: user.id, role: 'owner' })
      if (memberError) throw memberError

      await refreshMembership()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create workspace')
    } finally {
      setLoading(false)
    }
  }

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { error: joinError } = await supabase.rpc('join_workspace', { code: inviteCode.trim() })
      if (joinError) throw joinError
      await refreshMembership()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join workspace — check the invite code')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-nimbus-page dark:bg-nimbus-page-dark px-4">
      <div className="w-full max-w-sm">
        <div className="flex justify-end mb-2">
          <button onClick={signOut} className="text-xs text-nimbus-muted dark:text-nimbus-muted-dark hover:text-nimbus-secondary dark:hover:text-nimbus-secondary-dark flex items-center gap-1">
            <LogOut size={12} /> Sign out
          </button>
        </div>

        <div className="rounded-2xl bg-nimbus-surface dark:bg-nimbus-surface-dark border border-nimbus-border dark:border-nimbus-border-dark p-6 shadow-sm">
          {mode === 'choose' && (
            <div className="space-y-3">
              <h1 className="text-lg font-semibold text-nimbus-primary dark:text-nimbus-primary-dark mb-1">Welcome</h1>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mb-4">
                You're not part of a workspace yet. Create a new one for your team, or join one with an invite code.
              </p>
              <Button className="w-full justify-center" onClick={() => setMode('create')}>Create a workspace</Button>
              <Button variant="secondary" className="w-full justify-center" onClick={() => setMode('join')}>Join with an invite code</Button>
            </div>
          )}

          {mode === 'create' && (
            <form onSubmit={handleCreate} className="space-y-4">
              <h1 className="text-lg font-semibold text-nimbus-primary dark:text-nimbus-primary-dark mb-1">Create a workspace</h1>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mb-2">You'll get an invite code to share with your team.</p>
              <Input label="Workspace name" required value={workspaceName} onChange={e => setWorkspaceName(e.target.value)} placeholder="Acme Inc." />
              {error && <p className="text-sm text-nimbus-danger">{error}</p>}
              <div className="flex gap-2">
                <Button type="button" variant="secondary" onClick={() => setMode('choose')}>Back</Button>
                <Button type="submit" disabled={loading} className="flex-1 justify-center">{loading ? 'Creating…' : 'Create workspace'}</Button>
              </div>
            </form>
          )}

          {mode === 'join' && (
            <form onSubmit={handleJoin} className="space-y-4">
              <h1 className="text-lg font-semibold text-nimbus-primary dark:text-nimbus-primary-dark mb-1">Join a workspace</h1>
              <p className="text-sm text-nimbus-secondary dark:text-nimbus-secondary-dark mb-2">Ask a teammate for their workspace's invite code.</p>
              <Input label="Invite code" required value={inviteCode} onChange={e => setInviteCode(e.target.value)} placeholder="e.g. a1b2c3d4" />
              {error && <p className="text-sm text-nimbus-danger">{error}</p>}
              <div className="flex gap-2">
                <Button type="button" variant="secondary" onClick={() => setMode('choose')}>Back</Button>
                <Button type="submit" disabled={loading} className="flex-1 justify-center">{loading ? 'Joining…' : 'Join workspace'}</Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

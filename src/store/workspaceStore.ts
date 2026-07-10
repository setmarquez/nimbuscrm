import { create } from 'zustand'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'

export type AuthStatus = 'loading' | 'signed-out' | 'no-workspace' | 'ready'

interface WorkspaceMembership {
  workspaceId: string
  workspaceName: string
  role: 'owner' | 'member'
}

interface WorkspaceStore {
  status: AuthStatus
  session: Session | null
  user: User | null
  membership: WorkspaceMembership | null
  init: () => void
  refreshMembership: () => Promise<void>
  signOut: () => Promise<void>
}

async function fetchMembership(userId: string): Promise<WorkspaceMembership | null> {
  const { data, error } = await supabase
    .from('workspace_members')
    .select('workspace_id, role, workspaces ( name )')
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle()

  if (error || !data) return null
  const workspaceName = (data.workspaces as unknown as { name: string } | null)?.name ?? ''
  return { workspaceId: data.workspace_id, workspaceName, role: data.role as 'owner' | 'member' }
}

export const useWorkspaceStore = create<WorkspaceStore>()((set, get) => ({
  status: 'loading',
  session: null,
  user: null,
  membership: null,

  init: () => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) {
        set({ status: 'signed-out', session: null, user: null, membership: null })
        return
      }
      const membership = await fetchMembership(session.user.id)
      set({
        session, user: session.user, membership,
        status: membership ? 'ready' : 'no-workspace',
      })
    })

    supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!session) {
        set({ status: 'signed-out', session: null, user: null, membership: null })
        return
      }
      const membership = await fetchMembership(session.user.id)
      set({
        session, user: session.user, membership,
        status: membership ? 'ready' : 'no-workspace',
      })
    })
  },

  refreshMembership: async () => {
    const { user } = get()
    if (!user) return
    const membership = await fetchMembership(user.id)
    set({ membership, status: membership ? 'ready' : 'no-workspace' })
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ status: 'signed-out', session: null, user: null, membership: null })
  },
}))

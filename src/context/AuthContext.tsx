import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { createClient, type Session, type User } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL ?? ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY ?? ''

export const supa = createClient(
  SUPABASE_URL || 'http://localhost:54321',
  SUPABASE_ANON_KEY || 'missing-anon-key'
)

export type Role = 'admin' | 'student'

export type UserProfile = {
  id: string
  email: string
  role: Role
  name: string | null
  created_at: string
}

export type LeaderboardRow = {
  id: string
  name: string | null
  total_xp: number
  weekly_xp: number
  solved_problems: number
  completed_topics: number
}

type AuthState = {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  loading: boolean
  isAdmin: boolean
}

const AuthCtx = createContext<AuthState>({
  user: null,
  session: null,
  profile: null,
  loading: true,
  isAdmin: false,
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    profile: null,
    loading: true,
    isAdmin: false,
  })

  async function loadProfile(userId: string) {
    const { data } = await supa
      .from('profiles')
      .select('id, email, role, name, created_at')
      .eq('id', userId)
      .single()
    const profile = (data as UserProfile) ?? null
    setState((s) => ({
      ...s,
      profile,
      isAdmin: profile?.role === 'admin',
    }))
  }

  useEffect(() => {
    let mounted = true

    supa.auth.getSession().then(({ data }) => {
      if (!mounted) return
      const session = data.session
      setState((s) => ({ ...s, session, user: session?.user ?? null, loading: false }))
      if (session?.user) void loadProfile(session.user.id)
    })

    const { data: sub } = supa.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return
      setState((s) => ({
        ...s,
        session,
        user: session?.user ?? null,
        loading: false,
        profile: session ? s.profile : null,
        isAdmin: false,
      }))
      if (session?.user) void loadProfile(session.user.id)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  return <AuthCtx.Provider value={state}>{children}</AuthCtx.Provider>
}

export function useAuth(): AuthState & { signOut: () => Promise<void> } {
  const ctx = useContext(AuthCtx)
  return {
    ...ctx,
    signOut: async () => {
      await supa.auth.signOut()
    },
  }
}
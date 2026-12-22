import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { supa } from '../lib/supabase'
import type { UserProfile } from '../types'
import { AuthCtx } from './auth-ctx'

function hasInviteOrRecoveryHash(): boolean {
  if (typeof window === 'undefined') return false
  const hash = window.location.hash
  const search = window.location.search
  return (
    hash.includes('type=recovery') ||
    hash.includes('type=invite') ||
    search.includes('type=recovery') ||
    search.includes('type=invite')
  )
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [recoveryMode, setRecoveryMode] = useState<boolean>(() => hasInviteOrRecoveryHash())

  const loadProfile = useCallback(async (userId: string) => {
    const { data } = await supa
      .from('profiles')
      .select('id, email, role, name, created_at')
      .eq('id', userId)
      .maybeSingle()
    setProfile((data as UserProfile | null) ?? null)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadProfile(user.id)
    }
  }, [user, loadProfile])

  const clearRecoveryMode = useCallback(() => {
    setRecoveryMode(false)
  }, [])

  const signOut = useCallback(async () => {
    await supa.auth.signOut()
    setProfile(null)
    setUser(null)
    setSession(null)
    setRecoveryMode(false)
  }, [])

  useEffect(() => {
    let mounted = true

    supa.auth.getSession().then(async ({ data }) => {
      if (!mounted) return
      const activeSession = data.session
      setSession(activeSession)
      setUser(activeSession?.user ?? null)
      if (activeSession?.user) {
        await loadProfile(activeSession.user.id)
      }
      if (mounted) setLoading(false)
    })

    const { data: sub } = supa.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return
      if (event === 'PASSWORD_RECOVERY') {
        setRecoveryMode(true)
      }
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      if (nextSession?.user) {
        void loadProfile(nextSession.user.id)
      } else {
        setProfile(null)
      }
      setLoading(false)
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [loadProfile])

  return (
    <AuthCtx.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isAdmin: profile?.role === 'admin',
        recoveryMode,
        refreshProfile,
        clearRecoveryMode,
        signOut,
      }}
    >
      {children}
    </AuthCtx.Provider>
  )
}

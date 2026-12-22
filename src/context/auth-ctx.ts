import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { UserProfile } from '../types'

export type AuthState = {
  user: User | null
  session: Session | null
  profile: UserProfile | null
  loading: boolean
  isAdmin: boolean
  recoveryMode: boolean
  refreshProfile: () => Promise<void>
  clearRecoveryMode: () => void
  signOut: () => Promise<void>
}

export const AuthCtx = createContext<AuthState>({
  user: null,
  session: null,
  profile: null,
  loading: true,
  isAdmin: false,
  recoveryMode: false,
  refreshProfile: async () => {},
  clearRecoveryMode: () => {},
  signOut: async () => {},
})

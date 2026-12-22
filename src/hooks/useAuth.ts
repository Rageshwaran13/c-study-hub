import { useContext } from 'react'
import { AuthCtx, type AuthState } from '../context/auth-ctx'

export function useAuth(): AuthState {
  return useContext(AuthCtx)
}

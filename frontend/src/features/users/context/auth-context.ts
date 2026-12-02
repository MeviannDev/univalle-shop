import { createContext } from 'react'
import type { AuthenticatedUser, LoginResponse } from '../api/auth-api'

export const ACCESS_TOKEN_KEY = 'accessToken'

export type AuthState =
  | { status: 'loading' }
  | { status: 'anonymous' }
  | { status: 'authenticated'; user: AuthenticatedUser }
  | { status: 'error'; message: string }

export interface AuthContextValue {
  state: AuthState
  login: (response: LoginResponse) => void
  logout: () => void
  retrySessionValidation: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

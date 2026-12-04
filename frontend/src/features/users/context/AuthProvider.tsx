import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import {
  AuthApiError,
  getCurrentUser,
  type LoginResponse,
} from '../api/auth-api'
import {
  ACCESS_TOKEN_KEY,
  AuthContext,
  type AuthState,
} from './auth-context'

export function AuthProvider({ children }: PropsWithChildren) {
  const [state, setState] = useState<AuthState>(() =>
    sessionStorage.getItem(ACCESS_TOKEN_KEY)
      ? { status: 'loading' }
      : { status: 'anonymous' },
  )

  const loadSession = useCallback(async (accessToken: string) => {
    try {
      const user = await getCurrentUser(accessToken)
      if (user.status !== 'ACTIVE') {
        sessionStorage.removeItem(ACCESS_TOKEN_KEY)
        setState({ status: 'anonymous' })
        return
      }
      setState({ status: 'authenticated', user })
    } catch (error) {
      if (
        error instanceof AuthApiError &&
        (error.status === 401 || error.status === 404)
      ) {
        sessionStorage.removeItem(ACCESS_TOKEN_KEY)
        setState({ status: 'anonymous' })
        return
      }
      setState({
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo validar la sesión.',
      })
    }
  }, [])

  // The token is checked against the Gateway when the app starts.
  useEffect(() => {
    const accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY)
    if (accessToken) {
      // oxlint-disable-next-line react/set-state-in-effect
      void loadSession(accessToken)
    }
  }, [loadSession])

  const retrySessionValidation = useCallback(() => {
    const accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY)
    if (!accessToken) {
      setState({ status: 'anonymous' })
      return
    }
    setState({ status: 'loading' })
    void loadSession(accessToken)
  }, [loadSession])

  const login = useCallback((response: LoginResponse) => {
    if (response.user.status !== 'ACTIVE') {
      throw new Error('La cuenta no está activa.')
    }
    sessionStorage.setItem(ACCESS_TOKEN_KEY, response.accessToken)
    setState({ status: 'authenticated', user: response.user })
  }, [])

  const logout = useCallback(() => {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY)
    setState({ status: 'anonymous' })
  }, [])

  const value = useMemo(
    () => ({
      state,
      login,
      logout,
      retrySessionValidation,
    }),
    [state, login, logout, retrySessionValidation],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../features/users/context/useAuth'

export function RequireAuthentication() {
  const { state, retrySessionValidation } = useAuth()

  if (state.status === 'loading') {
    return <RouteMessage message="Validando tu sesión…" />
  }
  if (state.status === 'error') {
    return (
      <RouteMessage
        message="No pudimos validar tu sesión. Comprueba tu conexión e inténtalo de nuevo."
        actionLabel="Reintentar"
        onAction={retrySessionValidation}
      />
    )
  }
  if (state.status === 'anonymous') {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}

export function RequireAnonymous() {
  const { state, retrySessionValidation } = useAuth()

  if (state.status === 'loading') {
    return <RouteMessage message="Validando tu sesión…" />
  }
  if (state.status === 'error') {
    return (
      <RouteMessage
        message="No pudimos validar tu sesión. Comprueba tu conexión e inténtalo de nuevo."
        actionLabel="Reintentar"
        onAction={retrySessionValidation}
      />
    )
  }
  if (state.status === 'authenticated') {
    return <Navigate to="/catalog.html" replace />
  }
  return <Outlet />
}

export function RequireAdmin() {
  const { state } = useAuth()

  if (state.status !== 'authenticated') {
    return <Navigate to="/" replace />
  }
  if (state.user.role !== 'ADMIN') {
    return <Navigate to="/catalog.html" replace />
  }
  return <Outlet />
}

function RouteMessage({
  message,
  actionLabel,
  onAction,
}: {
  message: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <main className="auth-page">
      <section className="auth-card" aria-live="polite">
        <p className="auth-description">{message}</p>
        {actionLabel && onAction && (
          <button className="auth-submit" type="button" onClick={onAction}>
            {actionLabel}
          </button>
        )}
      </section>
    </main>
  )
}

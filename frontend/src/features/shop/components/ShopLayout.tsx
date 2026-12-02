import { useNavigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../users/context/useAuth'

export function ShopLayout() {
  const { state, logout } = useAuth()
  const navigate = useNavigate()

  if (state.status !== 'authenticated') return null

  function handleLogout() {
    logout()
    navigate('/', { replace: true })
  }

  return (
    <>
      <header className="site-header">
        <div className="header-inner">
          <div className="brand" aria-label="Univalle Shop">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <path d="M7.5 11h17l-1.4 14h-14L7.5 11Z" />
                <path d="M12 12V8.5a4 4 0 0 1 8 0V12" />
                <path d="M12.5 17h7" />
              </svg>
            </span>
            <span className="brand-name">
              Univalle <strong>Shop</strong>
            </span>
          </div>
          <div className="header-actions">
            <span className="shop-user-name">
              {state.user.firstName} {state.user.lastName}
            </span>
            <button
              className="button button-small"
              type="button"
              onClick={handleLogout}
            >
              Cerrar sesión
            </button>
          </div>
        </div>
      </header>
      <Outlet />
    </>
  )
}

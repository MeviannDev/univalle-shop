import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LandingFooter } from '../../users/components/landing/LandingFooter'
import { useAuth } from '../../users/context/useAuth'

export function ShopLayout() {
  const { state, logout } = useAuth()
  const { pathname } = useLocation()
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
          <nav className="main-nav" aria-label="Navegación principal">
            <Link
              className={pathname === '/catalog.html' ? 'is-active' : undefined}
              to="/catalog.html"
              aria-current={pathname === '/catalog.html' ? 'page' : undefined}
            >
              Catálogo
            </Link>
            <Link
              className={pathname === '/recommendations' ? 'is-active' : undefined}
              to="/recommendations"
              aria-current={pathname === '/recommendations' ? 'page' : undefined}
            >
              Para ti
            </Link>
            <Link
              className={pathname === '/cart' ? 'is-active' : undefined}
              to="/cart"
              aria-current={pathname === '/cart' ? 'page' : undefined}
            >
              Carrito
            </Link>
            <Link
              className={pathname === '/account' ? 'is-active' : undefined}
              to="/account"
              aria-current={pathname === '/account' ? 'page' : undefined}
            >
              Mi cuenta
            </Link>
            {state.user.role === 'ADMIN' && (
              <Link
                className={pathname === '/admin/users' ? 'is-active' : undefined}
                to="/admin/users"
                aria-current={
                  pathname === '/admin/users' ? 'page' : undefined
                }
              >
                Usuarios
              </Link>
            )}
          </nav>
          <div className="header-actions">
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
      <LandingFooter />
    </>
  )
}

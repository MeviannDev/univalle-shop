import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { LandingFooter } from '../../users/components/landing/LandingFooter'
import { useAuth } from '../../users/context/useAuth'
import {
  CART_UPDATED_EVENT,
  getCart,
  removeCartItem,
  updateCartItem,
  type Cart,
} from '../../orders/api/orders-api'
import './shop-layout.css'

export function ShopLayout() {
  const { state, logout } = useAuth()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const accountMenuRef = useRef<HTMLDivElement>(null)
  const cartDialogRef = useRef<HTMLDialogElement>(null)
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false)
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false)
  const [cart, setCart] = useState<Cart | null>(null)
  const [isCartLoading, setIsCartLoading] = useState(true)
  const [cartError, setCartError] = useState('')
  const [updatingProductId, setUpdatingProductId] = useState('')

  const refreshCart = useCallback(async () => {
    setCartError('')
    try {
      setCart(await getCart())
    } catch (error) {
      setCartError(
        error instanceof Error
          ? error.message
          : 'No fue posible cargar el carrito.',
      )
    } finally {
      setIsCartLoading(false)
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void refreshCart()
    window.addEventListener(CART_UPDATED_EVENT, refreshCart)
    return () => window.removeEventListener(CART_UPDATED_EVENT, refreshCart)
  }, [refreshCart])

  useEffect(() => {
    const dialog = cartDialogRef.current
    if (!dialog) return

    if (isCartDrawerOpen && !dialog.open) {
      dialog.showModal()
    } else if (!isCartDrawerOpen && dialog.open) {
      dialog.close()
    }
  }, [isCartDrawerOpen])

  useEffect(() => {
    if (!isAccountMenuOpen) return

    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !accountMenuRef.current?.contains(event.target)
      ) {
        setIsAccountMenuOpen(false)
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsAccountMenuOpen(false)
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [isAccountMenuOpen])

  if (state.status !== 'authenticated') return null

  function handleLogout() {
    if (!window.confirm('¿Estás seguro de que quieres cerrar sesión?')) return

    logout()
    navigate('/', { replace: true })
  }

  async function handleQuantityChange(productId: string, quantity: number) {
    setUpdatingProductId(productId)
    setCartError('')
    try {
      await updateCartItem(productId, quantity)
    } catch (error) {
      setCartError(
        error instanceof Error
          ? error.message
          : 'No fue posible actualizar la cantidad.',
      )
    } finally {
      setUpdatingProductId('')
    }
  }

  async function handleRemoveItem(productId: string) {
    setUpdatingProductId(productId)
    setCartError('')
    try {
      await removeCartItem(productId)
    } catch (error) {
      setCartError(
        error instanceof Error
          ? error.message
          : 'No fue posible quitar el producto.',
      )
    } finally {
      setUpdatingProductId('')
    }
  }

  function handleRetryCart() {
    setIsCartLoading(true)
    void refreshCart()
  }

  const cartCount =
    cart?.items.reduce((count, item) => count + item.quantity, 0) ?? 0
  const isAccountActive = pathname === '/account' || pathname === '/admin/users'

  return (
    <div className="shop-layout">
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
            <div className="shop-account-menu" ref={accountMenuRef}>
              <button
                className={`shop-account-trigger${isAccountActive ? ' is-active' : ''}`}
                type="button"
                aria-expanded={isAccountMenuOpen}
                aria-controls="shop-account-dropdown"
                onClick={() => setIsAccountMenuOpen((isOpen) => !isOpen)}
              >
                Mi cuenta
                <span aria-hidden="true">⌄</span>
              </button>
              {isAccountMenuOpen && (
                <div className="shop-account-dropdown" id="shop-account-dropdown">
                  <Link
                    to="/account"
                    onClick={() => setIsAccountMenuOpen(false)}
                  >
                    Ver mi cuenta
                  </Link>
                  <button
                    className="shop-account-logout"
                    type="button"
                    onClick={handleLogout}
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          </nav>
          <div className="header-actions">
            <button
              className="button button-small shop-cart-trigger"
              type="button"
              aria-label={`Abrir carrito: ${cartCount} ${cartCount === 1 ? 'producto' : 'productos'}`}
              aria-haspopup="dialog"
              aria-expanded={isCartDrawerOpen}
              onClick={() => setIsCartDrawerOpen(true)}
            >
              <svg
                className="shop-cart-icon"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path d="M3 4h2l2.2 10.1a2 2 0 0 0 2 1.6h8.4a2 2 0 0 0 1.9-1.4L21 8H6" />
                <circle cx="10" cy="20" r="1" />
                <circle cx="18" cy="20" r="1" />
              </svg>
              <span className="shop-cart-label">Carrito</span>
              <span className="shop-cart-count" aria-hidden="true">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>
      <dialog
        ref={cartDialogRef}
        className="shop-cart-dialog"
        aria-labelledby="shop-cart-title"
        onCancel={() => setIsCartDrawerOpen(false)}
        onClose={() => setIsCartDrawerOpen(false)}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            setIsCartDrawerOpen(false)
          }
        }}
      >
        <div className="shop-cart-content">
          <header className="shop-cart-header">
            <div>
              <p className="eyebrow">Tu compra</p>
              <h2 id="shop-cart-title">Carrito</h2>
            </div>
            <button
              className="shop-cart-close"
              type="button"
              aria-label="Cerrar carrito"
              autoFocus
              onClick={() => setIsCartDrawerOpen(false)}
            >
              ×
            </button>
          </header>
          {cartError && (
            <div className="shop-cart-error" role="alert">
              <p>{cartError}</p>
              <button type="button" onClick={handleRetryCart}>
                Reintentar
              </button>
            </div>
          )}
          {isCartLoading && !cart ? (
            <p className="shop-cart-message" role="status">
              Cargando tu carrito…
            </p>
          ) : cartError && !cart ? (
            <p className="shop-cart-message">No pudimos mostrar el carrito.</p>
          ) : !cart || cart.items.length === 0 ? (
            <div className="shop-cart-message">
              <p>Tu carrito está vacío.</p>
              <Link
                className="button button-outline"
                to="/catalog.html"
                onClick={() => setIsCartDrawerOpen(false)}
              >
                Explorar catálogo
              </Link>
            </div>
          ) : (
            <>
              <div className="shop-cart-items">
                {cart.items.map((item) => (
                  <article className="shop-cart-item" key={item.productId}>
                    <div className="shop-cart-item-details">
                      <h3>{item.name}</h3>
                      <p>
                        {formatPrice(
                          item.unitPrice.amount,
                          item.unitPrice.currency,
                        )}{' '}
                        por unidad
                      </p>
                    </div>
                    <strong>
                      {formatPrice(item.subtotal.amount, item.subtotal.currency)}
                    </strong>
                    <div className="shop-cart-item-actions">
                      <div
                        className="checkout-quantity"
                        aria-label={`Cantidad de ${item.name}`}
                      >
                        <button
                          type="button"
                          aria-label={`Disminuir cantidad de ${item.name}`}
                          disabled={
                            item.quantity <= 1 ||
                            updatingProductId === item.productId
                          }
                          onClick={() =>
                            void handleQuantityChange(
                              item.productId,
                              item.quantity - 1,
                            )
                          }
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Aumentar cantidad de ${item.name}`}
                          disabled={
                            item.quantity >= 99 ||
                            updatingProductId === item.productId
                          }
                          onClick={() =>
                            void handleQuantityChange(
                              item.productId,
                              item.quantity + 1,
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="checkout-remove"
                        type="button"
                        disabled={updatingProductId === item.productId}
                        onClick={() => void handleRemoveItem(item.productId)}
                      >
                        Quitar
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              <footer className="shop-cart-footer">
                <p>
                  <span>Total</span>
                  <strong>
                    {formatPrice(cart.total.amount, cart.total.currency)}
                  </strong>
                </p>
                <Link
                  className="button button-primary"
                  to="/cart"
                  onClick={() => setIsCartDrawerOpen(false)}
                >
                  Ir al carrito
                </Link>
              </footer>
            </>
          )}
        </div>
      </dialog>
      <Outlet />
      <LandingFooter />
    </div>
  )
}

function formatPrice(amount: number, currency: string) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

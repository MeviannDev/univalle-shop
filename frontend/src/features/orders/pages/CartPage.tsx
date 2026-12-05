import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCatalogProducts } from '../../catalog/api/catalog-api'
import { useAuth } from '../../users/context/useAuth'
import {
  checkoutCart,
  getOrder,
  getCart,
  removeCartItem,
  updateCartItem,
  type Cart,
  type Order,
} from '../api/orders-api'
import { recordRecommendationEvent } from '../../recommendations/api/recommendations-api'

const formatPrice = (amount: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount)

const statusMessage: Record<string, string> = {
  PAID: 'Pago aprobado. Tu pedido quedó confirmado.',
  PENDING_PAYMENT: 'El pago está pendiente de confirmación.',
  PAYMENT_FAILED: 'El pago fue rechazado. Tu carrito se conservó para que intentes de nuevo.',
}

export function CartPage() {
  const { state } = useAuth()
  const [cart, setCart] = useState<Cart | null>(null)
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [checkingOrder, setCheckingOrder] = useState(false)
  const [updatingProductId, setUpdatingProductId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID(),
  )

  useEffect(() => {
    const controller = new AbortController()
    void getCart(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setCart(result)
      })
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'No fue posible cargar el carrito.',
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [])

  async function changeQuantity(productId: string, quantity: number) {
    setUpdatingProductId(productId)
    setError('')
    setOrder(null)
    try {
      setCart(await updateCartItem(productId, quantity))
    } catch (updateError) {
      setError(
        updateError instanceof Error
          ? updateError.message
          : 'No fue posible actualizar la cantidad.',
      )
    } finally {
      setUpdatingProductId('')
    }
  }

  async function handleRemove(productId: string) {
    setUpdatingProductId(productId)
    setError('')
    setOrder(null)
    try {
      await removeCartItem(productId)
      setCart(await getCart())
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : 'No fue posible quitar el producto.',
      )
    } finally {
      setUpdatingProductId('')
    }
  }

  async function handleCheckout() {
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      const completedOrder = await checkoutCart('CARD', idempotencyKey)
      setOrder(completedOrder)
      setIdempotencyKey(crypto.randomUUID())
      try {
        setCart(await getCart())
      } catch {
        setNotice(
          'El pedido fue procesado, pero no pudimos actualizar el estado del carrito.',
        )
      }

      if (completedOrder.status === 'PAID' && state.status === 'authenticated') {
        try {
          await registerPurchaseEvents(completedOrder, state.user.id)
        } catch {
          setNotice((current) =>
            [
              current,
              'El pago se aprobó, pero no pudimos registrar la compra para personalizar tus próximas recomendaciones.',
            ]
              .filter(Boolean)
              .join(' '),
          )
        }
      }
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : 'No fue posible completar el pago. Puedes intentarlo de nuevo.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCheckOrderStatus() {
    if (!order) return
    setCheckingOrder(true)
    setError('')
    try {
      const updatedOrder = await getOrder(order.id)
      setOrder(updatedOrder)
      if (
        order.status !== 'PAID' &&
        updatedOrder.status === 'PAID' &&
        state.status === 'authenticated'
      ) {
        try {
          await registerPurchaseEvents(updatedOrder, state.user.id)
        } catch {
          setNotice(
            'El pago se aprobó, pero no pudimos registrar la compra para personalizar tus próximas recomendaciones.',
          )
        }
      }
    } catch (statusError) {
      setError(
        statusError instanceof Error
          ? statusError.message
          : 'No fue posible consultar el estado del pedido.',
      )
    } finally {
      setCheckingOrder(false)
    }
  }

  return (
    <main className="checkout-page page-width">
      <header className="checkout-heading">
        <p className="eyebrow">Tu compra</p>
        <h1>Carrito y pago</h1>
        <p className="section-description">
          El pago es una simulación: no ingreses ni compartas datos reales de tarjeta.
        </p>
      </header>

      {error && <p className="checkout-error" role="alert">{error}</p>}
      {notice && <p className="checkout-notice" role="status">{notice}</p>}
      {order && (
        <section className="checkout-result" aria-live="polite">
          <h2>{statusMessage[order.status] ?? `Estado del pedido: ${order.status}`}</h2>
          <p>
            Pedido <strong>{order.id}</strong> · Total{' '}
            <strong>{formatPrice(order.total.amount)}</strong>
          </p>
          {order.status === 'PAID' && (
            <Link to="/recommendations">Ver mis recomendaciones</Link>
          )}
          {order.status === 'PENDING_PAYMENT' && (
            <button
              className="button button-outline"
              type="button"
              disabled={checkingOrder}
              onClick={() => void handleCheckOrderStatus()}
            >
              {checkingOrder ? 'Consultando...' : 'Consultar estado del pago'}
            </button>
          )}
        </section>
      )}

      {loading ? (
        <p role="status">Cargando carrito...</p>
      ) : !cart || cart.items.length === 0 ? (
        <section className="checkout-empty">
          <p>Tu carrito está vacío.</p>
          <Link className="button" to="/catalog.html">Ir al catálogo</Link>
        </section>
      ) : (
        <div className="checkout-layout">
          <section className="checkout-items" aria-label="Productos en el carrito">
            {cart.items.map((item) => (
              <article className="checkout-item" key={item.productId}>
                <div>
                  <h2>{item.name}</h2>
                  <p>{formatPrice(item.unitPrice.amount)} por unidad</p>
                </div>
                <div className="checkout-item-actions">
                  <div className="checkout-quantity" aria-label="Cantidad">
                    <button
                      type="button"
                      aria-label={`Disminuir cantidad de ${item.name}`}
                      disabled={item.quantity <= 1 || updatingProductId === item.productId}
                      onClick={() =>
                        void changeQuantity(item.productId, item.quantity - 1)
                      }
                    >
                      −
                    </button>
                    <span>{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Aumentar cantidad de ${item.name}`}
                      disabled={item.quantity >= 99 || updatingProductId === item.productId}
                      onClick={() =>
                        void changeQuantity(item.productId, item.quantity + 1)
                      }
                    >
                      +
                    </button>
                  </div>
                  <strong>{formatPrice(item.subtotal.amount)}</strong>
                  <button
                    className="checkout-remove"
                    type="button"
                    disabled={updatingProductId === item.productId}
                    onClick={() => void handleRemove(item.productId)}
                  >
                    Quitar
                  </button>
                </div>
              </article>
            ))}
          </section>

          <aside className="checkout-summary">
            <h2>Resumen</h2>
            <p>
              <span>Total</span>
              <strong>{formatPrice(cart.total.amount)}</strong>
            </p>
            <fieldset>
              <legend>Pasarela simulada</legend>
              <span>Tarjeta de prueba</span>
              <small>La aprobación o rechazo se determina en el backend de pruebas.</small>
            </fieldset>
            <button
              className="button"
              type="button"
              disabled={submitting || cart.items.length === 0}
              onClick={() => void handleCheckout()}
            >
              {submitting ? 'Procesando pago...' : 'Confirmar y pagar'}
            </button>
          </aside>
        </div>
      )}
    </main>
  )
}

async function registerPurchaseEvents(order: Order, userId: string) {
  const products = await getCatalogProducts(new AbortController().signal)
  const categoriesById = new Map(
    products.map((product) => [product.id, product.category]),
  )
  await Promise.all(
    order.items.map((item) => {
      const category = categoriesById.get(item.productId)
      if (!category) {
        throw new Error(
          `No se encontró la categoría de ${item.name} para registrar la compra.`,
        )
      }
      return recordRecommendationEvent({
        userId,
        productId: item.productId,
        category,
        type: 'purchase',
      })
    }),
  )
}

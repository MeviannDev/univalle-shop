import { ACCESS_TOKEN_KEY } from '../../users/context/auth-context'
import { requestJson } from '../../users/api/auth-api'

export interface Money {
  amount: number
  currency: string
}

export interface CartItem {
  productId: string
  name: string
  unitPrice: Money
  quantity: number
  subtotal: Money
}

export interface Cart {
  id: string
  items: CartItem[]
  total: Money
}

export interface Order {
  id: string
  status: string
  items: CartItem[]
  total: Money
  paymentId: string | null
}

export type PaymentMethod = 'CARD' | 'PSE'

export const CART_UPDATED_EVENT = 'univalle-shop:cart-updated'

function notifyCartUpdated() {
  window.dispatchEvent(new Event(CART_UPDATED_EVENT))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isMoney(value: unknown): value is Money {
  return (
    isRecord(value) &&
    typeof value.amount === 'number' &&
    typeof value.currency === 'string'
  )
}

function isCartItem(value: unknown): value is CartItem {
  return (
    isRecord(value) &&
    typeof value.productId === 'string' &&
    typeof value.name === 'string' &&
    isMoney(value.unitPrice) &&
    Number.isInteger(value.quantity) &&
    isMoney(value.subtotal)
  )
}

function parseCart(value: unknown): Cart {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    !Array.isArray(value.items) ||
    !value.items.every(isCartItem) ||
    !isMoney(value.total)
  ) {
    throw new Error('La respuesta del carrito tiene un formato inesperado.')
  }
  return {
    id: value.id,
    items: value.items,
    total: value.total,
  }
}

function parseOrder(value: unknown): Order {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.status !== 'string' ||
    !Array.isArray(value.items) ||
    !value.items.every(isCartItem) ||
    !isMoney(value.total) ||
    (value.paymentId !== null && typeof value.paymentId !== 'string')
  ) {
    throw new Error('La respuesta del pago tiene un formato inesperado.')
  }
  return {
    id: value.id,
    status: value.status,
    items: value.items,
    total: value.total,
    paymentId: value.paymentId,
  }
}

function authorizedInit(init: RequestInit = {}): RequestInit {
  const accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY)
  if (!accessToken) {
    throw new Error('Inicia sesión para continuar con tu compra.')
  }
  const headers = new Headers(init.headers)
  headers.set('authorization', `Bearer ${accessToken}`)
  return { ...init, headers }
}

export async function getCart(signal?: AbortSignal): Promise<Cart> {
  return parseCart(
    await requestJson('/cart', authorizedInit({ signal })),
  )
}

export async function addCartItem(
  productId: string,
  quantity = 1,
): Promise<Cart> {
  const cart = parseCart(
    await requestJson(
      '/cart/items',
      authorizedInit({
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ productId, quantity }),
      }),
    ),
  )
  notifyCartUpdated()
  return cart
}

export async function updateCartItem(
  productId: string,
  quantity: number,
): Promise<Cart> {
  const cart = parseCart(
    await requestJson(
      `/cart/items/${encodeURIComponent(productId)}`,
      authorizedInit({
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ quantity }),
      }),
    ),
  )
  notifyCartUpdated()
  return cart
}

export async function removeCartItem(productId: string): Promise<void> {
  await requestJson(
    `/cart/items/${encodeURIComponent(productId)}`,
    authorizedInit({ method: 'DELETE' }),
  )
  notifyCartUpdated()
}

export async function checkoutCart(
  paymentMethod: PaymentMethod,
  idempotencyKey: string,
): Promise<Order> {
  const order = parseOrder(
    await requestJson(
      '/orders',
      authorizedInit({
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'idempotency-key': idempotencyKey,
        },
        body: JSON.stringify({ paymentMethod }),
      }),
    ),
  )
  notifyCartUpdated()
  return order
}

export async function getOrder(orderId: string): Promise<Order> {
  return parseOrder(
    await requestJson(
      `/orders/${encodeURIComponent(orderId)}`,
      authorizedInit(),
    ),
  )
}

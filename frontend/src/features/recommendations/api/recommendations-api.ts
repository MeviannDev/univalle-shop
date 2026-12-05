import { ACCESS_TOKEN_KEY } from '../../users/context/auth-context'
import { requestJson } from '../../users/api/auth-api'
import type { Product } from '../../catalog/api/catalog-api'

export interface Recommendation {
  productId: string
  category: string
  score: 'high' | 'medium' | 'low'
  scoreValue: number
  reason: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isRecommendation(value: unknown): value is Recommendation {
  return (
    isRecord(value) &&
    typeof value.productId === 'string' &&
    typeof value.category === 'string' &&
    (value.score === 'high' ||
      value.score === 'medium' ||
      value.score === 'low') &&
    typeof value.scoreValue === 'number' &&
    typeof value.reason === 'string'
  )
}

function authorizedInit(init: RequestInit = {}): RequestInit {
  const accessToken = sessionStorage.getItem(ACCESS_TOKEN_KEY)
  if (!accessToken) {
    throw new Error('Inicia sesión para ver tus recomendaciones.')
  }
  const headers = new Headers(init.headers)
  headers.set('authorization', `Bearer ${accessToken}`)
  return { ...init, headers }
}

export async function generateRecommendations(
  userId: string,
  products: Product[],
  signal?: AbortSignal,
): Promise<Recommendation[]> {
  if (products.length === 0) return []
  if (products.length > 100) {
    throw new Error(
      'El servicio de recomendaciones permite procesar hasta 100 productos por solicitud.',
    )
  }
  const candidates = products
  const data = await requestJson(
    '/recommendations/generate',
    authorizedInit({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        userId,
        category: candidates[0]?.category ?? 'General',
        productIds: candidates.map((product) => product.id),
        productCategories: Object.fromEntries(
          candidates.map((product) => [product.id, product.category]),
        ),
      }),
      signal,
    }),
  )

  if (!Array.isArray(data) || !data.every(isRecommendation)) {
    throw new Error('La respuesta de recomendaciones tiene un formato inesperado.')
  }
  return data
}

export async function recordRecommendationEvent(input: {
  userId: string
  productId: string
  category: string
  type: 'view' | 'purchase'
}): Promise<void> {
  await requestJson(
    '/recommendations/events',
    authorizedInit({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    }),
  )
}

export interface SearchProduct {
  productId: string
  name: string
  description: string
  category: string
  price: number
  imageUrl?: string
  isActive: boolean
}

export interface SearchProductsResponse {
  items: SearchProduct[]
  total: number
  page: number
  limit: number
  totalPages: number
}

function isSearchProduct(value: unknown): value is SearchProduct {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }

  const product = value as Record<string, unknown>
  return (
    typeof product.productId === 'string' &&
    typeof product.name === 'string' &&
    typeof product.description === 'string' &&
    typeof product.category === 'string' &&
    typeof product.price === 'number' &&
    (product.imageUrl === undefined || typeof product.imageUrl === 'string') &&
    typeof product.isActive === 'boolean'
  )
}

function isSearchProductsResponse(
  value: unknown,
): value is SearchProductsResponse {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false
  }

  const response = value as Record<string, unknown>
  return (
    Array.isArray(response.items) &&
    response.items.every(isSearchProduct) &&
    Number.isInteger(response.total) &&
    Number.isInteger(response.page) &&
    Number.isInteger(response.limit) &&
    Number.isInteger(response.totalPages)
  )
}

export async function searchCatalogProducts(
  query: string,
  signal: AbortSignal,
): Promise<SearchProductsResponse> {
  const params = new URLSearchParams({
    q: query,
    page: '1',
    limit: '100',
  })
  const response = await fetch(`/search?${params.toString()}`, { signal })
  if (!response.ok) {
    throw new Error(`No fue posible buscar productos (${response.status}).`)
  }

  const data: unknown = await response.json()
  if (!isSearchProductsResponse(data)) {
    throw new Error('La respuesta de búsqueda tiene un formato inesperado.')
  }

  return data
}

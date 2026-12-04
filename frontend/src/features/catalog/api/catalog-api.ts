export interface Product {
  id: string
  name: string
  description: string
  price: number
  category: string
  images: string[]
  stock: number
  active: boolean
}

function isProduct(value: unknown): value is Product {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const product = value as Record<string, unknown>
  return (
    typeof product.id === 'string' &&
    typeof product.name === 'string' &&
    typeof product.description === 'string' &&
    typeof product.price === 'number' &&
    typeof product.category === 'string' &&
    Array.isArray(product.images) &&
    product.images.every((image) => typeof image === 'string') &&
    typeof product.stock === 'number' &&
    typeof product.active === 'boolean'
  )
}

export async function getCatalogProducts(
  signal: AbortSignal,
): Promise<Product[]> {
  const response = await fetch('/products', { signal })
  if (!response.ok) {
    throw new Error(`No fue posible cargar el catálogo (${response.status}).`)
  }

  const data: unknown = await response.json()
  if (!Array.isArray(data) || !data.every(isProduct)) {
    throw new Error('La respuesta del catálogo tiene un formato inesperado.')
  }

  return data
}

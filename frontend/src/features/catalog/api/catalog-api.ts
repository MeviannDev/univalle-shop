export interface Product {
  id: string
  name: string
  description: string
  price: number
  category: string
  tags: string[]
  images: string[]
  stock: number
  active: boolean
}

export interface CreateProductInput {
  name: string
  description: string
  price: number
  category: string
  tags: string[]
  images: string[]
  stock: number
}

export interface CatalogTag {
  id: string
  name: string
  slug: string
}

export function normalizeCategory(category: string): string {
  return category.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
}

export function formatCategory(category: string): string {
  return normalizeCategory(category).replace(
    /(^|[\s/-])(\p{L})/gu,
    (_, separator: string, letter: string) =>
      `${separator}${letter.toLocaleUpperCase('es')}`,
  )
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
    (!('tags' in product) ||
      (Array.isArray(product.tags) &&
        product.tags.every((tag) => typeof tag === 'string'))) &&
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

  return data.map((product) => ({
    ...product,
    category: normalizeCategory(product.category),
    tags: product.tags ?? [],
  }))
}

export async function createCatalogProduct(
  product: CreateProductInput,
  accessToken: string,
): Promise<Product> {
  const response = await fetch('/products', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(product),
  })

  if (!response.ok) {
    const responseBody: unknown = await response.json().catch(() => null)
    const message =
      typeof responseBody === 'object' &&
      responseBody !== null &&
      'message' in responseBody
        ? responseBody.message
        : null
    throw new Error(
      typeof message === 'string'
        ? message
        : `No fue posible agregar el producto (${response.status}).`,
    )
  }

  const data: unknown = await response.json()
  if (!isProduct(data)) {
    throw new Error('La respuesta de creación tiene un formato inesperado.')
  }

  return {
    ...data,
    category: normalizeCategory(data.category),
    tags: data.tags ?? [],
  }
}

function isCatalogTag(value: unknown): value is CatalogTag {
  if (typeof value !== 'object' || value === null) return false
  const tag = value as Record<string, unknown>
  return (
    typeof tag.id === 'string' &&
    typeof tag.name === 'string' &&
    typeof tag.slug === 'string'
  )
}

function getApiErrorMessage(body: unknown, fallback: string): string {
  if (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
  ) {
    return body.message
  }
  return fallback
}

export async function getCatalogTags(
  signal?: AbortSignal,
): Promise<CatalogTag[]> {
  const response = await fetch('/tags', { signal })
  if (!response.ok) {
    throw new Error(`No fue posible cargar las etiquetas (${response.status}).`)
  }
  const data: unknown = await response.json()
  if (!Array.isArray(data) || !data.every(isCatalogTag)) {
    throw new Error('La respuesta de etiquetas tiene un formato inesperado.')
  }
  return data
}

export async function createCatalogTag(
  name: string,
  accessToken: string,
): Promise<CatalogTag> {
  const response = await fetch('/tags', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ name }),
  })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(
      getApiErrorMessage(
        body,
        `No fue posible crear la etiqueta (${response.status}).`,
      ),
    )
  }
  if (!isCatalogTag(body)) {
    throw new Error('La respuesta de creación de etiqueta no es válida.')
  }
  return body
}

export async function deleteCatalogTag(
  id: string,
  accessToken: string,
): Promise<void> {
  const response = await fetch(`/tags/${id}`, {
    method: 'DELETE',
    headers: { authorization: `Bearer ${accessToken}` },
  })
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    throw new Error(
      getApiErrorMessage(
        body,
        `No fue posible eliminar la etiqueta (${response.status}).`,
      ),
    )
  }
}

export async function resetCatalogTags(
  accessToken: string,
): Promise<void> {
  const response = await fetch('/tags/reset', {
    method: 'POST',
    headers: { authorization: `Bearer ${accessToken}` },
  })
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null)
    throw new Error(
      getApiErrorMessage(
        body,
        `No fue posible restaurar las etiquetas (${response.status}).`,
      ),
    )
  }
}

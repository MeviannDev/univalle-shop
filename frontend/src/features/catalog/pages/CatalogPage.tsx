import { useEffect, useMemo, useState } from 'react'
import { LandingFooter } from '../../users/components/landing/LandingFooter'
import { getCatalogProducts, type Product } from '../api/catalog-api'
import {
  searchCatalogProducts,
  type SearchProductsResponse,
} from '../../search/api/search-api'

function ProductCard({ product }: { product: Product }) {
  const [imageFailed, setImageFailed] = useState(false)
  const image = product.images[0]

  return (
    <article className="catalog-product-card">
      <div className="catalog-product-image">
        {image && !imageFailed ? (
          <img
            src={image}
            alt={product.name}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <span aria-hidden="true">✳</span>
        )}
        <span className="catalog-product-category">{product.category}</span>
      </div>
      <div className="catalog-product-copy">
        <h3>{product.name}</h3>
        <p>{product.description}</p>
        <div className="catalog-product-meta">
          <strong>
            {new Intl.NumberFormat('es-CO', {
              style: 'currency',
              currency: 'COP',
              maximumFractionDigits: 0,
            }).format(product.price)}
          </strong>
          <span className={product.stock > 0 ? 'in-stock' : 'out-of-stock'}>
            {product.stock > 0 ? 'Disponible' : 'Agotado'}
          </span>
        </div>
      </div>
    </article>
  )
}

export function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [search, setSearch] = useState('')
  const [searchResults, setSearchResults] =
    useState<SearchProductsResponse | null>(null)
  const [searchLoading, setSearchLoading] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('Todas')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [searchRetryKey, setSearchRetryKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadProducts() {
      setLoading(true)
      setError('')

      try {
        const catalogProducts = await getCatalogProducts(controller.signal)
        setProducts(catalogProducts.filter((product) => product.active))
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'Ocurrió un error al cargar el catálogo.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadProducts()
    return () => controller.abort()
  }, [reloadKey])

  useEffect(() => {
    const query = search.trim()
    if (!query) {
      return
    }

    const controller = new AbortController()
    const timeout = window.setTimeout(() => {
      void searchCatalogProducts(query, controller.signal)
        .then((results) => {
          if (!controller.signal.aborted) {
            setSearchResults(results)
          }
        })
        .catch((searchRequestError: unknown) => {
          if (!controller.signal.aborted) {
            setSearchError(
              searchRequestError instanceof Error
                ? searchRequestError.message
                : 'Ocurrió un error al buscar productos.',
            )
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setSearchLoading(false)
          }
        })
    }, 300)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [search, searchRetryKey])

  const categories = useMemo(
    () => ['Todas', ...new Set(products.map((product) => product.category))],
    [products],
  )

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  )

  const visibleProducts = useMemo(() => {
    const searchMatches = search.trim()
      ? searchResults?.items.flatMap((result) => {
          const product = productsById.get(result.productId)
          return product && result.isActive ? [product] : []
        }) ?? []
      : products

    return searchMatches.filter((product) => {
      const matchesCategory =
        selectedCategory === 'Todas' || product.category === selectedCategory
      return matchesCategory
    })
  }, [products, productsById, search, searchResults, selectedCategory])

  return (
    <>
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="/" aria-label="Univalle Shop, página principal">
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
          </a>
          <nav className="main-nav" aria-label="Navegación principal">
            <a href="/">Inicio</a>
            <a href="#categorias">Categorías</a>
          </nav>
          <div className="header-actions">
            <a className="button button-small" href="#productos">
              Ver productos
            </a>
          </div>
        </div>
      </header>

      <main id="contenido">
        <section className="catalog-hero page-width" id="inicio">
          <div className="catalog-hero-copy">
            <p className="eyebrow">
              <span className="eyebrow-line" />
              El catálogo de la comunidad Univalle
            </p>
            <h1>
              Lo que necesitas,
              <span> más cerca.</span>
            </h1>
            <p className="catalog-hero-description">
              Explora productos pensados para acompañarte en tus clases y en
              cada momento de tu vida universitaria.
            </p>
            <a className="button button-primary" href="#productos">
              Explorar catálogo <span aria-hidden="true">↗</span>
            </a>
          </div>
          <div className="catalog-hero-note" aria-hidden="true">
            <span>UNIVALLE</span>
            <strong>Un lugar<br />para encontrar<br />lo que va contigo.</strong>
            <span className="catalog-hero-star">✳</span>
          </div>
        </section>

        <section className="catalog-listing section-space" id="productos">
          <div className="page-width">
            <div className="catalog-listing-heading" id="categorias">
              <div>
                <p className="eyebrow">Descubre algo nuevo</p>
                <h2>Explora el catálogo.</h2>
                <p className="section-description">
                  Encuentra productos para tu día a día en la universidad.
                </p>
              </div>
              <label className="catalog-search">
                <span className="catalog-search-icon" aria-hidden="true">⌕</span>
                <span className="visually-hidden">Buscar productos</span>
                <input
                  type="search"
                  placeholder="Buscar productos..."
                  maxLength={200}
                  value={search}
                  onChange={(event) => {
                    const query = event.target.value
                    setSearch(query)
                    setSearchResults(null)
                    setSearchError('')
                    setSearchLoading(Boolean(query.trim()))
                  }}
                />
              </label>
            </div>

            <div className="catalog-toolbar">
              <div
                className="catalog-filters"
                role="group"
                aria-label="Filtrar por categoría"
              >
                {categories.map((category) => (
                  <button
                    className={
                      selectedCategory === category
                        ? 'catalog-filter is-selected'
                        : 'catalog-filter'
                    }
                    key={category}
                    type="button"
                    aria-pressed={selectedCategory === category}
                    onClick={() => setSelectedCategory(category)}
                  >
                    {category}
                  </button>
                ))}
              </div>
              {!loading && !error && !searchLoading && !searchError && (
                <span className="catalog-result-count">
                  {visibleProducts.length}{' '}
                  {visibleProducts.length === 1 ? 'producto' : 'productos'}
                </span>
              )}
            </div>

            {loading ? (
              <p className="catalog-message" role="status">Cargando productos...</p>
            ) : error ? (
              <div className="catalog-message catalog-error" role="alert">
                <p>{error}</p>
                <button
                  className="button button-outline"
                  type="button"
                  onClick={() => setReloadKey((key) => key + 1)}
                >
                  Intentar de nuevo
                </button>
              </div>
            ) : searchLoading ? (
              <p className="catalog-message" role="status">Buscando productos...</p>
            ) : searchError ? (
              <div className="catalog-message catalog-error" role="alert">
                <p>{searchError}</p>
                <button
                  className="button button-outline"
                  type="button"
                  onClick={() => {
                    setSearchLoading(true)
                    setSearchRetryKey((key) => key + 1)
                  }}
                >
                  Intentar de nuevo
                </button>
              </div>
            ) : visibleProducts.length ? (
              <div className="catalog-product-grid">
                {visibleProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            ) : (
              <p className="catalog-message">
                {search.trim()
                  ? 'No encontramos productos que coincidan con tu búsqueda.'
                  : products.length
                  ? 'No hay productos disponibles en esta categoría.'
                  : 'Aún no hay productos disponibles. Vuelve pronto para descubrir novedades.'}
              </p>
            )}
          </div>
        </section>
      </main>
      <LandingFooter />
    </>
  )
}

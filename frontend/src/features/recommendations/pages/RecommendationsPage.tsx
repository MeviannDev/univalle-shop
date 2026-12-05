import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getCatalogProducts,
  type Product,
} from '../../catalog/api/catalog-api'
import { addCartItem } from '../../orders/api/orders-api'
import { useAuth } from '../../users/context/useAuth'
import {
  generateRecommendations,
  recordRecommendationEvent,
  type Recommendation,
} from '../api/recommendations-api'

const formatPrice = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})

export function RecommendationsPage() {
  const { state } = useAuth()
  const userId = state.status === 'authenticated' ? state.user.id : ''
  const [products, setProducts] = useState<Product[]>([])
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [addingProductId, setAddingProductId] = useState('')
  const [notice, setNotice] = useState('')
  const [retryKey, setRetryKey] = useState(0)

  const productsById = useMemo(
    () => new Map(products.map((product) => [product.id, product])),
    [products],
  )

  useEffect(() => {
    if (!userId) return

    const controller = new AbortController()
    async function loadRecommendations() {
      setLoading(true)
      setError('')
      try {
        const catalog = await getCatalogProducts(controller.signal)
        const candidates = catalog.filter(
          (product) => product.active && product.stock > 0,
        )
        const results = await generateRecommendations(
          userId,
          candidates,
          controller.signal,
        )
        if (!controller.signal.aborted) {
          setProducts(candidates)
          setRecommendations(results)
        }
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : 'No fue posible cargar tus recomendaciones.',
          )
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadRecommendations()
    return () => controller.abort()
  }, [retryKey, userId])

  async function handleAddToCart(product: Product) {
    if (state.status !== 'authenticated') return
    setAddingProductId(product.id)
    setNotice('')
    setError('')
    try {
      await addCartItem(product.id)
      try {
        await recordRecommendationEvent({
          userId: state.user.id,
          productId: product.id,
          category: product.category,
          type: 'view',
        })
        setNotice(`${product.name} se agregó al carrito.`)
      } catch {
        setNotice(
          `${product.name} se agregó al carrito, pero no pudimos guardar tu interacción para personalizar recomendaciones.`,
        )
      }
    } catch (addError) {
      setError(
        addError instanceof Error
          ? addError.message
          : 'No fue posible agregar el producto al carrito.',
      )
    } finally {
      setAddingProductId('')
    }
  }

  return (
    <main className="recommendations-page page-width">
      <header className="recommendations-heading">
        <p className="eyebrow">Elegidos para ti</p>
        <h1>Recomendaciones personalizadas</h1>
        <p className="section-description">
          Productos sugeridos según tus intereses y la actividad de la tienda.
        </p>
      </header>

      {loading ? (
        <p className="recommendations-message" role="status">
          Preparando tus recomendaciones...
        </p>
      ) : error ? (
        <div className="recommendations-message recommendations-error" role="alert">
          <p>{error}</p>
          <button
            className="button button-outline"
            type="button"
            onClick={() => setRetryKey((current) => current + 1)}
          >
            Intentar de nuevo
          </button>
        </div>
      ) : recommendations.length === 0 ? (
        <div className="recommendations-message">
          <p>
            Por ahora no tenemos productos disponibles para recomendarte.
          </p>
          <Link className="button button-outline" to="/catalog.html">
            Explorar el catálogo
          </Link>
        </div>
      ) : (
        <>
          {notice && (
            <p className="recommendations-notice" role="status">
              {notice}
            </p>
          )}
          <div className="recommendations-grid">
            {recommendations.map((recommendation) => {
              const product = productsById.get(recommendation.productId)
              if (!product) return null

              return (
                <article
                  className="recommendation-card"
                  key={recommendation.productId}
                >
                  {product.images[0] ? (
                    <img
                      className="recommendation-image"
                      src={product.images[0]}
                      alt={product.name}
                      loading="lazy"
                    />
                  ) : (
                    <div className="recommendation-image recommendation-image-placeholder">
                      ✳
                    </div>
                  )}
                  <div className="recommendation-content">
                    <div className="recommendation-meta">
                      <span>{product.category}</span>
                      <span className={`recommendation-score score-${recommendation.score}`}>
                        {recommendation.scoreValue}% afinidad
                      </span>
                    </div>
                    <h2>{product.name}</h2>
                    <p className="recommendation-reason">{recommendation.reason}</p>
                    <strong className="recommendation-price">
                      {formatPrice.format(product.price)}
                    </strong>
                    <button
                      className="button"
                      type="button"
                      disabled={addingProductId === product.id}
                      onClick={() => void handleAddToCart(product)}
                    >
                      {addingProductId === product.id
                        ? 'Agregando...'
                        : 'Agregar al carrito'}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        </>
      )}
    </main>
  )
}

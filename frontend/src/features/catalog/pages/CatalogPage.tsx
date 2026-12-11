import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import {
  createCatalogTag,
  createCatalogProduct,
  deleteCatalogTag,
  formatCategory,
  getCatalogProducts,
  getCatalogTags,
  normalizeCategory,
  resetCatalogTags,
  type CatalogTag,
  type CreateProductInput,
  type Product,
} from '../api/catalog-api'
import {
  searchCatalogProducts,
  type SearchProductsResponse,
} from '../../search/api/search-api'
import {
  addCartItem,
  CART_UPDATED_EVENT,
  getCart,
  type Cart,
} from '../../orders/api/orders-api'
import { recordRecommendationEvent } from '../../recommendations/api/recommendations-api'
import { loginAsAdmin } from '../../users/api/auth-api'
import { useAuth } from '../../users/context/useAuth'

const ADMIN_TOKEN_KEY = 'univalle-shop-admin-token'

function ProductCard({
  product,
  adding,
  cartQuantity,
  onAddToCart,
}: {
  product: Product
  adding: boolean
  cartQuantity: number
  onAddToCart: (product: Product) => void
}) {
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
        <span className="catalog-product-category">
          {formatCategory(product.category)}
        </span>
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
        <div className="catalog-product-cart-status" aria-live="polite">
          {cartQuantity > 0 && (
            <>
              <span>En tu carrito:</span>
              <strong>{cartQuantity}</strong>
            </>
          )}
        </div>
        <button
          className="button button-small catalog-product-add"
          type="button"
          aria-label={
            adding
              ? `Agregando ${product.name} al carrito`
              : cartQuantity > 0
                ? `Agregar otra unidad de ${product.name}`
                : `Agregar ${product.name} al carrito`
          }
          disabled={product.stock === 0 || adding}
          onClick={() => onAddToCart(product)}
        >
          {adding
            ? 'Agregando...'
            : cartQuantity > 0
              ? '+ Agregar otra unidad'
              : 'Agregar al carrito'}
        </button>
      </div>
    </article>
  )
}

export function CatalogPage() {
  const { state: authState } = useAuth()
  const isAdmin =
    authState.status === 'authenticated' && authState.user.role === 'ADMIN'
  const [products, setProducts] = useState<Product[]>([])
  const [existingCategories, setExistingCategories] = useState<string[]>([])
  const [tags, setTags] = useState<CatalogTag[]>([])
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([])
  const [tagName, setTagName] = useState('')
  const [tagsLoading, setTagsLoading] = useState(false)
  const [tagAction, setTagAction] = useState('')
  const [tagError, setTagError] = useState('')
  const [tagSuccess, setTagSuccess] = useState('')
  const [categoryInput, setCategoryInput] = useState('')
  const [categorySuggestionsOpen, setCategorySuggestionsOpen] = useState(false)
  const [activeCategorySuggestion, setActiveCategorySuggestion] = useState(-1)
  const [addFormOpen, setAddFormOpen] = useState(false)
  const [adminToken, setAdminToken] = useState(
    () => sessionStorage.getItem(ADMIN_TOKEN_KEY) ?? '',
  )
  const [adminLoginLoading, setAdminLoginLoading] = useState(false)
  const [adminLoginError, setAdminLoginError] = useState('')
  const [submittingProduct, setSubmittingProduct] = useState(false)
  const [createError, setCreateError] = useState('')
  const [createSuccess, setCreateSuccess] = useState('')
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
  const [addingProductId, setAddingProductId] = useState('')
  const [cartNotice, setCartNotice] = useState('')
  const [cartError, setCartError] = useState('')
  const [cartQuantities, setCartQuantities] = useState<Record<string, number>>(
    {},
  )

  const refreshCartQuantities = useCallback(async (signal?: AbortSignal) => {
    try {
      const cart: Cart = await getCart(signal)
      if (signal?.aborted) return
      setCartQuantities(
        Object.fromEntries(
          cart.items.map((item) => [item.productId, item.quantity]),
        ),
      )
      setCartError('')
    } catch (loadError) {
      if (!signal?.aborted) {
        setCartError(
          loadError instanceof Error
            ? `No fue posible consultar el carrito: ${loadError.message}`
            : 'No fue posible consultar el carrito.',
        )
      }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    // oxlint-disable-next-line react/set-state-in-effect
    void refreshCartQuantities(controller.signal)
    const handleCartUpdated = () => {
      void refreshCartQuantities()
    }
    window.addEventListener(CART_UPDATED_EVENT, handleCartUpdated)
    return () => {
      controller.abort()
      window.removeEventListener(CART_UPDATED_EVENT, handleCartUpdated)
    }
  }, [refreshCartQuantities])

  useEffect(() => {
    const controller = new AbortController()

    async function loadProducts() {
      setLoading(true)
      setError('')

      try {
        const catalogProducts = await getCatalogProducts(controller.signal)
        setExistingCategories(catalogProducts.map((product) => product.category))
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
    if (!adminToken) {
      return
    }

    const controller = new AbortController()
    // oxlint-disable-next-line react/set-state-in-effect
    setTagsLoading(true)
    // oxlint-disable-next-line react/set-state-in-effect
    setTagError('')
    void getCatalogTags(controller.signal)
      .then((catalogTags) => {
        if (!controller.signal.aborted) setTags(catalogTags)
      })
      .catch((loadError: unknown) => {
        if (!controller.signal.aborted) {
          setTagError(
            loadError instanceof Error
              ? loadError.message
              : 'No fue posible cargar las etiquetas.',
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setTagsLoading(false)
      })

    return () => controller.abort()
  }, [adminToken])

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
    () => {
      const names = new Map<string, string>()
      for (const product of products) {
        const key = normalizeCategory(product.category)
        if (!names.has(key)) names.set(key, formatCategory(key))
      }
      return [
        { key: 'Todas', label: 'Todas' },
        ...Array.from(names, ([key, label]) => ({ key, label })),
      ]
    },
    [products],
  )
  const createCategoryOptions = useMemo(() => {
    const names = new Map<string, string>()
    for (const category of existingCategories) {
      const key = normalizeCategory(category)
      if (!names.has(key)) names.set(key, formatCategory(key))
    }
    return Array.from(names, ([key, label]) => ({ key, label }))
  }, [existingCategories])
  const categorySuggestions = useMemo(() => {
    const query = normalizeCategory(categoryInput)
    const matchingCategories: {
      key: string
      label: string
      type: 'existing' | 'new'
    }[] = createCategoryOptions
      .filter(
        (category) =>
          !query || normalizeCategory(category.label).includes(query),
      )
      .slice(0, 8)
      .map((category) => ({ ...category, type: 'existing' }))

    if (
      query &&
      !createCategoryOptions.some((category) => category.key === query)
    ) {
      matchingCategories.push({
        key: query,
        label: categoryInput.trim(),
        type: 'new',
      })
    }

    return matchingCategories
  }, [categoryInput, createCategoryOptions])

  function chooseCategorySuggestion(index: number) {
    const suggestion = categorySuggestions[index]
    if (!suggestion) return

    setCategoryInput(suggestion.label)
    setCategorySuggestionsOpen(false)
    setActiveCategorySuggestion(-1)
  }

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
        selectedCategory === 'Todas' ||
        normalizeCategory(product.category) === selectedCategory
      return matchesCategory
    })
  }, [products, productsById, search, searchResults, selectedCategory])

  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setSubmittingProduct(true)
    setCreateError('')
    setCreateSuccess('')

    const formData = new FormData(form)
    const product: CreateProductInput = {
      name: String(formData.get('name')).trim(),
      description: String(formData.get('description')).trim(),
      category: String(formData.get('category')).trim(),
      tags: selectedTagIds,
      price: Number(formData.get('price')),
      stock: Number(formData.get('stock')),
      images: String(formData.get('images'))
        .split(/[\n,]/)
        .map((image) => image.trim())
        .filter(Boolean),
    }

    try {
      const createdProduct = await createCatalogProduct(product, adminToken)
      setProducts((currentProducts) => [
        createdProduct,
        ...currentProducts.filter(({ id }) => id !== createdProduct.id),
      ])
      setExistingCategories((currentCategories) => [
        createdProduct.category,
        ...currentCategories,
      ])
      setCategoryInput('')
      setSelectedTagIds([])
      setCategorySuggestionsOpen(false)
      setActiveCategorySuggestion(-1)
      setSearch('')
      setSearchResults(null)
      setSearchError('')
      setSearchLoading(false)
      setSelectedCategory('Todas')
      setCreateSuccess(`“${createdProduct.name}” se agregó al catálogo.`)
      form.reset()
    } catch (createProductError) {
      setCreateError(
        createProductError instanceof Error
          ? createProductError.message
          : 'Ocurrió un error al agregar el producto.',
      )
    } finally {
      setSubmittingProduct(false)
    }
  }

  async function handleAdminLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    setAdminLoginLoading(true)
    setAdminLoginError('')

    try {
      const result = await loginAsAdmin(
        String(formData.get('adminEmail')).trim(),
        String(formData.get('adminPassword')),
      )
      sessionStorage.setItem(ADMIN_TOKEN_KEY, result.accessToken)
      setAdminToken(result.accessToken)
    } catch (loginError) {
      setAdminLoginError(
        loginError instanceof Error
          ? loginError.message
          : 'Ocurrió un error al iniciar sesión.',
      )
    } finally {
      setAdminLoginLoading(false)
    }
  }

  function handleAdminLogout() {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY)
    setAdminToken('')
    setCreateError('')
    setCreateSuccess('')
    setTagError('')
    setTagSuccess('')
  }

  async function handleCreateTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setTagAction('create')
    setTagError('')
    setTagSuccess('')
    try {
      const createdTag = await createCatalogTag(tagName.trim(), adminToken)
      setTags((currentTags) =>
        [...currentTags.filter((tag) => tag.id !== createdTag.id), createdTag]
          .sort((left, right) => left.name.localeCompare(right.name, 'es')),
      )
      setTagName('')
      setTagSuccess(`La etiqueta “${createdTag.name}” fue creada.`)
    } catch (createTagError) {
      setTagError(
        createTagError instanceof Error
          ? createTagError.message
          : 'No fue posible crear la etiqueta.',
      )
    } finally {
      setTagAction('')
    }
  }

  async function handleDeleteTag(tag: CatalogTag) {
    if (!window.confirm(`¿Eliminar la etiqueta “${tag.name}”?`)) return
    setTagAction(`delete-${tag.id}`)
    setTagError('')
    setTagSuccess('')
    try {
      await deleteCatalogTag(tag.id, adminToken)
      setTags((currentTags) =>
        currentTags.filter((currentTag) => currentTag.id !== tag.id),
      )
      setSelectedTagIds((currentIds) =>
        currentIds.filter((id) => id !== tag.id),
      )
      setProducts((currentProducts) =>
        currentProducts.map((product) => ({
          ...product,
          tags: product.tags.filter((id) => id !== tag.id),
        })),
      )
      setTagSuccess(`La etiqueta “${tag.name}” fue eliminada.`)
    } catch (deleteTagError) {
      setTagError(
        deleteTagError instanceof Error
          ? deleteTagError.message
          : 'No fue posible eliminar la etiqueta.',
      )
    } finally {
      setTagAction('')
    }
  }

  async function handleResetTags() {
    if (
      !window.confirm(
        '¿Restaurar todas las etiquetas al estado base? Los productos se conservarán.',
      )
    ) {
      return
    }
    setTagAction('reset')
    setTagError('')
    setTagSuccess('')
    try {
      await resetCatalogTags(adminToken)
      setTags([])
      setSelectedTagIds([])
      setProducts((currentProducts) =>
        currentProducts.map((product) => ({ ...product, tags: [] })),
      )
      setTagSuccess('Las etiquetas fueron restauradas al estado base.')
    } catch (resetTagError) {
      setTagError(
        resetTagError instanceof Error
          ? resetTagError.message
          : 'No fue posible restaurar las etiquetas.',
      )
    } finally {
      setTagAction('')
    }
  }

  async function handleAddToCart(product: Product) {
    if (authState.status !== 'authenticated') return
    setAddingProductId(product.id)
    setCartNotice('')
    setCartError('')
    try {
      await addCartItem(product.id)
      try {
        await recordRecommendationEvent({
          userId: authState.user.id,
          productId: product.id,
          category: product.category,
          type: 'view',
        })
        setCartNotice(`${product.name} se agregó al carrito.`)
      } catch {
        setCartNotice(
          `${product.name} se agregó al carrito, pero no pudimos guardar tu interacción para personalizar recomendaciones.`,
        )
      }
    } catch (addError) {
      setCartError(
        addError instanceof Error
          ? addError.message
          : 'No fue posible agregar el producto al carrito.',
      )
    } finally {
      setAddingProductId('')
    }
  }

  return (
    <>
            <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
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
            {isAdmin && (
              <button
                className="button button-outline catalog-add-toggle"
                type="button"
                aria-expanded={addFormOpen}
                aria-controls="add-product-form"
                onClick={() => {
                  setAddFormOpen((open) => !open)
                  setAdminLoginError('')
                  setCreateError('')
                  setCreateSuccess('')
                }}
              >
                Administración
              </button>
            )}
          </div>
          <div className="catalog-hero-note" aria-hidden="true">
            <span>UNIVALLE</span>
            <strong>Un lugar<br />para encontrar<br />lo que va contigo.</strong>
            <span className="catalog-hero-star">✳</span>
          </div>
        </section>

        <section className="catalog-listing section-space" id="productos">
          <div className="page-width">
            {isAdmin && addFormOpen && (
              <section className="catalog-add-panel" id="add-product-form">
                <div className="catalog-add-heading">
                  <div>
                    <p className="eyebrow">Área administrativa</p>
                    <h2>{adminToken ? 'Agregar un producto.' : 'Inicia sesión.'}</h2>
                    <p className="section-description">
                      {adminToken
                        ? 'Completa los datos para publicarlo en el catálogo.'
                        : 'Ingresa con una cuenta administradora para gestionar productos.'}
                    </p>
                  </div>
                  <button
                    className="catalog-add-close"
                    type="button"
                    aria-label="Cerrar formulario"
                    onClick={() => setAddFormOpen(false)}
                  >
                    ×
                  </button>
                </div>
                {!adminToken ? (
                  <form
                    className="catalog-product-form catalog-admin-login"
                    onSubmit={handleAdminLogin}
                  >
                    <label>
                      Correo institucional
                      <input
                        name="adminEmail"
                        type="email"
                        autoComplete="username"
                        required
                      />
                    </label>
                    <label>
                      Contraseña
                      <input
                        name="adminPassword"
                        type="password"
                        autoComplete="current-password"
                        required
                      />
                    </label>
                    {adminLoginError && (
                      <p className="catalog-form-feedback is-error" role="alert">
                        {adminLoginError}
                      </p>
                    )}
                    <div className="catalog-form-actions catalog-form-wide">
                      <button
                        className="button button-primary"
                        type="submit"
                        disabled={adminLoginLoading}
                      >
                        {adminLoginLoading ? 'Verificando...' : 'Iniciar sesión'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="catalog-admin-session">
                      <span>Sesión de administrador activa en esta pestaña.</span>
                      <button
                        className="catalog-admin-logout"
                        type="button"
                        onClick={handleAdminLogout}
                      >
                        Cerrar sesión
                      </button>
                    </div>
                    <section
                      className="catalog-tag-manager"
                      aria-labelledby="catalog-tag-manager-title"
                    >
                      <div>
                        <p className="eyebrow">Etiquetas</p>
                        <h3 id="catalog-tag-manager-title">
                          Gestiona las etiquetas del catálogo.
                        </h3>
                      </div>
                      <form
                        className="catalog-tag-create"
                        onSubmit={handleCreateTag}
                      >
                        <label>
                          Nueva etiqueta
                          <input
                            type="text"
                            value={tagName}
                            onChange={(event) => setTagName(event.target.value)}
                            minLength={1}
                            maxLength={80}
                            required
                          />
                        </label>
                        <button
                          className="button button-primary"
                          type="submit"
                          disabled={tagAction === 'create'}
                        >
                          {tagAction === 'create'
                            ? 'Creando...'
                            : 'Crear etiqueta'}
                        </button>
                      </form>
                      {tagError && (
                        <p className="catalog-form-feedback is-error" role="alert">
                          {tagError}
                        </p>
                      )}
                      {tagSuccess && (
                        <p
                          className="catalog-form-feedback is-success"
                          role="status"
                        >
                          {tagSuccess}
                        </p>
                      )}
                      {tagsLoading ? (
                        <p className="catalog-tag-status">Cargando etiquetas...</p>
                      ) : tags.length ? (
                        <ul className="catalog-tag-list">
                          {tags.map((tag) => (
                            <li key={tag.id}>
                              <span>{tag.name}</span>
                              <button
                                className="catalog-tag-delete"
                                type="button"
                                disabled={tagAction === `delete-${tag.id}`}
                                onClick={() => void handleDeleteTag(tag)}
                              >
                                {tagAction === `delete-${tag.id}`
                                  ? 'Eliminando...'
                                  : 'Eliminar'}
                              </button>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="catalog-tag-status">
                          No hay etiquetas creadas.
                        </p>
                      )}
                      <button
                        className="button button-outline"
                        type="button"
                        disabled={tagAction === 'reset'}
                        onClick={() => void handleResetTags()}
                      >
                        {tagAction === 'reset'
                          ? 'Restaurando...'
                          : 'Restaurar etiquetas'}
                      </button>
                    </section>
                    <form
                      className="catalog-product-form"
                      onSubmit={handleCreateProduct}
                    >
                      <label>
                        Nombre
                        <input
                          name="name"
                          type="text"
                          required
                          maxLength={120}
                        />
                      </label>
                      <label>
                        Categoría
                        <div className="catalog-category-combobox">
                          <input
                            name="category"
                            type="text"
                            role="combobox"
                            placeholder="Busca o escribe una categoría"
                            value={categoryInput}
                            onChange={(event) => {
                              setCategoryInput(event.target.value)
                              setCategorySuggestionsOpen(true)
                              setActiveCategorySuggestion(-1)
                            }}
                            onFocus={() => setCategorySuggestionsOpen(true)}
                            onBlur={() => setCategorySuggestionsOpen(false)}
                            onKeyDown={(event) => {
                              if (event.key === 'ArrowDown') {
                                event.preventDefault()
                                setCategorySuggestionsOpen(true)
                                setActiveCategorySuggestion((current) =>
                                  categorySuggestions.length
                                    ? Math.min(
                                        current + 1,
                                        categorySuggestions.length - 1,
                                      )
                                    : -1,
                                )
                              } else if (event.key === 'ArrowUp') {
                                event.preventDefault()
                                setCategorySuggestionsOpen(true)
                                setActiveCategorySuggestion((current) =>
                                  categorySuggestions.length
                                    ? current < 0
                                      ? categorySuggestions.length - 1
                                      : Math.max(current - 1, 0)
                                    : -1,
                                )
                              } else if (
                                event.key === 'Enter' &&
                                categorySuggestionsOpen &&
                                activeCategorySuggestion >= 0
                              ) {
                                event.preventDefault()
                                chooseCategorySuggestion(
                                  activeCategorySuggestion,
                                )
                              } else if (event.key === 'Escape') {
                                setCategorySuggestionsOpen(false)
                                setActiveCategorySuggestion(-1)
                              }
                            }}
                            required
                            maxLength={80}
                            aria-autocomplete="list"
                            aria-expanded={
                              categorySuggestionsOpen &&
                              categorySuggestions.length > 0
                            }
                            aria-controls="catalog-category-suggestions"
                            aria-activedescendant={
                              activeCategorySuggestion >= 0
                                ? `catalog-category-suggestion-${activeCategorySuggestion}`
                                : undefined
                            }
                            aria-describedby="catalog-category-hint"
                          />
                          {categorySuggestionsOpen &&
                            categorySuggestions.length > 0 && (
                              <div
                                className="catalog-category-suggestions"
                                id="catalog-category-suggestions"
                                role="listbox"
                                aria-label="Sugerencias de categoría"
                              >
                                {categorySuggestions.map(
                                  (suggestion, index) => (
                                    <div
                                      className={[
                                        'catalog-category-suggestion',
                                        index === activeCategorySuggestion
                                          ? 'is-active'
                                          : '',
                                        suggestion.type === 'new'
                                          ? 'is-new'
                                          : '',
                                      ]
                                        .filter(Boolean)
                                        .join(' ')}
                                      id={`catalog-category-suggestion-${index}`}
                                      key={`${suggestion.type}-${suggestion.key}`}
                                      role="option"
                                      aria-selected={
                                        index === activeCategorySuggestion
                                      }
                                      onMouseDown={(event) =>
                                        event.preventDefault()
                                      }
                                      onClick={() =>
                                        chooseCategorySuggestion(index)
                                      }
                                    >
                                      <span className="catalog-category-suggestion-name">
                                        {suggestion.type === 'new' && (
                                          <span
                                            className="catalog-category-add-icon"
                                            aria-hidden="true"
                                          >
                                            +
                                          </span>
                                        )}
                                        {suggestion.type === 'new'
                                          ? `Crear “${suggestion.label}”`
                                          : suggestion.label}
                                      </span>
                                      <span className="catalog-category-suggestion-kind">
                                        {suggestion.type === 'new'
                                          ? 'Nueva'
                                          : 'Existente'}
                                      </span>
                                    </div>
                                  ),
                                )}
                              </div>
                            )}
                        </div>
                        <span
                          className="catalog-field-hint"
                          id="catalog-category-hint"
                        >
                          Elige una categoría o escribe para crearla.
                        </span>
                      </label>
                      <fieldset className="catalog-tag-selector catalog-form-wide">
                        <legend>Etiquetas</legend>
                        {tags.length ? (
                          <div className="catalog-tag-options">
                            {tags.map((tag) => (
                              <label key={tag.id}>
                                <input
                                  type="checkbox"
                                  checked={selectedTagIds.includes(tag.id)}
                                  onChange={(event) => {
                                    setSelectedTagIds((currentIds) =>
                                      event.target.checked
                                        ? [...currentIds, tag.id]
                                        : currentIds.filter(
                                            (id) => id !== tag.id,
                                          ),
                                    )
                                  }}
                                />
                                {tag.name}
                              </label>
                            ))}
                          </div>
                        ) : (
                          <span className="catalog-field-hint">
                            Crea etiquetas arriba para asociarlas al producto.
                          </span>
                        )}
                      </fieldset>
                      <label className="catalog-form-wide">
                        Descripción
                        <textarea
                          name="description"
                          required
                          rows={3}
                          maxLength={1000}
                        />
                      </label>
                      <label>
                        Precio (COP)
                        <input
                          name="price"
                          type="number"
                          min="0"
                          step="any"
                          required
                        />
                      </label>
                      <label>
                        Unidades disponibles
                        <input
                          name="stock"
                          type="number"
                          min="0"
                          step="1"
                          required
                        />
                      </label>
                      <label className="catalog-form-wide">
                        Imágenes (URLs separadas por coma o salto de línea)
                        <textarea
                          name="images"
                          rows={2}
                          placeholder="https://ejemplo.com/producto.jpg"
                        />
                      </label>
                      {createError && (
                        <p
                          className="catalog-form-feedback is-error"
                          role="alert"
                        >
                          {createError}
                        </p>
                      )}
                      {createSuccess && (
                        <p
                          className="catalog-form-feedback is-success"
                          role="status"
                        >
                          {createSuccess}
                        </p>
                      )}
                      <div className="catalog-form-actions catalog-form-wide">
                        <button
                          className="button button-primary"
                          type="submit"
                          disabled={submittingProduct}
                        >
                          {submittingProduct
                            ? 'Agregando...'
                            : 'Agregar al catálogo'}
                        </button>
                        <button
                          className="button button-outline"
                          type="button"
                          onClick={() => setAddFormOpen(false)}
                        >
                          Cancelar
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </section>
            )}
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
                      selectedCategory === category.key
                        ? 'catalog-filter is-selected'
                        : 'catalog-filter'
                    }
                    key={category.key}
                    type="button"
                    aria-pressed={selectedCategory === category.key}
                    onClick={() => setSelectedCategory(category.key)}
                  >
                    {category.label}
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
              <>
                {cartNotice && (
                  <p className="catalog-cart-notice" role="status">
                    {cartNotice}
                  </p>
                )}
                {cartError && (
                  <p className="catalog-cart-notice catalog-cart-error" role="alert">
                    {cartError}
                  </p>
                )}
                <div className="catalog-product-grid">
                  {visibleProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      adding={addingProductId === product.id}
                      cartQuantity={cartQuantities[product.id] ?? 0}
                      onAddToCart={(selectedProduct) =>
                        void handleAddToCart(selectedProduct)
                      }
                    />
                  ))}
                </div>
              </>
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
    </>
  )
}

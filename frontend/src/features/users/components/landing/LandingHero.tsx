import { Link } from 'react-router-dom'

function ShoppingIllustration() {
  return (
    <div className="hero-art" aria-label="Vista previa de productos de Univalle Shop">
      <div className="art-orbit art-orbit-one" />
      <div className="art-orbit art-orbit-two" />
      <div className="art-spark art-spark-one">✳</div>
      <div className="art-spark art-spark-two">✦</div>

      <div className="shop-preview">
        <div className="preview-topline">
          <span className="preview-dot" />
          <span>UNIVALLE SHOP</span>
          <span className="preview-menu" aria-hidden="true">•••</span>
        </div>
        <div className="preview-greeting">
          <span>Tu espacio universitario</span>
          <strong>Todo para tu día.</strong>
        </div>
        <div className="preview-products">
          <div className="product-card product-card-red">
            <span className="product-illustration product-book" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none">
                <path d="M14 15.5c8-2 15-1 19 2v33c-4-3-11-4-19-2v-33Z" />
                <path d="M50 15.5c-8-2-13-1-17 2v33c4-3 9-4 17-2v-33Z" />
                <path d="M32.5 18v32" />
              </svg>
            </span>
            <span className="product-label">Papelería</span>
          </div>
          <div className="product-card product-card-gold">
            <span className="product-illustration product-mug" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none">
                <path d="M17 23h29v21a8 8 0 0 1-8 8h-13a8 8 0 0 1-8-8V23Z" />
                <path d="M46 28h3a7 7 0 0 1 0 14h-3M22 17h19M27 12h10" />
              </svg>
            </span>
            <span className="product-label">Para tu día</span>
          </div>
          <div className="product-card product-card-green">
            <span className="product-illustration product-bag" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none">
                <path d="M16 24h32l-3 28H19l-3-28Z" />
                <path d="M23 25v-5a9 9 0 0 1 18 0v5" />
              </svg>
            </span>
            <span className="product-label">Accesorios</span>
          </div>
        </div>
        <div className="preview-bottom">
          <span>Hecho para la comunidad</span>
          <span className="preview-arrow" aria-hidden="true">↗</span>
        </div>
      </div>

      <div className="floating-note">
        <span className="note-check" aria-hidden="true">✓</span>
        <span>
          <strong>Un solo lugar</strong>
          <small>para la vida en campus</small>
        </span>
      </div>
    </div>
  )
}

export function LandingHero() {
  return (
    <section className="hero-section page-width" id="inicio">
      <div className="hero-copy">
        <p className="eyebrow">
          <span className="eyebrow-line" />
          El punto de encuentro de la comunidad Univalle
        </p>
        <h1>
          Tu vida universitaria,
          <span> más fácil y cerca.</span>
        </h1>
        <p className="hero-description">
          Descubre una nueva forma de encontrar lo que necesitas para tus días
          en el campus. Una tienda creada pensando en ti.
        </p>
        <div className="hero-actions">
          <Link className="button button-primary" to="/login">
            Iniciar sesión
            <span aria-hidden="true">↗</span>
          </Link>
          <Link className="button button-outline" to="/registro">
            Registrarme
          </Link>
        </div>
        <p className="hero-footnote">
          <span className="footnote-lock" aria-hidden="true">✳</span>
          Exclusiva para la comunidad universitaria
        </p>
      </div>
      <ShoppingIllustration />
    </section>
  )
}

export function LandingFooter() {
  return (
    <footer className="site-footer">
      <div className="page-width">
        <div className="footer-main">
          <a className="brand footer-brand" href="#inicio" aria-label="Univalle Shop, inicio">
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
          <p>Un espacio de encuentro para la comunidad universitaria.</p>
          <a
            className="footer-project-link"
            href="https://github.com/MeviannDev/univalle-shop"
            target="_blank"
            rel="noreferrer"
          >
            Conoce el proyecto <span aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="footer-bottom">
          <span>© Univalle Shop</span>
          <div className="footer-legal">
            <span>Contacto: próximamente</span>
            <span>Términos: próximamente</span>
          </div>
          <a href="#inicio" className="back-to-top">
            Volver arriba <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  )
}

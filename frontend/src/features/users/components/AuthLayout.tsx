import type { PropsWithChildren } from 'react'
import { Link } from 'react-router-dom'

export function AuthLayout({ children }: PropsWithChildren) {
  return (
    <div className="auth-page">
      <a className="skip-link" href="#contenido">
        Saltar al contenido
      </a>
      <Link className="auth-brand" to="/" aria-label="Univalle Shop, inicio">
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
      </Link>
      <main className="auth-card" id="contenido">
        {children}
      </main>
      <p className="auth-note">
        <span aria-hidden="true">✳</span>
        Un espacio exclusivo para la comunidad universitaria.
      </p>
    </div>
  )
}

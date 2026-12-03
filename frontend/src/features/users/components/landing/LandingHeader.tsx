import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

function BrandMark() {
  return (
    <a className="brand" href="#inicio" aria-label="Univalle Shop, inicio">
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
  )
}

export function LandingHeader() {
  const [activeSection, setActiveSection] = useState('inicio')

  useEffect(() => {
    const sections = ['inicio', 'como-funciona']
      .map((id) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null)

    const observer = new IntersectionObserver(
      (entries) => {
        const currentSection = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]

        if (currentSection) {
          setActiveSection(currentSection.target.id)
        }
      },
      { rootMargin: '-15% 0px -65% 0px' },
    )

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  return (
    <header className="site-header">
      <div className="header-inner">
        <BrandMark />
        <nav className="main-nav" aria-label="Navegación principal">
          <a
            className={activeSection === 'inicio' ? 'is-active' : undefined}
            href="#inicio"
            aria-current={activeSection === 'inicio' ? 'location' : undefined}
          >
            Inicio
          </a>
          <a
            className={
              activeSection === 'como-funciona' ? 'is-active' : undefined
            }
            href="#como-funciona"
            aria-current={
              activeSection === 'como-funciona' ? 'location' : undefined
            }
          >
            Cómo funciona
          </a>
        </nav>
        <div className="header-actions">
          <Link className="button button-quiet" to="/login">
            Iniciar sesión
          </Link>
          <Link className="button button-small" to="/registro">
            Registrarme
          </Link>
        </div>
      </div>
    </header>
  )
}

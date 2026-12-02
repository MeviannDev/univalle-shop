import type { ReactNode } from 'react'

type IconName =
  | 'student'
  | 'teacher'
  | 'staff'
  | 'register'
  | 'discover'
  | 'purchase'
  | 'books'
  | 'food'
  | 'technology'
  | 'clothing'
  | 'campus'

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    student: (
      <>
        <circle cx="12" cy="8" r="3.25" />
        <path d="M5.5 20v-1.3a6.5 6.5 0 0 1 13 0V20" />
        <path d="m18 10 2 2 3.5-4" />
      </>
    ),
    teacher: (
      <>
        <path d="M4 5.5h11a3 3 0 0 1 3 3V20H7a3 3 0 0 1-3-3V5.5Z" />
        <path d="M18 9h2a2 2 0 0 1 2 2v9h-5" />
        <path d="M8 10h6M8 13.5h6" />
      </>
    ),
    staff: (
      <>
        <path d="M4 20h16M6 20V8l6-4 6 4v12" />
        <path d="M9 10h1M14 10h1M9 13h1M14 13h1M10 20v-4h4v4" />
      </>
    ),
    register: (
      <>
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M8 3v4M16 3v4M4 9h16M8 13h3M8 16h6" />
      </>
    ),
    discover: (
      <>
        <circle cx="10.8" cy="10.8" r="6.8" />
        <path d="m16 16 4.5 4.5M13.5 8.5l-1 4-4 1 1-4 4-1Z" />
      </>
    ),
    purchase: (
      <>
        <path d="M4 5h2l2.2 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 1.9-1.4L22 9H7" />
        <circle cx="11" cy="20" r="1" />
        <circle cx="18" cy="20" r="1" />
      </>
    ),
    books: (
      <>
        <path d="M5 5.5h5a3 3 0 0 1 3 3V20a3 3 0 0 0-3-3H5v-11.5Z" />
        <path d="M19 5.5h-3a3 3 0 0 0-3 3V20a3 3 0 0 1 3-3h3V5.5Z" />
        <path d="M7.5 9h3M16 9h.5" />
      </>
    ),
    food: (
      <>
        <path d="M5 3v7M8 3v7M11 3v7M8 10v11M18 3c-2 2-3 5-3 9h5V3M18 12v9" />
      </>
    ),
    technology: (
      <>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M8 21h8M12 17v4M8 9h8M8 12h5" />
      </>
    ),
    clothing: (
      <>
        <path d="m8 5 4-2 4 2 5 3-2.5 4-2.5-1.5V21H8V10.5L5.5 12 3 8l5-3Z" />
        <path d="M9 4.5c.5 2 1.5 3 3 3s2.5-1 3-3" />
      </>
    ),
    campus: (
      <>
        <path d="M3 20h18M5 20V9l7-5 7 5v11" />
        <path d="M9 12h.01M15 12h.01M9 16h.01M15 16h.01M11 20v-3h2v3" />
      </>
    ),
  }

  return (
    <svg
      className="line-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string
  title: string
  description: string
}) {
  return (
    <div className="section-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      <p className="section-description">{description}</p>
    </div>
  )
}

export function WhatIsSection() {
  return (
    <section className="what-section section-space page-width" id="que-es">
      <div className="what-mark" aria-hidden="true">
        <span className="what-mark-ring">U</span>
        <span className="what-mark-dot" />
      </div>
      <div className="what-copy">
        <p className="eyebrow">¿Qué es Univalle Shop?</p>
        <h2>Una tienda hecha para sentirnos más cerca.</h2>
        <p>
          Un espacio de compra exclusivo para la comunidad Univalle, donde
          encontrarás productos y servicios pensados para acompañarte dentro y
          fuera del campus.
        </p>
      </div>
      <div className="what-aside">
        <span className="aside-number">01</span>
        <p>La comunidad primero.</p>
      </div>
    </section>
  )
}

const audiences: { icon: IconName; title: string; description: string }[] = [
  {
    icon: 'student',
    title: 'Estudiantes',
    description: 'Lo que necesitas para tus clases, proyectos y días de campus.',
  },
  {
    icon: 'teacher',
    title: 'Docentes',
    description: 'Una forma sencilla de encontrar recursos para tu día a día.',
  },
  {
    icon: 'staff',
    title: 'Administrativos',
    description: 'Un espacio pensado también para quienes hacen posible la U.',
  },
]

export function AudienceSection() {
  return (
    <section className="audience-section section-space" id="comunidad">
      <div className="page-width">
        <SectionHeading
          eyebrow="¿Quién puede entrar?"
          title="Un espacio para nuestra gente."
          description="Univalle Shop está pensada para quienes hacen parte de la comunidad universitaria."
        />
        <div className="audience-grid">
          {audiences.map((audience, index) => (
            <article className="audience-card" key={audience.title}>
              <div className="card-topline">
                <span className="icon-tile">
                  <Icon name={audience.icon} />
                </span>
                <span className="card-index">0{index + 1}</span>
              </div>
              <h3>{audience.title}</h3>
              <p>{audience.description}</p>
              <span className="card-rule" />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

const steps: { icon: IconName; number: string; title: string; description: string }[] = [
  {
    icon: 'register',
    number: '01',
    title: 'Regístrate',
    description: 'Usa tu correo institucional para ser parte de la comunidad.',
  },
  {
    icon: 'discover',
    number: '02',
    title: 'Explora',
    description: 'Encuentra productos y servicios para tu vida universitaria.',
  },
  {
    icon: 'purchase',
    number: '03',
    title: 'Compra',
    description: 'Elige lo que necesitas y disfruta una experiencia simple.',
  },
]

export function HowItWorksSection() {
  return (
    <section className="steps-section section-space page-width" id="como-funciona">
      <SectionHeading
        eyebrow="Así de fácil"
        title="Del campus a tu carrito en tres pasos."
        description="Una experiencia simple para que encuentres más y te preocupes menos."
      />
      <div className="steps-grid">
        {steps.map((step) => (
          <article className="step-card" key={step.number}>
            <div className="step-topline">
              <span className="step-icon">
                <Icon name={step.icon} />
              </span>
              <span className="step-number">{step.number}</span>
            </div>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
          </article>
        ))}
      </div>
      <div className="steps-note">
        <span className="note-star" aria-hidden="true">✳</span>
        <span>
          Recuerda: el registro se realiza con tu correo institucional
          <strong> @correounivalle.edu.co</strong>.
        </span>
      </div>
    </section>
  )
}

const categories: { icon: IconName; name: string; detail: string }[] = [
  { icon: 'books', name: 'Papelería', detail: 'Para aprender y crear' },
  { icon: 'food', name: 'Comida y bebidas', detail: 'Una pausa en tu día' },
  { icon: 'technology', name: 'Tecnología', detail: 'Ideas que se conectan' },
  { icon: 'clothing', name: 'Ropa y accesorios', detail: 'Lleva tu orgullo U' },
  { icon: 'campus', name: 'Vida en campus', detail: 'Mucho más por descubrir' },
]

export function CatalogSection() {
  return (
    <section className="catalog-section section-space" id="categorias">
      <div className="page-width">
        <div className="catalog-heading">
          <SectionHeading
            eyebrow="¿Qué encuentras?"
            title="Todo lo que hace parte de tu día."
            description="Explora categorías pensadas para acompañar cada momento en la U."
          />
          <span className="catalog-stamp" aria-hidden="true">
            <span>Hecho</span>
            <strong>para<br />la U</strong>
          </span>
        </div>
        <div className="category-grid">
          {categories.map((category, index) => (
            <article className="category-card" key={category.name}>
              <span className={`category-icon category-icon-${index + 1}`}>
                <Icon name={category.icon} />
              </span>
              <div>
                <h3>{category.name}</h3>
                <p>{category.detail}</p>
              </div>
              <span className="category-arrow" aria-hidden="true">↗</span>
            </article>
          ))}
        </div>
        <div className="catalog-link-wrap">
          <a className="button button-primary" href="/catalog.html">
            Explorar catálogo completo
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </section>
  )
}

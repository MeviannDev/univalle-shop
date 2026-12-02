import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { CatalogPage } from './features/catalog/pages/CatalogPage'

import './assets/styles/landing.css'
import './features/catalog/pages/catalog.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('No se encontró el elemento raíz de la aplicación.')
}

createRoot(rootElement).render(
  <StrictMode>
    <CatalogPage />
  </StrictMode>,
)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { LandingPage } from './features/users/pages/LandingPage'

import './assets/styles/landing.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('No se encontró el elemento raíz de la aplicación.')
}

createRoot(rootElement).render(
  <StrictMode>
    <LandingPage />
  </StrictMode>,
)

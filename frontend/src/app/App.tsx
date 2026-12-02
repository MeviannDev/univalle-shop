import { LandingPage } from '../features/users/pages/LandingPage'
import { LoginPage } from '../features/users/pages/LoginPage'
import { RegisterPage } from '../features/users/pages/RegisterPage'

export function App() {
  switch (window.location.pathname.replace(/\/+$/, '') || '/') {
    case '/login':
      return <LoginPage />
    case '/registro':
      return <RegisterPage />
    default:
      return <LandingPage />
  }
}

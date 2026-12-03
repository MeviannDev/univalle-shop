import { LandingPage } from '../features/users/pages/LandingPage'
import { LoginPage } from '../features/users/pages/LoginPage'
import { RegisterPage } from '../features/users/pages/RegisterPage'
import { ShopLayout } from '../features/shop/components/ShopLayout'
import { ShopPage } from '../features/shop/pages/ShopPage'
import { CatalogPage } from '../features/catalog/pages/CatalogPage'
import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireAnonymous, RequireAuthentication } from './RouteGuards'

export function App() {
  return (
    <Routes>
      <Route element={<RequireAnonymous />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegisterPage />} />
      </Route>
      <Route element={<RequireAuthentication />}>
        <Route element={<ShopLayout />}>
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/catalog.html" element={<CatalogPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

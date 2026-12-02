import { useAuth } from '../../users/context/useAuth'

export function ShopPage() {
  const { state } = useAuth()

  if (state.status !== 'authenticated') return null

  return (
    <main className="shop-home page-width">
      <p className="eyebrow">Tu espacio universitario</p>
      <h1>Bienvenido a Univalle Shop, {state.user.firstName}.</h1>
      <p className="section-description">
        Has iniciado sesión con tu cuenta institucional.
      </p>
    </main>
  )
}

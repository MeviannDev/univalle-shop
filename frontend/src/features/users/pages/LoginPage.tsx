import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthApiError, loginUser } from '../api/auth-api'
import { AuthLayout } from '../components/AuthLayout'
import { useAuth } from '../context/useAuth'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const result = await loginUser(email.trim(), password)
      login(result)
      navigate('/catalog.html', { replace: true })
    } catch (submitError) {
      setError(getLoginErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <Link className="auth-back-link" to="/">
        <span aria-hidden="true">←</span> Volver al inicio
      </Link>
      <p className="auth-eyebrow">Tu espacio universitario</p>
      <h1>Qué bueno tenerte de vuelta</h1>
      <p className="auth-description">
        Inicia sesión con tu correo institucional para continuar.
      </p>

      <form className="auth-form" onSubmit={handleSubmit}>
        <label className="auth-field">
          Correo institucional
          <input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="nombre@correounivalle.edu.co"
            maxLength={254}
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="auth-field">
          Contraseña
          <input
            type="password"
            name="password"
            autoComplete="current-password"
            maxLength={128}
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>

        {error && (
          <p className="auth-feedback auth-feedback-error" role="alert">
            {error}
          </p>
        )}

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Iniciando sesión…' : 'Iniciar sesión'}
        </button>
      </form>

      <div className="auth-footer">
        ¿Aún no tienes cuenta? <Link to="/registro">Regístrate</Link>
      </div>
    </AuthLayout>
  )
}

function getLoginErrorMessage(error: unknown): string {
  if (error instanceof AuthApiError) {
    switch (error.code) {
      case 'INVALID_CREDENTIALS':
        return 'El correo o la contraseña no son correctos.'
      case 'EMAIL_NOT_VERIFIED':
        return 'Verifica tu correo institucional desde el enlace que te enviamos antes de iniciar sesión.'
      case 'USER_SUSPENDED':
        return 'Esta cuenta está suspendida. Contacta al equipo de soporte.'
      case 'VALIDATION_ERROR':
        return 'Revisa el formato del correo y vuelve a intentarlo.'
      default:
        return error.message
    }
  }
  if (error instanceof TypeError) {
    return 'No se pudo conectar con el servicio. Inténtalo de nuevo más tarde.'
  }
  return error instanceof Error ? error.message : 'No se pudo iniciar sesión.'
}

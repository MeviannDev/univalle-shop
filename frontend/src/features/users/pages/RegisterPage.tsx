import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { AuthApiError, registerUser } from '../api/auth-api'
import { AuthLayout } from '../components/AuthLayout'

const PASSWORD_RULE =
  'Usa al menos 8 caracteres, una mayúscula, un número y un símbolo.'

export function RegisterPage() {
  const [email, setEmail] = useState('')
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [primaryPhone, setPrimaryPhone] = useState('')
  const [vinculationType, setVinculationType] =
    useState<'ESTUDIANTE' | 'DOCENTE'>('ESTUDIANTE')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [marketingConsent, setMarketingConsent] = useState(false)
  const [error, setError] = useState('')
  const [registered, setRegistered] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setRegistered(false)

    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }
    if (
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9\s]/.test(password)
    ) {
      setError(PASSWORD_RULE)
      return
    }

    setIsSubmitting(true)
    try {
      await registerUser({
        email: email.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        ...(primaryPhone.trim() ? { primaryPhone: primaryPhone.trim() } : {}),
        marketingConsent,
        password,
        vinculationType,
      })
      setRegistered(true)
    } catch (submitError) {
      setError(getRegisterErrorMessage(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <Link className="auth-back-link" to="/">
        <span aria-hidden="true">←</span> Volver al inicio
      </Link>
      <p className="auth-eyebrow">Únete a la comunidad</p>
      <h1>Crea tu cuenta</h1>
      <p className="auth-description">
        Regístrate con tu correo institucional. Te enviaremos un enlace para
        verificar tu cuenta.
      </p>

      <form className="auth-form auth-form-register" onSubmit={handleSubmit}>
        <div className="auth-field-row">
          <label className="auth-field">
            Nombres
            <input
              type="text"
              name="firstName"
              autoComplete="given-name"
              maxLength={100}
              required
              value={firstName}
              onChange={(event) => setFirstName(event.target.value)}
            />
          </label>
          <label className="auth-field">
            Apellidos
            <input
              type="text"
              name="lastName"
              autoComplete="family-name"
              maxLength={100}
              required
              value={lastName}
              onChange={(event) => setLastName(event.target.value)}
            />
          </label>
        </div>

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
          <small>Debe pertenecer al dominio @correounivalle.edu.co.</small>
        </label>

        <div className="auth-field-row">
          <label className="auth-field">
            Tipo de vinculación
            <select
              name="vinculationType"
              required
              value={vinculationType}
              onChange={(event) => {
                const value = event.target.value
                if (isVinculationType(value)) setVinculationType(value)
              }}
            >
              <option value="ESTUDIANTE">Estudiante</option>
              <option value="DOCENTE">Docente</option>
            </select>
          </label>
          <label className="auth-field">
            Teléfono <small>(opcional)</small>
            <input
              type="tel"
              name="primaryPhone"
              autoComplete="tel"
              minLength={7}
              maxLength={20}
              placeholder="+57 300 123 4567"
              value={primaryPhone}
              onChange={(event) => setPrimaryPhone(event.target.value)}
            />
          </label>
        </div>

        <label className="auth-field">
          Contraseña
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={8}
            maxLength={128}
            aria-describedby="password-rule"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <small id="password-rule">{PASSWORD_RULE}</small>
        </label>

        <label className="auth-field">
          Confirmar contraseña
          <input
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            maxLength={128}
            required
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
        </label>

        <label className="auth-consent">
          <input
            type="checkbox"
            name="marketingConsent"
            checked={marketingConsent}
            onChange={(event) => setMarketingConsent(event.target.checked)}
          />
          <span>Quiero recibir novedades y comunicaciones de Univalle Shop.</span>
        </label>

        {error && (
          <p className="auth-feedback auth-feedback-error" role="alert">
            {error}
          </p>
        )}
        {registered && (
          <div className="auth-feedback auth-feedback-success" role="status">
            <p>
              Enviamos un correo a <strong>{email.trim()}</strong>. Abre el
              enlace para verificar tu cuenta antes de iniciar sesión.
            </p>
            <p>
              El enlace vence en 24 horas y solo se puede usar una vez. Si no
              aparece, revisa la carpeta de correo no deseado.
            </p>
            {import.meta.env.DEV && (
              <p>
                En desarrollo local, consulta el mensaje en{' '}
                <a href="http://localhost:8025" target="_blank" rel="noreferrer">
                  Mailpit
                </a>
                .
              </p>
            )}
            <Link to="/login">Ir a iniciar sesión</Link>
          </div>
        )}

        <button className="auth-submit" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>

      <div className="auth-footer">
        ¿Ya tienes una cuenta? <Link to="/login">Inicia sesión</Link>
      </div>
    </AuthLayout>
  )
}

function getRegisterErrorMessage(error: unknown): string {
  if (error instanceof AuthApiError) {
    if (error.status === 502) {
      return 'El servicio de usuarios no está disponible en este momento. Inténtalo de nuevo más tarde.'
    }
    if (error.status !== undefined && error.status >= 500) {
      return 'No se pudo confirmar el envío del correo. La cuenta podría haber quedado creada; antes de volver a registrarte, revisa tu correo institucional y la bandeja de spam. En desarrollo local, comprueba también Mailpit.'
    }
    switch (error.code) {
      case 'EMAIL_ALREADY_REGISTERED':
        return 'Ya existe una cuenta con ese correo. Si acabas de registrarte, revisa tu correo institucional y verifica el enlace; si ya verificaste la cuenta, inicia sesión.'
      case 'VALIDATION_ERROR':
        return `Revisa los datos: el correo debe ser institucional y la contraseña debe cumplir estas reglas: ${PASSWORD_RULE}`
      default:
        return error.message
    }
  }
  if (error instanceof TypeError) {
    return 'No se pudo conectar con el servicio. Inténtalo de nuevo más tarde.'
  }
  return error instanceof Error ? error.message : 'No se pudo crear la cuenta.'
}

function isVinculationType(value: string): value is 'ESTUDIANTE' | 'DOCENTE' {
  return value === 'ESTUDIANTE' || value === 'DOCENTE'
}

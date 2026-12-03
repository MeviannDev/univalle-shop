import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import type { AddressInput, CustomerVinculationType, UserAddress, UserProfile } from '../api/users-api'
import {
  addMyAddress,
  changeMyPassword,
  getMyProfile,
  removeMyAddress,
  setMyDefaultAddress,
  updateMyAddress,
  updateMyProfile,
} from '../api/users-api'

interface ProfileForm {
  firstName: string
  lastName: string
  primaryPhone: string
  marketingConsent: boolean
  vinculationType: CustomerVinculationType
}

export function AccountPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [profileForm, setProfileForm] = useState<ProfileForm | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [feedbackIsError, setFeedbackIsError] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [passwordSaving, setPasswordSaving] = useState(false)
  const [addressAction, setAddressAction] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isAddingAddress, setIsAddingAddress] = useState(false)
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null)

  const loadProfile = useCallback(async () => {
    try {
      const currentProfile = await getMyProfile()
      setProfile(currentProfile)
      setProfileForm(toProfileForm(currentProfile))
    } catch (error) {
      setLoadError(getErrorMessage(error))
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void loadProfile().catch(() => undefined)
  }, [loadProfile])

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profileForm || !profile) return
    setFeedback('')
    setFeedbackIsError(false)
    setProfileSaving(true)
    try {
      const updatedProfile = await updateMyProfile({
        firstName: profileForm.firstName.trim(),
        lastName: profileForm.lastName.trim(),
        primaryPhone: profileForm.primaryPhone.trim() || null,
        marketingConsent: profileForm.marketingConsent,
        ...(profile.role === 'CUSTOMER'
          ? { vinculationType: profileForm.vinculationType }
          : {}),
      })
      setProfile(updatedProfile)
      setProfileForm(toProfileForm(updatedProfile))
      setFeedback('Tus datos de perfil se guardaron correctamente.')
    } catch (error) {
      setFeedback(getErrorMessage(error))
      setFeedbackIsError(true)
    } finally {
      setProfileSaving(false)
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFeedback('')
    setFeedbackIsError(false)
    if (newPassword !== confirmPassword) {
      setFeedback('La nueva contraseña y su confirmación no coinciden.')
      setFeedbackIsError(true)
      return
    }
    if (
      newPassword.length < 8 ||
      !/[A-Z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword) ||
      !/[^A-Za-z0-9\s]/.test(newPassword)
    ) {
      setFeedback(
        'Usa al menos 8 caracteres, una mayúscula, un número y un símbolo.',
      )
      setFeedbackIsError(true)
      return
    }

    setPasswordSaving(true)
    try {
      await changeMyPassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setFeedback('Tu contraseña se cambió correctamente.')
    } catch (error) {
      setFeedback(getErrorMessage(error))
      setFeedbackIsError(true)
    } finally {
      setPasswordSaving(false)
    }
  }

  async function runAddressAction(
    actionKey: string,
    action: () => Promise<unknown>,
    successMessage: string,
  ) {
    setAddressAction(actionKey)
    setFeedback('')
    setFeedbackIsError(false)
    try {
      await action()
      await loadProfile()
      setFeedback(successMessage)
      setIsAddingAddress(false)
      setEditingAddressId(null)
    } catch (error) {
      setFeedback(getErrorMessage(error))
      setFeedbackIsError(true)
    } finally {
      setAddressAction('')
    }
  }

  if (isLoading) {
    return (
      <main className="account-page page-width" aria-live="polite">
        <p className="eyebrow">Mi cuenta</p>
        <h1>Estamos cargando tu perfil…</h1>
      </main>
    )
  }

  if (loadError || !profile || !profileForm) {
    return (
      <main className="account-page page-width">
        <p className="eyebrow">Mi cuenta</p>
        <h1>No pudimos cargar tu perfil</h1>
        <p className="account-feedback account-feedback-error" role="alert">
          {loadError || 'El servicio no devolvió un perfil válido.'}
        </p>
        <button
          className="button account-button"
          type="button"
          onClick={() => {
            setLoadError('')
            setIsLoading(true)
            void loadProfile().catch(() => undefined)
          }}
        >
          Reintentar
        </button>
      </main>
    )
  }

  return (
    <main className="account-page page-width">
      <header className="account-heading">
        <div>
          <p className="eyebrow">Mi cuenta</p>
          <h1>Tu perfil universitario</h1>
          <p className="section-description">
            Administra tus datos, direcciones y seguridad desde un solo lugar.
          </p>
        </div>
      </header>

      {feedback && (
        <p
          className={`account-feedback ${feedbackIsError ? 'account-feedback-error' : 'account-feedback-success'}`}
          role={feedbackIsError ? 'alert' : 'status'}
        >
          {feedback}
        </p>
      )}

      {profile.role === 'ADMIN' && (
        <section
          className="account-panel account-admin-shortcut"
          aria-labelledby="admin-shortcut-title"
        >
          <div>
            <p className="account-kicker">Administración</p>
            <h2 id="admin-shortcut-title">Administración de usuarios</h2>
            <p className="account-section-note">
              Gestiona los roles y estados de las cuentas.
            </p>
          </div>
          <Link className="button account-button" to="/admin/users">
            Ir a usuarios
          </Link>
        </section>
      )}

      <section className="account-panel" aria-labelledby="profile-title">
        <div className="account-panel-heading">
          <div>
            <p className="account-kicker">Información personal</p>
            <h2 id="profile-title">Datos de perfil</h2>
          </div>
          <span className="account-email">{profile.email}</span>
        </div>
        <form className="account-form" onSubmit={handleProfileSubmit}>
          <div className="account-field-grid">
            <label className="auth-field">
              Nombres
              <input
                type="text"
                maxLength={100}
                required
                value={profileForm.firstName}
                onChange={(event) =>
                  setProfileForm({ ...profileForm, firstName: event.target.value })
                }
              />
            </label>
            <label className="auth-field">
              Apellidos
              <input
                type="text"
                maxLength={100}
                required
                value={profileForm.lastName}
                onChange={(event) =>
                  setProfileForm({ ...profileForm, lastName: event.target.value })
                }
              />
            </label>
            <label className="auth-field">
              Teléfono principal
              <input
                type="tel"
                minLength={7}
                maxLength={20}
                placeholder="+57 300 123 4567"
                value={profileForm.primaryPhone}
                onChange={(event) =>
                  setProfileForm({
                    ...profileForm,
                    primaryPhone: event.target.value,
                  })
                }
              />
              <small>Déjalo vacío para quitarlo de tu perfil.</small>
            </label>
            {profile.role === 'CUSTOMER' && (
              <label className="auth-field">
                Tipo de vinculación
                <select
                  value={profileForm.vinculationType}
                  onChange={(event) => {
                    if (isCustomerVinculationType(event.target.value)) {
                      setProfileForm({
                        ...profileForm,
                        vinculationType: event.target.value,
                      })
                    }
                  }}
                >
                  <option value="ESTUDIANTE">Estudiante</option>
                  <option value="DOCENTE">Docente</option>
                </select>
              </label>
            )}
          </div>
          <label className="account-checkbox">
            <input
              type="checkbox"
              checked={profileForm.marketingConsent}
              onChange={(event) =>
                setProfileForm({
                  ...profileForm,
                  marketingConsent: event.target.checked,
                })
              }
            />
            <span>Quiero recibir novedades y comunicaciones de Univalle Shop.</span>
          </label>
          <button
            className="button account-button"
            type="submit"
            disabled={profileSaving}
          >
            {profileSaving ? 'Guardando…' : 'Guardar perfil'}
          </button>
        </form>
      </section>

      <section className="account-panel" aria-labelledby="addresses-title">
        <div className="account-panel-heading">
          <div>
            <p className="account-kicker">Entregas</p>
            <h2 id="addresses-title">Mis direcciones</h2>
            <p className="account-section-note">
              {profile.addresses.length} de 5 direcciones guardadas.
            </p>
          </div>
          {!isAddingAddress && profile.addresses.length < 5 && (
            <button
              className="button account-button account-button-outline"
              type="button"
              onClick={() => setIsAddingAddress(true)}
            >
              Agregar dirección
            </button>
          )}
        </div>

        {isAddingAddress && (
          <AddressEditor
            title="Nueva dirección"
            isSaving={addressAction === 'new'}
            onCancel={() => setIsAddingAddress(false)}
            onSubmit={(address) =>
              runAddressAction(
                'new',
                () => addMyAddress(address),
                'La dirección se agregó correctamente.',
              )
            }
          />
        )}

        {profile.addresses.length === 0 && !isAddingAddress && (
          <div className="account-empty">
            <strong>Aún no tienes direcciones guardadas.</strong>
            <span>Agrega una para agilizar tus próximas compras.</span>
          </div>
        )}

        <div className="address-list">
          {profile.addresses.map((address) =>
            editingAddressId === address.id ? (
              <AddressEditor
                key={address.id}
                title="Editar dirección"
                address={address}
                isSaving={addressAction === address.id}
                onCancel={() => setEditingAddressId(null)}
                onSubmit={(changes) =>
                  runAddressAction(
                    address.id,
                    () => updateMyAddress(address.id, changes),
                    'La dirección se actualizó correctamente.',
                  )
                }
              />
            ) : (
              <article className="address-card" key={address.id}>
                <div className="address-card-heading">
                  <div>
                    <h3>{address.street}</h3>
                    <p>
                      {address.city}, {address.department}
                    </p>
                  </div>
                  {address.isDefault && (
                    <span className="address-default-badge">Predeterminada</span>
                  )}
                </div>
                <p className="address-phone">Tel. {address.phone}</p>
                <div className="address-actions">
                  {!address.isDefault && (
                    <button
                      className="account-text-button"
                      type="button"
                      disabled={addressAction !== ''}
                      onClick={() =>
                        void runAddressAction(
                          `default-${address.id}`,
                          () => setMyDefaultAddress(address.id),
                          'La dirección predeterminada se actualizó.',
                        )
                      }
                    >
                      Hacer predeterminada
                    </button>
                  )}
                  <button
                    className="account-text-button"
                    type="button"
                    disabled={addressAction !== ''}
                    onClick={() => setEditingAddressId(address.id)}
                  >
                    Editar
                  </button>
                  <button
                    className="account-text-button account-danger-button"
                    type="button"
                    disabled={addressAction !== ''}
                    onClick={() =>
                      void runAddressAction(
                        `delete-${address.id}`,
                        () => removeMyAddress(address.id),
                        'La dirección se eliminó correctamente.',
                      )
                    }
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            ),
          )}
        </div>
      </section>

      <section className="account-panel" aria-labelledby="password-title">
        <div className="account-panel-heading">
          <div>
            <p className="account-kicker">Seguridad</p>
            <h2 id="password-title">Cambiar contraseña</h2>
          </div>
        </div>
        <form className="account-form" onSubmit={handlePasswordSubmit}>
          <div className="account-field-grid account-password-grid">
            <label className="auth-field">
              Contraseña actual
              <input
                type="password"
                autoComplete="current-password"
                maxLength={128}
                required
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
              />
            </label>
            <label className="auth-field">
              Nueva contraseña
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
              />
            </label>
            <label className="auth-field">
              Confirmar nueva contraseña
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </label>
          </div>
          <p className="account-section-note">
            Mínimo 8 caracteres, con una mayúscula, un número y un símbolo.
          </p>
          <button
            className="button account-button"
            type="submit"
            disabled={passwordSaving}
          >
            {passwordSaving ? 'Actualizando…' : 'Actualizar contraseña'}
          </button>
        </form>
      </section>
    </main>
  )
}

function AddressEditor({
  title,
  address,
  isSaving,
  onCancel,
  onSubmit,
}: {
  title: string
  address?: UserAddress
  isSaving: boolean
  onCancel: () => void
  onSubmit: (input: AddressInput) => void
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    onSubmit({
      street: String(formData.get('street')).trim(),
      city: String(formData.get('city')).trim(),
      department: String(formData.get('department')).trim(),
      phone: String(formData.get('phone')).trim(),
    })
  }

  return (
    <form className="address-editor" onSubmit={handleSubmit}>
      <h3>{title}</h3>
      <div className="account-field-grid">
        <label className="auth-field">
          Dirección
          <input
            name="street"
            maxLength={200}
            required
            defaultValue={address?.street ?? ''}
          />
        </label>
        <label className="auth-field">
          Ciudad
          <input
            name="city"
            maxLength={100}
            required
            defaultValue={address?.city ?? ''}
          />
        </label>
        <label className="auth-field">
          Departamento
          <input
            name="department"
            maxLength={100}
            required
            defaultValue={address?.department ?? ''}
          />
        </label>
        <label className="auth-field">
          Teléfono de contacto
          <input
            name="phone"
            type="tel"
            minLength={7}
            maxLength={20}
            required
            defaultValue={address?.phone ?? ''}
          />
        </label>
      </div>
      <div className="address-editor-actions">
        <button
          className="button account-button"
          type="submit"
          disabled={isSaving}
        >
          {isSaving ? 'Guardando…' : 'Guardar dirección'}
        </button>
        <button
          className="button account-button account-button-outline"
          type="button"
          onClick={onCancel}
          disabled={isSaving}
        >
          Cancelar
        </button>
      </div>
    </form>
  )
}

function toProfileForm(profile: UserProfile): ProfileForm {
  return {
    firstName: profile.firstName,
    lastName: profile.lastName,
    primaryPhone: profile.primaryPhone ?? '',
    marketingConsent: profile.marketingConsent,
    vinculationType:
      profile.vinculationType === 'DOCENTE' ? 'DOCENTE' : 'ESTUDIANTE',
  }
}

function isCustomerVinculationType(
  value: string,
): value is CustomerVinculationType {
  return value === 'ESTUDIANTE' || value === 'DOCENTE'
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'No se pudo completar la solicitud. Inténtalo de nuevo.'
}


import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from 'react'
import {
  changeUserRole,
  listUsers,
  updateUserStatus,
  type CustomerVinculationType,
  type UserListFilters,
  type UserProfile,
  type UserRole,
  type UserStatus,
  type VinculationType,
} from '../api/users-api'
import { useAuth } from '../context/useAuth'

export function AdminUsersPage() {
  const { state } = useAuth()
  const [users, setUsers] = useState<UserProfile[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [feedbackIsError, setFeedbackIsError] = useState(false)
  const [pendingUserId, setPendingUserId] = useState('')
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<UserListFilters>({})
  const [roleFilter, setRoleFilter] = useState<FilterOption<UserRole>>('ALL')
  const [statusFilter, setStatusFilter] =
    useState<FilterOption<UserStatus>>('ALL')
  const [vinculationFilter, setVinculationFilter] =
    useState<FilterOption<VinculationType>>('ALL')
  const [legacyVinculations, setLegacyVinculations] = useState<
    Record<string, CustomerVinculationType>
  >({})

  const loadUsers = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true)
    setLoadError('')
    try {
      setUsers(await listUsers(filters))
    } catch (error) {
      setLoadError(getErrorMessage(error))
      throw error
    } finally {
      if (showLoading) setIsLoading(false)
    }
  }, [filters])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    void loadUsers().catch(() => undefined)
  }, [loadUsers])

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFilters({
      ...(roleFilter === 'ALL' ? {} : { role: roleFilter }),
      ...(statusFilter === 'ALL' ? {} : { status: statusFilter }),
      ...(vinculationFilter === 'ALL'
        ? {}
        : { vinculationType: vinculationFilter }),
    })
  }

  function clearFilters() {
    setRoleFilter('ALL')
    setStatusFilter('ALL')
    setVinculationFilter('ALL')
    setFilters({})
  }

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLocaleLowerCase()
    if (!query) return users
    return users.filter((user) =>
      `${user.firstName} ${user.lastName} ${user.email}`
        .toLocaleLowerCase()
        .includes(query),
    )
  }, [search, users])
  const hasActiveFilters = Object.keys(filters).length > 0

  async function runUserAction(
    userId: string,
    action: () => Promise<unknown>,
    message: string,
  ) {
    setPendingUserId(userId)
    setFeedback('')
    try {
      await action()
      await loadUsers(false)
      setFeedback(message)
      setFeedbackIsError(false)
    } catch (error) {
      setFeedback(getErrorMessage(error))
      setFeedbackIsError(true)
    } finally {
      setPendingUserId('')
    }
  }

  function handleRoleChange(user: UserProfile) {
    const nextRole = user.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN'
    const fallbackVinculation = legacyVinculations[user.id]

    if (
      nextRole === 'CUSTOMER' &&
      user.previousCustomerVinculationType === null &&
      fallbackVinculation === undefined
    ) {
      setFeedback('Selecciona el tipo de vinculación para este usuario.')
      setFeedbackIsError(true)
      return
    }

    void runUserAction(
      user.id,
      () =>
        changeUserRole(
          user.id,
          nextRole,
          nextRole === 'CUSTOMER' &&
            user.previousCustomerVinculationType === null
            ? fallbackVinculation
            : undefined,
        ),
      `El rol de ${user.firstName} se actualizó correctamente.`,
    )
  }

  if (state.status !== 'authenticated' || state.user.role !== 'ADMIN') {
    return null
  }

  return (
    <main className="admin-users-page page-width">
      <header className="account-heading">
        <div>
          <p className="eyebrow">Administración</p>
          <h1>Gestión de usuarios</h1>
          <p className="section-description">
            Consulta las cuentas y administra sus roles y estados.
          </p>
        </div>
        {!isLoading && !loadError && (
          <span className="admin-user-count">
            {users.length} {users.length === 1 ? 'usuario' : 'usuarios'}
          </span>
        )}
      </header>

      {feedback && (
        <p
          className={`account-feedback ${feedbackIsError ? 'account-feedback-error' : 'account-feedback-success'}`}
          role={feedbackIsError ? 'alert' : 'status'}
        >
          {feedback}
        </p>
      )}

      {isLoading ? (
        <section className="account-panel" aria-live="polite">
          Cargando usuarios…
        </section>
      ) : loadError ? (
        <section className="account-panel admin-load-error">
          <p className="account-feedback account-feedback-error" role="alert">
            {loadError}
          </p>
          <button
            className="button account-button"
            type="button"
            onClick={() => {
              setLoadError('')
              void loadUsers().catch(() => undefined)
            }}
          >
            Reintentar
          </button>
        </section>
      ) : (
        <section className="account-panel" aria-labelledby="users-list-title">
          <div className="account-panel-heading admin-list-heading">
            <div>
              <p className="account-kicker">Directorio</p>
              <h2 id="users-list-title">Cuentas registradas</h2>
            </div>
            <label className="admin-search">
              <span className="visually-hidden">Buscar por nombre o correo</span>
              <input
                type="search"
                placeholder="Buscar usuario…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </label>
          </div>

          <form className="admin-filter-form" onSubmit={applyFilters}>
            <label className="admin-filter-field">
              Rol
              <select
                value={roleFilter}
                onChange={(event) => {
                  const value = event.target.value
                  if (value === 'ALL' || isUserRole(value)) {
                    setRoleFilter(value)
                  }
                }}
              >
                <option value="ALL">Todos los roles</option>
                <option value="CUSTOMER">Cliente</option>
                <option value="ADMIN">Administrador</option>
              </select>
            </label>
            <label className="admin-filter-field">
              Estado
              <select
                value={statusFilter}
                onChange={(event) => {
                  const value = event.target.value
                  if (value === 'ALL' || isUserStatus(value)) {
                    setStatusFilter(value)
                  }
                }}
              >
                <option value="ALL">Todos los estados</option>
                <option value="PENDING_VERIFICATION">Pendiente</option>
                <option value="ACTIVE">Activo</option>
                <option value="SUSPENDED">Suspendido</option>
              </select>
            </label>
            <label className="admin-filter-field">
              Tipo de vinculación
              <select
                value={vinculationFilter}
                onChange={(event) => {
                  const value = event.target.value
                  if (value === 'ALL' || isVinculationType(value)) {
                    setVinculationFilter(value)
                  }
                }}
              >
                <option value="ALL">Todos los tipos</option>
                <option value="ESTUDIANTE">Estudiante</option>
                <option value="DOCENTE">Docente</option>
                <option value="ADMINISTRATIVO">Administrativo</option>
              </select>
            </label>
            <div className="admin-filter-actions">
              <button
                className="button account-button"
                type="submit"
                disabled={isLoading}
              >
                Filtrar
              </button>
              <button
                className="button account-button account-button-outline"
                type="button"
                onClick={clearFilters}
                disabled={isLoading}
              >
                Limpiar
              </button>
            </div>
          </form>

          {filteredUsers.length === 0 ? (
            <div className="account-empty">
              <strong>
                {search.trim() || hasActiveFilters
                  ? 'No hay resultados para los criterios seleccionados.'
                  : 'No hay usuarios.'}
              </strong>
              {(search.trim() || hasActiveFilters) && (
                <span>Prueba con otros criterios o limpia los filtros.</span>
              )}
            </div>
          ) : (
            <div className="admin-user-list">
              {filteredUsers.map((user) => {
                const isSelf = user.id === state.user.id
                const hasSavedVinculation =
                  user.previousCustomerVinculationType !== null
                const previousVinculation =
                  user.previousCustomerVinculationType ?? 'ESTUDIANTE'

                return (
                  <article className="admin-user-card" key={user.id}>
                    <div className="admin-user-identity">
                      <span className="admin-avatar" aria-hidden="true">
                        {user.firstName.charAt(0)}
                        {user.lastName.charAt(0)}
                      </span>
                      <div>
                        <h3>
                          {user.firstName} {user.lastName}
                          {isSelf && <span className="admin-self-label">Tú</span>}
                        </h3>
                        <p>{user.email}</p>
                      </div>
                    </div>

                    <div className="admin-user-meta">
                      <span className={`user-status user-status-${user.status.toLowerCase()}`}>
                        {statusLabel(user.status)}
                      </span>
                      <span className="user-role-label">
                        {roleLabel(user.role)}
                      </span>
                      <span className="user-vinculation-label">
                        {vinculationLabel(user.vinculationType)}
                      </span>
                    </div>

                    <div className="admin-user-actions">
                      {user.status !== 'PENDING_VERIFICATION' && (
                        <button
                          className="account-text-button"
                          type="button"
                          disabled={isSelf || pendingUserId !== ''}
                          onClick={() =>
                            void runUserAction(
                              user.id,
                              () =>
                                updateUserStatus(
                                  user.id,
                                  user.status === 'ACTIVE'
                                    ? 'SUSPENDED'
                                    : 'ACTIVE',
                                ),
                              `El estado de ${user.firstName} se actualizó.`,
                            )
                          }
                        >
                          {user.status === 'ACTIVE' ? 'Suspender' : 'Reactivar'}
                        </button>
                      )}
                      {user.role === 'ADMIN' &&
                        !hasSavedVinculation &&
                        !isSelf && (
                          <label className="admin-vinculation-fallback">
                            <span className="visually-hidden">
                              Vinculación para {user.firstName}
                            </span>
                            <select
                              value={legacyVinculations[user.id] ?? ''}
                              onChange={(event) => {
                                const value = event.target.value
                                if (isCustomerVinculationType(value)) {
                                  setLegacyVinculations({
                                    ...legacyVinculations,
                                    [user.id]: value,
                                  })
                                }
                              }}
                            >
                              <option value="" disabled>
                                Elegir vinculación
                              </option>
                              <option value="ESTUDIANTE">Estudiante</option>
                              <option value="DOCENTE">Docente</option>
                            </select>
                          </label>
                        )}
                      <button
                        className="account-text-button"
                        type="button"
                        disabled={isSelf || pendingUserId !== ''}
                        onClick={() => handleRoleChange(user)}
                      >
                        {user.role === 'ADMIN'
                          ? hasSavedVinculation
                            ? `Volver a ${vinculationLabel(previousVinculation)}`
                            : 'Cambiar a cliente'
                          : 'Hacer administrador'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>
      )}
    </main>
  )
}

type FilterOption<Value extends string> = Value | 'ALL'

function isCustomerVinculationType(
  value: string,
): value is CustomerVinculationType {
  return value === 'ESTUDIANTE' || value === 'DOCENTE'
}

function isUserRole(value: string): value is UserRole {
  return value === 'CUSTOMER' || value === 'ADMIN'
}

function isUserStatus(value: string): value is UserStatus {
  return (
    value === 'PENDING_VERIFICATION' ||
    value === 'ACTIVE' ||
    value === 'SUSPENDED'
  )
}

function isVinculationType(value: string): value is VinculationType {
  return (
    value === 'ESTUDIANTE' ||
    value === 'DOCENTE' ||
    value === 'ADMINISTRATIVO'
  )
}

function statusLabel(status: UserProfile['status']): string {
  switch (status) {
    case 'ACTIVE':
      return 'Activo'
    case 'SUSPENDED':
      return 'Suspendido'
    case 'PENDING_VERIFICATION':
      return 'Pendiente'
  }
}

function roleLabel(role: UserProfile['role']): string {
  return role === 'ADMIN' ? 'Administrador' : 'Cliente'
}

function vinculationLabel(type: UserProfile['vinculationType']): string {
  switch (type) {
    case 'ESTUDIANTE':
      return 'Estudiante'
    case 'DOCENTE':
      return 'Docente'
    case 'ADMINISTRATIVO':
      return 'Administrativo'
  }
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'No se pudo completar la solicitud. Inténtalo de nuevo.'
}

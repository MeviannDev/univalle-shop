const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || '/api'
).replace(/\/+$/, '')

interface ApiErrorBody {
  code?: unknown
  message?: unknown
}

interface AdminLoginResponse {
  accessToken: string
  user: {
    role: 'ADMIN'
  }
}

export interface RegisterInput {
  email: string
  firstName: string
  lastName: string
  primaryPhone?: string
  marketingConsent: boolean
  password: string
  vinculationType: 'ESTUDIANTE' | 'DOCENTE'
}

interface RegisterResponse {
  id: string
  status: string
}

export interface LoginResponse {
  accessToken: string
  user: AuthenticatedUser
}

export interface AuthenticatedUser {
  id: string
  email: string
  firstName: string
  lastName: string
  role: 'CUSTOMER' | 'ADMIN'
  status: 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED'
}

export class AuthApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly status?: number,
  ) {
    super(message)
    this.name = 'AuthApiError'
  }
}

export async function registerUser(
  input: RegisterInput,
): Promise<RegisterResponse> {
  const result = await postJson('/auth/register', input)
  if (!isRecord(result) || typeof result.id !== 'string') {
    throw new Error('El servicio devolvió una respuesta de registro inválida.')
  }
  return {
    id: result.id,
    status: typeof result.status === 'string' ? result.status : '',
  }
}

export async function loginUser(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const result = await postJson('/auth/login', { email, password })
  if (
    !isRecord(result) ||
    typeof result.accessToken !== 'string' ||
    !isAuthenticatedUser(result.user)
  ) {
    throw new Error('El servicio devolvió una respuesta de inicio de sesión inválida.')
  }
  return {
    accessToken: result.accessToken,
    user: result.user,
  }
}
export async function loginAsAdmin(
  email: string,
  password: string,
): Promise<AdminLoginResponse> {
  const { accessToken, user } = await loginUser(email, password)

  if (user.role !== 'ADMIN') {
    throw new Error('Esta opción está disponible únicamente para administradores.')
  }

  return {
    accessToken,
    user: { role: 'ADMIN' },
  }
}

export async function getCurrentUser(
  accessToken: string,
): Promise<AuthenticatedUser> {
  const result = await requestJson('/users/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!isAuthenticatedUser(result)) {
    throw new Error('El servicio devolvió un perfil de usuario inválido.')
  }
  return result
}

async function postJson(path: string, body: unknown): Promise<unknown> {
  return requestJson(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

export async function requestJson(
  path: string,
  init: RequestInit,
): Promise<unknown> {
  const response = await fetch(`${API_BASE_URL}${path}`, init)
  const responseText = await response.text()
  let responseBody: unknown
  if (responseText) {
    try {
      responseBody = JSON.parse(responseText) as unknown
    } catch {
      if (response.ok) {
        throw new Error('El servicio devolvió una respuesta que no es válida.')
      }
    }
  }

  if (!response.ok) {
    const errorBody = isRecord(responseBody)
      ? (responseBody as ApiErrorBody)
      : undefined
    throw new AuthApiError(
      getErrorMessage(errorBody),
      typeof errorBody?.code === 'string' ? errorBody.code : undefined,
      response.status,
    )
  }

  return responseBody
}

function getErrorMessage(body?: ApiErrorBody): string {
  if (Array.isArray(body?.message)) {
    return body.message.filter((message): message is string => typeof message === 'string').join(' ')
  }
  return typeof body?.message === 'string' ? body.message : 'Error del servidor.'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isAuthenticatedUser(value: unknown): value is AuthenticatedUser {
  if (!isRecord(value)) return false

  return (
    typeof value.id === 'string' &&
    typeof value.email === 'string' &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    (value.role === 'CUSTOMER' || value.role === 'ADMIN') &&
    (value.status === 'PENDING_VERIFICATION' ||
      value.status === 'ACTIVE' ||
      value.status === 'SUSPENDED')
  )
}

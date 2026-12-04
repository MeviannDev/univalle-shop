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
  user: {
    firstName: string
    lastName: string
  }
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
    !isRecord(result.user) ||
    typeof result.user.firstName !== 'string' ||
    typeof result.user.lastName !== 'string'
  ) {
    throw new Error('El servicio devolvió una respuesta de inicio de sesión inválida.')
  }
  return {
    accessToken: result.accessToken,
    user: {
      firstName: result.user.firstName,
      lastName: result.user.lastName,
    },
  }
}

export async function loginAsAdmin(
  email: string,
  password: string,
): Promise<AdminLoginResponse> {
  const response = await fetch('/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })

  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(
      getAdminErrorMessage(data) ??
        `No fue posible iniciar sesión (${response.status}).`,
    )
  }

  if (
    !isRecord(data) ||
    typeof data.accessToken !== 'string' ||
    !isRecord(data.user) ||
    !('role' in data.user)
  ) {
    throw new Error('La respuesta de autenticación tiene un formato inesperado.')
  }

  if (data.user.role !== 'ADMIN') {
    throw new Error('Esta opción está disponible únicamente para administradores.')
  }

  return {
    accessToken: data.accessToken,
    user: { role: 'ADMIN' },
  }
}

async function postJson(path: string, body: unknown): Promise<unknown> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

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

function getAdminErrorMessage(value: unknown): string | null {
  if (!isRecord(value) || !('message' in value)) {
    return null
  }

  const { message } = value
  if (typeof message === 'string') {
    return message
  }
  if (Array.isArray(message) && message.every((item) => typeof item === 'string')) {
    return message.join(' ')
  }
  return null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

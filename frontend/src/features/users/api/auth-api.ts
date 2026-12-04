interface AdminLoginResponse {
  accessToken: string
  user: {
    role: 'ADMIN'
  }
}

function getErrorMessage(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || !('message' in value)) {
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
      getErrorMessage(data) ??
        `No fue posible iniciar sesión (${response.status}).`,
    )
  }

  if (
    typeof data !== 'object' ||
    data === null ||
    !('accessToken' in data) ||
    typeof data.accessToken !== 'string' ||
    !('user' in data) ||
    typeof data.user !== 'object' ||
    data.user === null ||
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

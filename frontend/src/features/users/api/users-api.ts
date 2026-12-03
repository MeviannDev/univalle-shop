import { ACCESS_TOKEN_KEY } from '../context/auth-context'
import { AuthApiError, requestJson } from './auth-api'

export type CustomerVinculationType = 'ESTUDIANTE' | 'DOCENTE'
export type VinculationType = CustomerVinculationType | 'ADMINISTRATIVO'
export type UserRole = 'CUSTOMER' | 'ADMIN'
export type UserStatus =
  | 'PENDING_VERIFICATION'
  | 'ACTIVE'
  | 'SUSPENDED'

export interface UserAddress {
  id: string
  street: string
  city: string
  department: string
  phone: string
  isDefault: boolean
}

export interface UserProfile {
  id: string
  email: string
  firstName: string
  lastName: string
  primaryPhone: string | null
  marketingConsent: boolean
  marketingConsentUpdatedAt: string | null
  role: UserRole
  vinculationType: VinculationType
  previousCustomerVinculationType: CustomerVinculationType | null
  status: UserStatus
  addresses: UserAddress[]
  createdAt: string
  updatedAt: string
}

export interface AddressInput {
  street: string
  city: string
  department: string
  phone: string
}

export interface ProfileUpdate {
  firstName: string
  lastName: string
  primaryPhone: string | null
  marketingConsent: boolean
  vinculationType?: CustomerVinculationType
}

export interface UserListFilters {
  role?: UserRole
  status?: UserStatus
  vinculationType?: VinculationType
}

export async function getMyProfile(): Promise<UserProfile> {
  return parseProfile(
    await authorizedRequest('/users/me'),
    'El servicio devolvió un perfil inválido.',
  )
}

export async function updateMyProfile(
  changes: ProfileUpdate,
): Promise<UserProfile> {
  return parseProfile(
    await authorizedRequest('/users/me', 'PATCH', changes),
    'El servicio devolvió un perfil inválido.',
  )
}

export async function changeMyPassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await authorizedRequest('/users/me/password', 'PATCH', {
    currentPassword,
    newPassword,
  })
}

export async function addMyAddress(
  address: AddressInput,
): Promise<UserAddress[]> {
  return parseAddresses(
    await authorizedRequest('/users/me/addresses', 'POST', address),
  )
}

export async function updateMyAddress(
  id: string,
  changes: AddressInput,
): Promise<UserAddress[]> {
  return parseAddresses(
    await authorizedRequest(
      `/users/me/addresses/${encodeURIComponent(id)}`,
      'PATCH',
      changes,
    ),
  )
}

export async function removeMyAddress(id: string): Promise<UserAddress[]> {
  return parseAddresses(
    await authorizedRequest(
      `/users/me/addresses/${encodeURIComponent(id)}`,
      'DELETE',
    ),
  )
}

export async function setMyDefaultAddress(id: string): Promise<UserAddress[]> {
  return parseAddresses(
    await authorizedRequest(
      `/users/me/addresses/${encodeURIComponent(id)}/default`,
      'PATCH',
    ),
  )
}

export async function listUsers(
  filters: UserListFilters = {},
): Promise<UserProfile[]> {
  const query = new URLSearchParams()
  if (filters.role !== undefined) query.set('role', filters.role)
  if (filters.status !== undefined) query.set('status', filters.status)
  if (filters.vinculationType !== undefined) {
    query.set('vinculationType', filters.vinculationType)
  }
  const queryString = query.toString()
  const result = await authorizedRequest(
    queryString ? `/users?${queryString}` : '/users',
  )
  if (!Array.isArray(result)) {
    throw new Error('El servicio devolvió una lista de usuarios inválida.')
  }
  return result.map((user) =>
    parseProfile(user, 'El servicio devolvió un usuario inválido.'),
  )
}

export async function updateUserStatus(
  id: string,
  status: 'ACTIVE' | 'SUSPENDED',
): Promise<UserProfile> {
  return parseProfile(
    await authorizedRequest(
      `/users/${encodeURIComponent(id)}/status`,
      'PATCH',
      { status },
    ),
    'El servicio devolvió un usuario inválido.',
  )
}

export async function changeUserRole(
  id: string,
  role: UserRole,
  vinculationType?: CustomerVinculationType,
): Promise<UserProfile> {
  return parseProfile(
    await authorizedRequest(
      `/users/${encodeURIComponent(id)}/role`,
      'PATCH',
      {
        role,
        ...(vinculationType === undefined ? {} : { vinculationType }),
      },
    ),
    'El servicio devolvió un usuario inválido.',
  )
}

async function authorizedRequest(
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<unknown> {
  const token = sessionStorage.getItem(ACCESS_TOKEN_KEY)
  if (!token) {
    throw new AuthApiError('Tu sesión expiró. Inicia sesión de nuevo.', undefined, 401)
  }
  const hasBody = body !== undefined
  return requestJson(path, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(hasBody ? { body: JSON.stringify(body) } : {}),
  })
}

function parseProfile(value: unknown, errorMessage: string): UserProfile {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.email !== 'string' ||
    typeof value.firstName !== 'string' ||
    typeof value.lastName !== 'string' ||
    !(value.primaryPhone === null || typeof value.primaryPhone === 'string') ||
    typeof value.marketingConsent !== 'boolean' ||
    !(value.marketingConsentUpdatedAt === null ||
      typeof value.marketingConsentUpdatedAt === 'string') ||
    !isUserRole(value.role) ||
    !isVinculationType(value.vinculationType) ||
    !(
      value.previousCustomerVinculationType === null ||
      isCustomerVinculationType(value.previousCustomerVinculationType)
    ) ||
    !isUserStatus(value.status) ||
    !Array.isArray(value.addresses) ||
    !value.addresses.every(isUserAddress) ||
    typeof value.createdAt !== 'string' ||
    typeof value.updatedAt !== 'string'
  ) {
    throw new Error(errorMessage)
  }
  return {
    id: value.id,
    email: value.email,
    firstName: value.firstName,
    lastName: value.lastName,
    primaryPhone: value.primaryPhone,
    marketingConsent: value.marketingConsent,
    marketingConsentUpdatedAt: value.marketingConsentUpdatedAt,
    role: value.role,
    vinculationType: value.vinculationType,
    previousCustomerVinculationType: value.previousCustomerVinculationType,
    status: value.status,
    addresses: value.addresses,
    createdAt: value.createdAt,
    updatedAt: value.updatedAt,
  }
}

function parseAddresses(value: unknown): UserAddress[] {
  if (!Array.isArray(value) || !value.every(isUserAddress)) {
    throw new Error('El servicio devolvió una dirección inválida.')
  }
  return value
}

function isUserAddress(value: unknown): value is UserAddress {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.street === 'string' &&
    typeof value.city === 'string' &&
    typeof value.department === 'string' &&
    typeof value.phone === 'string' &&
    typeof value.isDefault === 'boolean'
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isCustomerVinculationType(
  value: unknown,
): value is CustomerVinculationType {
  return value === 'ESTUDIANTE' || value === 'DOCENTE'
}

function isVinculationType(value: unknown): value is VinculationType {
  return isCustomerVinculationType(value) || value === 'ADMINISTRATIVO'
}

function isUserRole(value: unknown): value is UserRole {
  return value === 'CUSTOMER' || value === 'ADMIN'
}

function isUserStatus(value: unknown): value is UserStatus {
  return (
    value === 'PENDING_VERIFICATION' ||
    value === 'ACTIVE' ||
    value === 'SUSPENDED'
  )
}

export type Role =
  | 'viewer'
  | 'front_desk'
  | 'clinician'
  | 'coordinator'
  | 'manager'
  | 'compliance'
  | 'admin'

export type StaffUser = {
  user_id: string
  username: string
  full_name: string
  role: Role
  expires_at: string
}

export const roleLabels: Record<Role, string> = {
  viewer: 'Read-only staff',
  front_desk: 'Front desk',
  clinician: 'Clinician',
  coordinator: 'Referral coordinator',
  manager: 'Operations manager',
  compliance: 'Compliance reviewer',
  admin: 'Administrator',
}

export function resolveApiUrl(
  configuredUrl: string | undefined,
  isDevelopment: boolean,
): string {
  return configuredUrl ?? (isDevelopment ? 'http://localhost:8000' : '')
}

const API_URL = resolveApiUrl(import.meta.env.VITE_API_URL, import.meta.env.DEV)

export const SESSION_EXPIRED = 'communitycare:session-expired'

export async function apiFetch(path: string, options?: RequestInit): Promise<Response> {
  const response = await fetch(`${API_URL}${path}`, { ...options, credentials: 'include' })
  if (response.status === 401 && path.startsWith('/api/referrals')) {
    window.dispatchEvent(new Event(SESSION_EXPIRED))
  }
  return response
}

export async function getSession(signal?: AbortSignal): Promise<StaffUser | null> {
  const response = await apiFetch('/api/auth/session', { signal })
  if (response.status === 401) return null
  if (!response.ok) throw new Error('Unable to check your session. Please try again.')
  return response.json()
}

export async function signIn(username: string, password: string): Promise<StaffUser> {
  const response = await apiFetch('/api/auth/sign-in', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
  if (response.status === 401) throw new Error('Invalid username or password.')
  if (!response.ok) throw new Error('Unable to sign in. Please try again.')
  return response.json()
}

export async function signOut(): Promise<void> {
  const response = await apiFetch('/api/auth/session', { method: 'DELETE' })
  if (!response.ok) throw new Error('Unable to sign out. Please try again.')
}

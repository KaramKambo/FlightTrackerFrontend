const API_URL = import.meta.env.VITE_API_URL

export interface AuthUser {
  email: string
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(body?.detail || `Request failed: ${response.status}`)
  }
  return response.json()
}

export async function signup(email: string, password: string): Promise<AuthUser> {
  const response = await fetch(`${API_URL}/auth/signup`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return parseResponse<AuthUser>(response)
}

export async function login(email: string, password: string): Promise<AuthUser> {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return parseResponse<AuthUser>(response)
}

export async function fetchMe(): Promise<AuthUser> {
  const response = await fetch(`${API_URL}/auth/me`, {
    credentials: 'include',
  })
  return parseResponse<AuthUser>(response)
}

export async function logout(): Promise<void> {
  await fetch(`${API_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  })
}

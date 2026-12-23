const TOKEN_KEY = 'token'

export const token = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (value: string) => localStorage.setItem(TOKEN_KEY, value),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function request(path: string, method = 'GET', body?: unknown): Promise<Response> {
  const auth = token.get()
  const res = await fetch(`/api/v1${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(auth ? { Authorization: `Bearer ${auth}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  if (res.ok) return res

  // An expired token sends the user back to sign in.
  if (res.status === 401 && auth) {
    token.clear()
    window.location.assign('/login')
  }
  const error = await res.json().catch(() => null)
  throw new ApiError(error?.message ?? `Request failed (${res.status})`, res.status)
}

export async function api<T>(path: string, method?: string, body?: unknown): Promise<T> {
  const res = await request(path, method, body)
  return (res.status === 204 ? undefined : await res.json()) as T
}

export async function download(path: string, filename: string) {
  const blob = await (await request(path)).blob()
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  URL.revokeObjectURL(url)
}

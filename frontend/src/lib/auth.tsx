import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createContext, useContext } from 'react'
import { api, token } from './api'
import type { Session } from './types'

const SessionContext = createContext<Session | null>(null)

export const SessionProvider = SessionContext.Provider

export function useSession() {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession used outside a signed-in page')
  return session
}

export function useSessionQuery() {
  return useQuery({ queryKey: ['me'], queryFn: () => api<Session>('/me'), enabled: !!token.get() })
}

export function useAuthActions() {
  const client = useQueryClient()
  return {
    async signIn(path: '/login' | '/register', body: Record<string, string>) {
      const { token: value, ...session } = await api<Session & { token: string }>(path, 'POST', body)
      client.clear() // never show the previous user's cached data
      token.set(value)
      client.setQueryData(['me'], session)
    },
    async signOut() {
      await api('/logout', 'POST').catch(() => {})
      token.clear()
      client.clear()
      window.location.assign('/login')
    },
  }
}

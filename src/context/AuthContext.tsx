import React, { createContext, useContext, useEffect, useState, useTransition } from 'react'
import pb from '@/lib/pocketbase/client'
import type { UserRecord } from '@/types/fleet'

interface AuthContextType {
  user: UserRecord | null
  token: string | null
  isLoading: boolean
  role: UserRecord['role'] | null
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserRecord | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [, startTransition] = useTransition()

  const syncAuth = () => {
    const model = pb.authStore.record as unknown as UserRecord | null
    const currentToken = pb.authStore.token
    setUser(model)
    setToken(currentToken)
  }

  useEffect(() => {
    syncAuth()
    const unsubscribe = pb.authStore.onChange(() => {
      startTransition(() => {
        syncAuth()
      })
    })

    if (pb.authStore.isValid && pb.authStore.record) {
      pb.collection('users')
        .authRefresh()
        .then(() => syncAuth())
        .catch(() => {
          pb.authStore.clear()
          setUser(null)
          setToken(null)
        })
        .finally(() => {
          setIsLoading(false)
        })
    } else {
      setIsLoading(false)
    }

    return () => {
      unsubscribe()
    }
  }, [])

  const login = async (email: string, password: string) => {
    await pb.collection('users').authWithPassword(email, password)
    syncAuth()
  }

  const logout = () => {
    pb.authStore.clear()
    setUser(null)
    setToken(null)
  }

  const refreshUser = async () => {
    if (pb.authStore.isValid) {
      await pb.collection('users').authRefresh()
      syncAuth()
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        role: user?.role || null,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser usado dentro de AuthProvider')
  }
  return context
}

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AuthContext } from './AuthContext'
import { getCurrentUser, type AuthUser } from '../services/authService'
import { getToken, saveToken, logout as clearAuth } from '../services/auth'

interface Session {
  user: AuthUser | null
  loading: boolean
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(() => ({
    user: null,
    loading: Boolean(getToken()),
  }))
  const sessionChanged = useRef(false)

  useEffect(() => {
    if (!getToken() || sessionChanged.current) return

    let active = true

    // An earlier session check must never overwrite an explicit login or logout.
    getCurrentUser()
      .then(({ user }) => {
        if (active && !sessionChanged.current) {
          setSession({ user, loading: false })
        }
      })
      .catch(() => {
        if (active && !sessionChanged.current) {
          clearAuth()
          setSession({ user: null, loading: false })
        }
      })

    return () => {
      active = false
    }
  }, [])

  function login(user: AuthUser, token: string) {
    saveToken(token)
    sessionChanged.current = true
    setSession({ user, loading: false })
  }

  function logout() {
    clearAuth()
    sessionChanged.current = true
    setSession({ user: null, loading: false })
  }

  return (
    <AuthContext.Provider value={{ ...session, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface User {
  authenticated: boolean
  role: 'viewer' | 'operator' | 'admin'
}

interface AuthContextType {
  user: User | null
  login: (password: string) => Promise<boolean>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType>(undefined!)

const PASSWORDS = {
  viewer: 'viewer123',
  operator: 'operator123',
  admin: 'admin123'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // 从 localStorage 恢复会话
    const saved = localStorage.getItem('ai-supernova-session')
    if (saved) {
      try {
        const session = JSON.parse(saved)
        if (session.expiresAt && new Date(session.expiresAt) > new Date()) {
          setUser({ authenticated: true, role: session.role })
        } else {
          localStorage.removeItem('ai-supernova-session')
        }
      } catch {
        localStorage.removeItem('ai-supernova-session')
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (password: string): Promise<boolean> => {
    let role: 'viewer' | 'operator' | 'admin' | null = null
    
    if (password === PASSWORDS.admin) role = 'admin'
    else if (password === PASSWORDS.operator) role = 'operator'
    else if (password === PASSWORDS.viewer) role = 'viewer'
    
    if (role) {
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7)
      
      localStorage.setItem('ai-supernova-session', JSON.stringify({
        role,
        expiresAt: expiresAt.toISOString()
      }))
      
      setUser({ authenticated: true, role })
      return true
    }
    
    return false
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('ai-supernova-session')
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

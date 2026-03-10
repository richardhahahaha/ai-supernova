// AI超新星 - 认证 Context
// 提供简单的密码认证和会话管理

'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface User {
  role: 'viewer' | 'operator' | 'admin'
  authenticated: boolean
}

interface AuthContextType {
  user: User | null
  login: (password: string) => Promise<boolean>
  logout: () => void
  isLoading: boolean
  hasPermission: (requiredRole: 'viewer' | 'operator' | 'admin') => boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// 密码配置（环境变量）
const PASSWORDS = {
  viewer: process.env.NEXT_PUBLIC_VIEWER_PASSWORD || 'viewer123',
  operator: process.env.NEXT_PUBLIC_OPERATOR_PASSWORD || 'operator123',
  admin: process.env.NEXT_PUBLIC_ADMIN_PASSWORD || process.env.CRON_SECRET || 'admin123'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // 初始化：从 localStorage 恢复会话
  useEffect(() => {
    const savedSession = localStorage.getItem('ai-supernova-session')
    if (savedSession) {
      try {
        const session = JSON.parse(savedSession)
        // 检查会话是否过期（7天）
        if (session.expiresAt && new Date(session.expiresAt) > new Date()) {
          setUser({
            role: session.role,
            authenticated: true
          })
        } else {
          localStorage.removeItem('ai-supernova-session')
        }
      } catch (error) {
        localStorage.removeItem('ai-supernova-session')
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (password: string): Promise<boolean> => {
    // 判断密码对应的角色
    let role: 'viewer' | 'operator' | 'admin' | null = null

    if (password === PASSWORDS.admin) {
      role = 'admin'
    } else if (password === PASSWORDS.operator) {
      role = 'operator'
    } else if (password === PASSWORDS.viewer) {
      role = 'viewer'
    }

    if (role) {
      const newUser: User = {
        role,
        authenticated: true
      }
      setUser(newUser)

      // 保存会话到 localStorage（7天有效期）
      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7)

      localStorage.setItem('ai-supernova-session', JSON.stringify({
        role,
        expiresAt: expiresAt.toISOString()
      }))

      return true
    }

    return false
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('ai-supernova-session')
  }

  const hasPermission = (requiredRole: 'viewer' | 'operator' | 'admin'): boolean => {
    if (!user || !user.authenticated) {
      return false
    }

    const roleHierarchy = {
      viewer: 1,
      operator: 2,
      admin: 3
    }

    return roleHierarchy[user.role] >= roleHierarchy[requiredRole]
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading, hasPermission }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// AI超新星 - 路由守卫组件
// 保护需要认证的页面

'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/lib/auth/AuthContext'
import { Loader2 } from 'lucide-react'

interface AuthGuardProps {
  children: React.ReactNode
  requiredRole?: 'viewer' | 'operator' | 'admin'
}

export default function AuthGuard({ children, requiredRole }: AuthGuardProps) {
  const { user, isLoading, hasPermission } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading) {
      if (!user || !user.authenticated) {
        router.push('/login')
      } else if (requiredRole && !hasPermission(requiredRole)) {
        router.push('/unauthorized')
      }
    }
  }, [user, isLoading, requiredRole, hasPermission, router])

  // 加载中
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  // 未认证
  if (!user || !user.authenticated) {
    return null
  }

  // 权限不足
  if (requiredRole && !hasPermission(requiredRole)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">权限不足</h1>
          <p className="text-gray-600">您没有权限访问此页面</p>
        </div>
      </div>
    )
  }

  // 渲染子组件
  return <>{children}</>
}

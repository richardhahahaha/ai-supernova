// AI超新星 - 通知组件

'use client'

import { useNotifications } from '@/lib/state/GlobalContext'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'

export default function Notifications() {
  const { notifications, remove } = useNotifications()

  if (notifications.length === 0) return null

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {notifications.map((notification) => {
        const icons = {
          success: CheckCircle,
          error: AlertCircle,
          warning: AlertTriangle,
          info: Info,
        }

        const colors = {
          success: 'bg-green-50 border-green-200 text-green-800',
          error: 'bg-red-50 border-red-200 text-red-800',
          warning: 'bg-yellow-50 border-yellow-200 text-yellow-800',
          info: 'bg-blue-50 border-blue-200 text-blue-800',
        }

        const Icon = icons[notification.type]

        return (
          <div
            key={notification.id}
            className={`
              flex items-start gap-3 p-4 rounded-lg border shadow-lg
              animate-in slide-in-from-right-full
              ${colors[notification.type]}
            `}
          >
            <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm">{notification.title}</p>
              {notification.message && (
                <p className="text-xs mt-1 opacity-90">{notification.message}</p>
              )}
            </div>
            <button
              onClick={() => remove(notification.id)}
              className="flex-shrink-0 p-1 hover:bg-black/10 rounded transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )
      })}
    </div>
  )
}

// AI超新星 - 全局状态管理 Context
// 管理系统状态、用户偏好和通知

'use client'

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'

interface Notification {
  id: string
  type: 'success' | 'error' | 'warning' | 'info'
  title: string
  message?: string
  duration?: number // 毫秒，0 表示不自动关闭
}

interface SystemStatus {
  online: boolean
  lastHeartbeat: string | null
  agentCount: number
  triggerCount: number
  taskStats: {
    total: number
    pending: number
    running: number
    completed: number
    failed: number
  }
}

interface UserPreferences {
  autoRefresh: boolean
  refreshInterval: number // 秒
  theme: 'light' | 'dark'
  notificationsEnabled: boolean
}

interface GlobalState {
  systemStatus: SystemStatus
  userPreferences: UserPreferences
  notifications: Notification[]
  isRefreshing: boolean
}

interface GlobalContextType {
  state: GlobalState
  // 系统状态
  updateSystemStatus: (status: Partial<SystemStatus>) => void
  // 用户偏好
  updatePreferences: (prefs: Partial<UserPreferences>) => void
  // 通知
  addNotification: (notification: Omit<Notification, 'id'>) => void
  removeNotification: (id: string) => void
  clearNotifications: () => void
  // 刷新
  setRefreshing: (refreshing: boolean) => void
}

const GlobalContext = createContext<GlobalContextType | undefined>(undefined)

const DEFAULT_SYSTEM_STATUS: SystemStatus = {
  online: true,
  lastHeartbeat: null,
  agentCount: 6,
  triggerCount: 8,
  taskStats: {
    total: 0,
    pending: 0,
    running: 0,
    completed: 0,
    failed: 0
  }
}

const DEFAULT_PREFERENCES: UserPreferences = {
  autoRefresh: true,
  refreshInterval: 10, // 10秒
  theme: 'light',
  notificationsEnabled: true
}

export function GlobalProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GlobalState>({
    systemStatus: DEFAULT_SYSTEM_STATUS,
    userPreferences: DEFAULT_PREFERENCES,
    notifications: [],
    isRefreshing: false
  })

  const updateSystemStatus = useCallback((status: Partial<SystemStatus>) => {
    setState(prev => ({
      ...prev,
      systemStatus: { ...prev.systemStatus, ...status }
    }))
  }, [])

  const updatePreferences = useCallback((prefs: Partial<UserPreferences>) => {
    setState(prev => {
      const newPrefs = { ...prev.userPreferences, ...prefs }
      // 保存到 localStorage
      localStorage.setItem('ai-supernova-preferences', JSON.stringify(newPrefs))
      return {
        ...prev,
        userPreferences: newPrefs
      }
    })
  }, [])

  const addNotification = useCallback((notification: Omit<Notification, 'id'>) => {
    const id = `notification-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    const newNotification: Notification = {
      ...notification,
      id,
      duration: notification.duration ?? 5000 // 默认 5 秒
    }

    setState(prev => ({
      ...prev,
      notifications: [...prev.notifications, newNotification]
    }))

    // 自动移除
    if (newNotification.duration && newNotification.duration > 0) {
      setTimeout(() => {
        removeNotification(id)
      }, newNotification.duration)
    }
  }, [])

  const removeNotification = useCallback((id: string) => {
    setState(prev => ({
      ...prev,
      notifications: prev.notifications.filter(n => n.id !== id)
    }))
  }, [])

  const clearNotifications = useCallback(() => {
    setState(prev => ({
      ...prev,
      notifications: []
    }))
  }, [])

  const setRefreshing = useCallback((refreshing: boolean) => {
    setState(prev => ({
      ...prev,
      isRefreshing: refreshing
    }))
  }, [])

  // 初始化：从 localStorage 恢复用户偏好
  React.useEffect(() => {
    const savedPrefs = localStorage.getItem('ai-supernova-preferences')
    if (savedPrefs) {
      try {
        const prefs = JSON.parse(savedPrefs)
        updatePreferences(prefs)
      } catch (error) {
        console.error('Failed to load preferences:', error)
      }
    }
  }, [updatePreferences])

  return (
    <GlobalContext.Provider value={{
      state,
      updateSystemStatus,
      updatePreferences,
      addNotification,
      removeNotification,
      clearNotifications,
      setRefreshing
    }}>
      {children}
    </GlobalContext.Provider>
  )
}

export function useGlobal() {
  const context = useContext(GlobalContext)
  if (context === undefined) {
    throw new Error('useGlobal must be used within a GlobalProvider')
  }
  return context
}

// 便捷 hooks
export function useNotifications() {
  const { state, addNotification, removeNotification, clearNotifications } = useGlobal()
  
  return {
    notifications: state.notifications,
    success: (title: string, message?: string) => 
      addNotification({ type: 'success', title, message }),
    error: (title: string, message?: string) => 
      addNotification({ type: 'error', title, message, duration: 0 }),
    warning: (title: string, message?: string) => 
      addNotification({ type: 'warning', title, message }),
    info: (title: string, message?: string) => 
      addNotification({ type: 'info', title, message }),
    remove: removeNotification,
    clear: clearNotifications
  }
}

export function useSystemStatus() {
  const { state, updateSystemStatus } = useGlobal()
  return {
    status: state.systemStatus,
    updateStatus: updateSystemStatus
  }
}

export function usePreferences() {
  const { state, updatePreferences } = useGlobal()
  return {
    preferences: state.userPreferences,
    update: updatePreferences
  }
}

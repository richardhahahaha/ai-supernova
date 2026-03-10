// AI超新星 - API 客户端
// 统一的 API 请求处理

import type { HeartbeatResult } from '@/types/ops'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || ''

interface ApiError {
  message: string
  status?: number
}

class ApiClient {
  private baseUrl: string

  constructor(baseUrl: string = '') {
    this.baseUrl = baseUrl
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<{ data: T | null; error: ApiError | null }> {
    try {
      const url = `${this.baseUrl}${endpoint}`
      
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        return {
          data: null,
          error: {
            message: errorData.error || `HTTP ${response.status}: ${response.statusText}`,
            status: response.status,
          },
        }
      }

      const data = await response.json()
      return { data, error: null }
    } catch (error) {
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : 'Network error',
        },
      }
    }
  }

  // Health API
  async getHealth() {
    return this.request<{ status: string; message: string; timestamp: string }>(
      '/api/health'
    )
  }

  // Heartbeat API
  async triggerHeartbeat() {
    return this.request<{ success: boolean; result: HeartbeatResult }>(
      '/api/ops/heartbeat',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.CRON_SECRET || 'ai-supernova-cron-2026'}`,
        },
      }
    )
  }

  // Dashboard API
  async getDashboardStats() {
    return this.request<{
      agents: {
        online: number
        total: number
      }
      tasks: {
        total: number
        pending: number
        running: number
        completed: number
        failed: number
      }
      recentHeartbeats: Array<{
        time: string
        triggers: string
        reactions: string
        learning: number
        duration: string
        status: string
      }>
    }>('/api/dashboard/stats')
  }

  // Missions API
  async getMissions(params?: {
    status?: string
    limit?: number
    offset?: number
  }) {
    const query = new URLSearchParams()
    if (params?.status) query.set('status', params.status)
    if (params?.limit) query.set('limit', String(params.limit))
    if (params?.offset) query.set('offset', String(params.offset))

    return this.request<{
      missions: any[]
      total: number
    }>(`/api/missions?${query.toString()}`)
  }

  async createMission(data: {
    title: string
    description?: string
    agent_id: string
    steps: any[]
  }) {
    return this.request<any>('/api/missions', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateMission(id: string, data: any) {
    return this.request<any>(`/api/missions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    })
  }

  // Policy API
  async getPolicies() {
    return this.request<Record<string, any>>('/api/settings/policies')
  }

  async updatePolicy(key: string, value: any) {
    return this.request<any>(`/api/settings/policies/${key}`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    })
  }

  // Logs API
  async getLogs(params?: {
    agent?: string
    level?: string
    limit?: number
    before?: string
  }) {
    const query = new URLSearchParams()
    if (params?.agent) query.set('agent', params.agent)
    if (params?.level) query.set('level', params.level)
    if (params?.limit) query.set('limit', String(params.limit))
    if (params?.before) query.set('before', params.before)

    return this.request<{
      logs: any[]
      hasMore: boolean
    }>(`/api/logs?${query.toString()}`)
  }
}

export const api = new ApiClient(API_BASE)

// React Hook
export function useApi() {
  return api
}

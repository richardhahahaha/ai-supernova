// AI超新星 - Missions 页面（增强版）

'use client'

import { useEffect, useState } from 'react'
import { 
  Plus, 
  Filter,
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowRight,
  RefreshCw,
  X,
  Play,
  Pause
} from 'lucide-react'

interface Mission {
  id: string
  title: string
  description?: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  priority: 'low' | 'medium' | 'high'
  agent_id?: string
  created_at: string
  updated_at?: string
}

export default function MissionsPage() {
  const [missions, setMissions] = useState<Mission[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null)
  const [showCreateModal, setShowCreateModal] = useState(false)

  const fetchMissions = async (showRefreshLoader = false) => {
    if (showRefreshLoader) setRefreshing(true)
    else setLoading(true)

    try {
      const url = statusFilter 
        ? `/api/missions?status=${statusFilter}`
        : '/api/missions'
      
      const response = await fetch(url)
      const data = await response.json()
      setMissions(data.missions || [])
    } catch (error) {
      console.error('Failed to fetch missions:', error)
      setMissions([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchMissions()
  }, [statusFilter])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'running':
        return <Loader2 className="w-5 h-5 text-blue-500 animate-spin" />
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-500" />
      default:
        return <Clock className="w-5 h-5 text-gray-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'running':
        return 'bg-blue-100 text-blue-800'
      case 'failed':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'text-red-600'
      case 'medium':
        return 'text-yellow-600'
      default:
        return 'text-gray-600'
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = (now.getTime() - date.getTime()) / 1000 / 60

    if (diff < 60) {
      return `${Math.floor(diff)}分钟前`
    } else if (diff < 1440) {
      return `${Math.floor(diff / 60)}小时前`
    } else {
      return date.toLocaleDateString('zh-CN')
    }
  }

  const handleStatusChange = async (missionId: string, newStatus: string) => {
    try {
      await fetch('/api/missions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: missionId, status: newStatus })
      })
      fetchMissions(true)
      setSelectedMission(null)
    } catch (error) {
      console.error('Failed to update mission:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">任务管理</h1>
              <p className="text-sm text-gray-500">AI超新星 - 自主AI公司任务系统</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => fetchMissions(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? '刷新中...' : '刷新'}
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <Plus className="w-4 h-4" />
                创建任务
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Filters */}
        <div className="mb-6 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">过滤：</span>
          </div>
          <div className="flex gap-2">
            {['', 'pending', 'running', 'completed', 'failed'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${
                  statusFilter === status
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                {status === '' ? '全部' : 
                 status === 'pending' ? '待执行' :
                 status === 'running' ? '执行中' :
                 status === 'completed' ? '已完成' : '失败'}
              </button>
            ))}
          </div>
        </div>

        {/* Missions List */}
        <div className="bg-white rounded-lg shadow">
          {missions.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-6 h-6 text-gray-400" />
              </div>
              <p className="text-gray-500">暂无任务</p>
              <button 
                onClick={() => setShowCreateModal(true)}
                className="mt-4 text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                创建第一个任务
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {missions.map((mission) => (
                <div
                  key={mission.id}
                  className="p-6 hover:bg-gray-50 transition cursor-pointer"
                  onClick={() => setSelectedMission(mission)}
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 mt-1">
                      {getStatusIcon(mission.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <h3 className="text-base font-medium text-gray-900">
                            {mission.title}
                          </h3>
                          {mission.description && (
                            <p className="mt-1 text-sm text-gray-500 line-clamp-2">
                              {mission.description}
                            </p>
                          )}
                          <div className="mt-3 flex items-center gap-4">
                            <div className="text-sm text-gray-500">
                              {formatDate(mission.created_at)}
                            </div>
                            <div className={`text-sm font-medium ${getPriorityColor(mission.priority)}`}>
                              {mission.priority === 'high' ? '高优先级' :
                               mission.priority === 'medium' ? '中优先级' : '低优先级'}
                            </div>
                          </div>
                        </div>
                        <div className="flex-shrink-0">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(mission.status)}`}>
                            {mission.status === 'pending' ? '待执行' :
                             mission.status === 'running' ? '执行中' :
                             mission.status === 'completed' ? '已完成' : '失败'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-5 h-5 text-gray-400 flex-shrink-0" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Mission Detail Modal */}
      {selectedMission && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">任务详情</h2>
                <button
                  onClick={() => setSelectedMission(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">标题</label>
                  <p className="text-lg font-medium text-gray-900 mt-1">{selectedMission.title}</p>
                </div>
                {selectedMission.description && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">描述</label>
                    <p className="text-gray-900 mt-1">{selectedMission.description}</p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">状态</label>
                    <p className="text-gray-900 mt-1 capitalize">{selectedMission.status}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">优先级</label>
                    <p className="text-gray-900 mt-1 capitalize">{selectedMission.priority}</p>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">创建时间</label>
                  <p className="text-gray-900 mt-1">
                    {new Date(selectedMission.created_at).toLocaleString('zh-CN')}
                  </p>
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="mt-6 flex gap-3">
                {selectedMission.status === 'pending' && (
                  <button
                    onClick={() => handleStatusChange(selectedMission.id, 'running')}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
                  >
                    <Play className="w-4 h-4" />
                    开始执行
                  </button>
                )}
                {selectedMission.status === 'running' && (
                  <button
                    onClick={() => handleStatusChange(selectedMission.id, 'completed')}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                  >
                    <CheckCircle className="w-4 h-4" />
                    标记完成
                  </button>
                )}
                {selectedMission.status === 'failed' && (
                  <button
                    onClick={() => handleStatusChange(selectedMission.id, 'pending')}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-md hover:bg-yellow-700"
                  >
                    <RefreshCw className="w-4 h-4" />
                    重试
                  </button>
                )}
                <button
                  onClick={() => setSelectedMission(null)}
                  className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300"
                >
                  关闭
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// AI超新星 - Dashboard 页面（带图表）

'use client'

import { useEffect, useState } from 'react'
import { 
  RefreshCw, 
  Zap,
  Users,
  Target,
  AlertTriangle,
  TrendingUp,
  Activity
} from 'lucide-react'
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts'

// 图表颜色
const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899']

interface DashboardData {
  agents: { online: number; total: number }
  tasks: { total: number; pending: number; running: number; completed: number; failed: number }
  triggers: { active: number; total: number }
  recentHeartbeats: any[]
  agentStats: any[]
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchDashboard = async (showRefreshLoader = false) => {
    if (showRefreshLoader) setRefreshing(true)
    else setLoading(true)

    try {
      const response = await fetch('/api/dashboard/stats')
      const result = await response.json()
      setData(result)
    } catch (error) {
      console.error('Failed to fetch dashboard:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchDashboard()
    // 每 30 秒自动刷新
    const interval = setInterval(() => fetchDashboard(), 30000)
    return () => clearInterval(interval)
  }, [])

  const triggerHeartbeat = async () => {
    try {
      await fetch('/api/ops/heartbeat', { method: 'POST' })
      fetchDashboard(true)
    } catch (error) {
      console.error('Failed to trigger heartbeat:', error)
    }
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">加载中...</p>
        </div>
      </div>
    )
  }

  // 准备图表数据
  const taskPieData = [
    { name: '已完成', value: data.tasks.completed, color: '#10B981' },
    { name: '执行中', value: data.tasks.running, color: '#3B82F6' },
    { name: '待执行', value: data.tasks.pending, color: '#F59E0B' },
    { name: '失败', value: data.tasks.failed, color: '#EF4444' }
  ].filter(item => item.value > 0)

  const agentBarData = data.agentStats.map(agent => ({
    name: agent.name,
    任务数: agent.taskCount,
    成功率: agent.successRate
  }))

  const heartbeatLineData = data.recentHeartbeats.map((hb, index) => ({
    name: hb.time,
    触发器: parseInt(hb.triggers.split('/')[0]),
    反应: parseInt(hb.reactions.split('/')[0]),
    学习: hb.learning
  }))

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Activity className="w-7 h-7 text-blue-600" />
                AI超新星
              </h1>
              <p className="text-sm text-gray-500">自主AI公司运营系统</p>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                在线
              </div>
              <button
                onClick={() => fetchDashboard(true)}
                disabled={refreshing}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                {refreshing ? '刷新中...' : '刷新'}
              </button>
              <button
                onClick={triggerHeartbeat}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
              >
                <Zap className="w-4 h-4" />
                触发心跳
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">系统状态</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">运行中</p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Activity className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">在线 Agent</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {data.agents.online}/{data.agents.total}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">活跃触发器</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {data.triggers.active}/{data.triggers.total}
                </p>
              </div>
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <Target className="w-6 h-6 text-purple-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500">任务失败</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {data.tasks.failed}
                </p>
              </div>
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Agent Performance Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              Agent 性能统计
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={agentBarData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="任务数" fill="#3B82F6" />
                <Bar dataKey="成功率" fill="#10B981" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Task Status Pie Chart */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-purple-600" />
              任务状态分布
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={taskPieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {taskPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Heartbeat History Chart */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5 text-green-600" />
            心跳历史记录
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={heartbeatLineData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="触发器" stroke="#3B82F6" strokeWidth={2} />
              <Line type="monotone" dataKey="反应" stroke="#10B981" strokeWidth={2} />
              <Line type="monotone" dataKey="学习" stroke="#F59E0B" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Agent Stats Grid */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Agent 详情</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.agentStats.map((agent, index) => (
              <div key={agent.id} className="border rounded-lg p-4 hover:shadow-md transition">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900">{agent.name}</h4>
                  <span className="text-sm text-gray-500">{agent.role}</span>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">任务数</span>
                    <span className="font-medium">{agent.taskCount}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">成功数</span>
                    <span className="font-medium">{agent.successCount}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-green-600 h-2 rounded-full" 
                      style={{ width: `${agent.successRate}%` }}
                    ></div>
                  </div>
                  <div className="text-right text-sm text-gray-600">
                    成功率: {agent.successRate}%
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}

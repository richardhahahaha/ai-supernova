'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { 
  Building2, 
  Users, 
  Workflow, 
  BookOpen,
  Activity,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Users2,
  Settings2,
  GitBranch
} from 'lucide-react'
import Navigation from '../../components/Navigation'

interface CompanyOverview {
  organization: any
  agents: {
    all: any[]
    stats: any
    byDepartment: any
  }
  workflows: any[]
  summary: any
}

export default function CompanyPage() {
  const router = useRouter()
  const [overview, setOverview] = useState<CompanyOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchOverview()
  }, [])

  const fetchOverview = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/company/overview')
      const data = await response.json()
      
      if (response.ok) {
        setOverview(data)
      } else {
        setError(data.error || 'Failed to load company overview')
      }
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'text-green-600'
      case 'busy': return 'text-yellow-600'
      case 'error': return 'text-red-600'
      default: return 'text-gray-600'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online': return <CheckCircle className="w-4 h-4 text-green-600" />
      case 'busy': return <Clock className="w-4 h-4 text-yellow-600" />
      case 'error': return <AlertCircle className="w-4 h-4 text-red-600" />
      default: return <Activity className="w-4 h-4 text-gray-600" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Navigation />
        <div className="flex items-center justify-center h-96">
          <div className="text-gray-500 dark:text-gray-400">加载中...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
            <p className="text-red-800 dark:text-red-200">错误: {error}</p>
            <button
              onClick={fetchOverview}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              重试
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!overview) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <Navigation />
        <div className="flex items-center justify-center h-96">
          <div className="text-gray-500 dark:text-gray-400">暂无数据</div>
        </div>
      </div>
    )
  }

  const departments = [
    { key: 'management', name: '管理层', icon: Building2, color: 'blue' },
    { key: 'product', name: '产品团队', icon: Users, color: 'purple' },
    { key: 'tech', name: '技术团队', icon: Activity, color: 'green' },
    { key: 'operations', name: '运营团队', icon: TrendingUp, color: 'orange' }
  ]

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            AI超新星软件公司
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            自主运行的AI软件公司 - 13个角色协作开发
          </p>
        </div>

        {/* Sub Navigation */}
        <div className="flex gap-2 mb-8 flex-wrap">
          <button
            onClick={() => router.push('/company')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            <Building2 className="w-4 h-4" />
            概览
          </button>
          <button
            onClick={() => router.push('/company/agents')}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <Users2 className="w-4 h-4" />
            智能体
          </button>
          <button
            onClick={() => router.push('/company/roles')}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <Settings2 className="w-4 h-4" />
            角色
          </button>
          <button
            onClick={() => router.push('/company/workflows')}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <GitBranch className="w-4 h-4" />
            工作流程
          </button>
          <button
            onClick={() => router.push('/company/submit')}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <TrendingUp className="w-4 h-4" />
            提交需求
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">角色总数</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {overview.summary.totalRoles}
                </p>
              </div>
              <Users className="w-8 h-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">智能体</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {overview.agents.stats.total}
                </p>
                <p className="text-xs text-green-600 mt-1">
                  {overview.agents.stats.online} 在线
                </p>
              </div>
              <Activity className="w-8 h-8 text-green-600" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">工作流程</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {overview.summary.totalWorkflows}
                </p>
              </div>
              <Workflow className="w-8 h-8 text-purple-600" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">知识库</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {overview.summary.totalKnowledge}
                </p>
              </div>
              <BookOpen className="w-8 h-8 text-orange-600" />
            </div>
          </div>
        </div>

        {/* Organization Structure */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {departments.map((dept) => {
            const Icon = dept.icon
            const deptRoles = overview.organization[dept.key]?.roles || []
            const deptAgents = overview.agents.byDepartment[dept.key] || []

            return (
              <div key={dept.key} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Icon className={`w-6 h-6 text-${dept.color}-600`} />
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                    {dept.name}
                  </h2>
                </div>

                {/* Roles */}
                <div className="space-y-2 mb-4">
                  <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    角色 ({deptRoles.length})
                  </h3>
                  {deptRoles.map((role: any) => (
                    <div key={role.role_id} className="text-sm text-gray-600 dark:text-gray-400">
                      • {role.name} ({role.role_id})
                    </div>
                  ))}
                </div>

                {/* Agents */}
                {deptAgents.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300">
                      智能体 ({deptAgents.length})
                    </h3>
                    {deptAgents.slice(0, 3).map((agent: any) => (
                      <div key={agent.id} className="flex items-center gap-2 text-sm">
                        {getStatusIcon(agent.status)}
                        <span className={getStatusColor(agent.status)}>
                          {agent.agent_name}
                        </span>
                      </div>
                    ))}
                    {deptAgents.length > 3 && (
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        还有 {deptAgents.length - 3} 个智能体...
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Agent Status */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-4">
            智能体状态
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {overview.agents.all.map((agent: any) => (
              <div key={agent.id} className="border dark:border-gray-700 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium text-gray-900 dark:text-white">
                    {agent.agent_name}
                  </h3>
                  {getStatusIcon(agent.status)}
                </div>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {agent.company_roles?.name}
                </p>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    性能: {((agent.performance_score || 0) * 100).toFixed(0)}%
                  </span>
                  <span className={`text-xs ${getStatusColor(agent.status)}`}>
                    {agent.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Instructions if no data */}
        {overview.summary.totalRoles === 0 && (
          <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-200 mb-2">
              开始设置
            </h3>
            <p className="text-blue-800 dark:text-blue-300 mb-4">
              数据库尚未初始化。请按照以下步骤设置您的AI软件公司：
            </p>
            <ol className="list-decimal list-inside space-y-2 text-blue-800 dark:text-blue-300">
              <li>打开 Supabase SQL 编辑器</li>
              <li>复制 database/init-company-tables.sql 的内容</li>
              <li>执行 SQL 脚本</li>
              <li>刷新此页面</li>
            </ol>
          </div>
        )}
      </div>
    </div>
  )
}

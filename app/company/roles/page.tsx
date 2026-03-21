'use client'

import { useEffect, useState } from 'react'
import { 
  Building2, 
  Users, 
  Activity, 
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Users2,
  Settings2,
  GitBranch
} from 'lucide-react'
import Navigation from '../../../components/Navigation'
import { useRouter } from 'next/navigation'

interface Role {
  id: string
  role_id: string
  name: string
  department: string
  level: number
  description: string
  responsibilities: string[]
  skills: string[]
  communication_style: string
  escalation_rules: string[]
  created_at: string
}

export default function RolesPage() {
  const router = useRouter()
  const [roles, setRoles] = useState<Role[]>([])
  const [groupedRoles, setGroupedRoles] = useState<Record<string, Role[]>>({})
  const [loading, setLoading] = useState(true)
  const [expandedRole, setExpandedRole] = useState<string | null>(null)

  useEffect(() => {
    loadRoles()
  }, [])

  const loadRoles = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/company/roles')
      const data = await response.json()
      
      if (response.ok) {
        setRoles(data.roles || [])
        setGroupedRoles(data.grouped || {})
      }
    } catch (err) {
      console.error('Failed to load roles:', err)
    } finally {
      setLoading(false)
    }
  }

  const getDepartmentInfo = (dept: string) => {
    switch (dept) {
      case 'management': 
        return { name: '管理层', icon: Building2, color: 'blue', desc: '战略决策与资源分配' }
      case 'product': 
        return { name: '产品团队', icon: Users, color: 'purple', desc: '需求分析与产品设计' }
      case 'tech': 
        return { name: '技术团队', icon: Activity, color: 'green', desc: '开发实现与质量保障' }
      case 'operations': 
        return { name: '运营团队', icon: TrendingUp, color: 'orange', desc: '数据洞察与用户支持' }
      default:
        return { name: dept, icon: Users, color: 'gray', desc: '' }
    }
  }

  const getLevelBadge = (level: number) => {
    switch (level) {
      case 1: return { label: '决策层', class: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400' }
      case 2: return { label: '管理层', class: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400' }
      case 3: return { label: '执行层', class: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400' }
      default: return { label: `Level ${level}`, class: 'bg-gray-100 text-gray-800' }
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

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            角色配置
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            AI软件公司的13个核心角色
          </p>
        </div>

        {/* Sub Navigation */}
        <div className="flex gap-2 mb-8 flex-wrap">
          <button
            onClick={() => router.push('/company')}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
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
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg"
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
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {Object.entries(groupedRoles).map(([dept, roles]) => {
            const info = getDepartmentInfo(dept)
            const Icon = info.icon
            return (
              <div key={dept} className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
                <div className="flex items-center gap-3">
                  <Icon className={`w-8 h-8 text-${info.color}-600`} />
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{info.name}</p>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {roles.length}
                    </p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Roles by Department */}
        {Object.entries(groupedRoles).map(([dept, deptRoles]) => {
          const info = getDepartmentInfo(dept)
          const Icon = info.icon

          return (
            <div key={dept} className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <Icon className={`w-6 h-6 text-${info.color}-600`} />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                  {info.name}
                </h2>
                <span className="text-sm text-gray-500 dark:text-gray-400">
                  {info.desc}
                </span>
              </div>

              <div className="space-y-4">
                {deptRoles.map((role) => {
                  const levelBadge = getLevelBadge(role.level)
                  const isExpanded = expandedRole === role.role_id

                  return (
                    <div 
                      key={role.role_id} 
                      className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden"
                    >
                      {/* Role Header */}
                      <div 
                        className="p-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50"
                        onClick={() => setExpandedRole(isExpanded ? null : role.role_id)}
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-1">
                              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                                {role.name}
                              </h3>
                              <span className={`px-2 py-0.5 rounded text-xs font-medium ${levelBadge.class}`}>
                                {levelBadge.label}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {role.description}
                            </p>
                          </div>
                          {isExpanded 
                            ? <ChevronUp className="w-5 h-5 text-gray-400" />
                            : <ChevronDown className="w-5 h-5 text-gray-400" />
                          }
                        </div>
                      </div>

                      {/* Role Details */}
                      {isExpanded && (
                        <div className="border-t dark:border-gray-700 p-4 space-y-4">
                          {/* Responsibilities */}
                          <div>
                            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              职责
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {role.responsibilities?.map((resp, i) => (
                                <span 
                                  key={i}
                                  className="px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 text-sm rounded-full"
                                >
                                  {resp}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Skills */}
                          <div>
                            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              技能
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {role.skills?.map((skill, i) => (
                                <span 
                                  key={i}
                                  className="px-3 py-1 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300 text-sm rounded-full"
                                >
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>

                          {/* Communication Style */}
                          <div>
                            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                              沟通风格
                            </h4>
                            <p className="text-sm text-gray-600 dark:text-gray-400">
                              {role.communication_style}
                            </p>
                          </div>

                          {/* Escalation Rules */}
                          {role.escalation_rules && role.escalation_rules.length > 0 && (
                            <div>
                              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                升级规则（需上报CEO）
                              </h4>
                              <ul className="list-disc list-inside text-sm text-gray-600 dark:text-gray-400 space-y-1">
                                {role.escalation_rules.map((rule, i) => (
                                  <li key={i}>{rule}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {/* Metadata */}
                          <div className="pt-4 border-t dark:border-gray-700 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                            <span>角色ID: {role.role_id}</span>
                            <span>创建时间: {new Date(role.created_at).toLocaleDateString('zh-CN')}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}

        {/* Role Hierarchy Info */}
        <div className="mt-8 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-blue-900 dark:text-blue-200 mb-4">
            角色层级说明
          </h3>
          <div className="space-y-3 text-blue-800 dark:text-blue-300">
            <div className="flex items-start gap-3">
              <span className="px-2 py-0.5 bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300 text-xs rounded">
                决策层
              </span>
              <span>CEO、CTO、CPO - 负责战略决策、资源分配、重大技术选型</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="px-2 py-0.5 bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300 text-xs rounded">
                管理层
              </span>
              <span>PM、UX、UI、Tech Lead - 负责团队管理、方案设计、技术指导</span>
            </div>
            <div className="flex items-start gap-3">
              <span className="px-2 py-0.5 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs rounded">
                执行层
              </span>
              <span>Backend、Frontend、QA、DevOps、Analyst、Support - 负责具体任务执行</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

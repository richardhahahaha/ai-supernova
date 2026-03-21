'use client'

import { useEffect, useState } from 'react'
import { 
  Plus, 
  Edit, 
  Trash2, 
  Power, 
  PowerOff,
  Activity,
  CheckCircle,
  Clock,
  AlertCircle,
  X,
  Building2,
  Users2,
  Settings2,
  GitBranch
} from 'lucide-react'
import Navigation from '../../../components/Navigation'
import { useRouter } from 'next/navigation'

interface Agent {
  id: string
  agent_id: string
  agent_name: string
  role_id: string
  status: string
  capabilities: string[]
  performance_score: number
  current_task: string | null
  last_heartbeat: string | null
  created_at: string
  company_roles?: {
    name: string
    department: string
  }
}

interface Role {
  role_id: string
  name: string
  department: string
  level: number
}

export default function AgentsPage() {
  const router = useRouter()
  const [agents, setAgents] = useState<Agent[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null)
  const [formData, setFormData] = useState({
    agent_name: '',
    role_id: '',
    capabilities: '',
    system_prompt: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [agentsRes, rolesRes] = await Promise.all([
        fetch('/api/company/agents'),
        fetch('/api/company/roles')
      ])
      
      const agentsData = await agentsRes.json()
      const rolesData = await rolesRes.json()
      
      if (agentsRes.ok) setAgents(agentsData.agents || [])
      if (rolesRes.ok) setRoles(rolesData.roles || [])
    } catch (err) {
      console.error('Failed to load data:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingAgent(null)
    setFormData({
      agent_name: '',
      role_id: '',
      capabilities: '',
      system_prompt: ''
    })
    setShowModal(true)
  }

  const handleEdit = (agent: Agent) => {
    setEditingAgent(agent)
    setFormData({
      agent_name: agent.agent_name,
      role_id: agent.role_id,
      capabilities: (agent.capabilities || []).join(', '),
      system_prompt: ''
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const payload = {
      agent_name: formData.agent_name,
      role_id: formData.role_id,
      capabilities: formData.capabilities.split(',').map(c => c.trim()).filter(Boolean),
      system_prompt: formData.system_prompt
    }

    try {
      const url = editingAgent 
        ? `/api/company/agents?id=${editingAgent.id}`
        : '/api/company/agents'
      
      const method = editingAgent ? 'PATCH' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (response.ok) {
        setShowModal(false)
        loadData()
      } else {
        const data = await response.json()
        alert(data.error || '操作失败')
      }
    } catch (err) {
      console.error('Submit error:', err)
      alert('操作失败')
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('确定要删除这个智能体吗？')) return
    
    try {
      const response = await fetch(`/api/company/agents?id=${id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        loadData()
      }
    } catch (err) {
      console.error('Delete error:', err)
    }
  }

  const handleToggleStatus = async (agent: Agent) => {
    const newStatus = agent.status === 'online' ? 'offline' : 'online'
    
    try {
      const response = await fetch(`/api/company/agents?id=${agent.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      })

      if (response.ok) {
        loadData()
      }
    } catch (err) {
      console.error('Toggle error:', err)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online': return <CheckCircle className="w-4 h-4 text-green-600" />
      case 'busy': return <Clock className="w-4 h-4 text-yellow-600" />
      case 'offline': return <PowerOff className="w-4 h-4 text-gray-400" />
      case 'error': return <AlertCircle className="w-4 h-4 text-red-600" />
      default: return <Activity className="w-4 h-4 text-gray-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
      case 'busy': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
      case 'offline': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-400'
      case 'error': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      default: return 'bg-gray-100 text-gray-800'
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
            智能体管理
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            创建和管理AI团队成员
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
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg"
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
        </div>

        {/* Create Button */}
        <div className="flex justify-end mb-6">
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            创建智能体
          </button>
        </div>

        {/* Agents Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {agents.map((agent) => (
            <div key={agent.id} className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {agent.agent_name}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {agent.company_roles?.name}
                  </p>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(agent.status)}`}>
                  {agent.status}
                </span>
              </div>

              <div className="space-y-3">
                {/* Department */}
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500 dark:text-gray-400">部门:</span>
                  <span className="text-gray-900 dark:text-white">
                    {agent.company_roles?.department}
                  </span>
                </div>

                {/* Performance */}
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500 dark:text-gray-400">性能:</span>
                  <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-blue-600 rounded-full"
                      style={{ width: `${(agent.performance_score || 0) * 100}%` }}
                    />
                  </div>
                  <span className="text-gray-900 dark:text-white">
                    {((agent.performance_score || 0) * 100).toFixed(0)}%
                  </span>
                </div>

                {/* Current Task */}
                {agent.current_task && (
                  <div className="text-sm">
                    <span className="text-gray-500 dark:text-gray-400">当前任务: </span>
                    <span className="text-gray-900 dark:text-white">{agent.current_task}</span>
                  </div>
                )}

                {/* Capabilities */}
                {agent.capabilities && agent.capabilities.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {agent.capabilities.slice(0, 3).map((cap, i) => (
                      <span 
                        key={i}
                        className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs rounded text-gray-700 dark:text-gray-300"
                      >
                        {cap}
                      </span>
                    ))}
                    {agent.capabilities.length > 3 && (
                      <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-xs rounded text-gray-500">
                        +{agent.capabilities.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2 mt-4 pt-4 border-t dark:border-gray-700">
                <button
                  onClick={() => handleToggleStatus(agent)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                  title={agent.status === 'online' ? '下线' : '上线'}
                >
                  {agent.status === 'online' 
                    ? <PowerOff className="w-4 h-4 text-gray-600" />
                    : <Power className="w-4 h-4 text-green-600" />
                  }
                </button>
                <button
                  onClick={() => handleEdit(agent)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                >
                  <Edit className="w-4 h-4 text-gray-600" />
                </button>
                <button
                  onClick={() => handleDelete(agent.id)}
                  className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                >
                  <Trash2 className="w-4 h-4 text-red-600" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {agents.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 dark:text-gray-400">
              还没有智能体，点击"创建智能体"开始
            </p>
          </div>
        )}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full">
            <div className="flex items-center justify-between p-4 border-b dark:border-gray-700">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                {editingAgent ? '编辑智能体' : '创建智能体'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  智能体名称 *
                </label>
                <input
                  type="text"
                  required
                  value={formData.agent_name}
                  onChange={(e) => setFormData({ ...formData, agent_name: e.target.value })}
                  className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="例如: 产品经理-Alpha"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  角色 *
                </label>
                <select
                  required
                  value={formData.role_id}
                  onChange={(e) => setFormData({ ...formData, role_id: e.target.value })}
                  className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  <option value="">选择角色</option>
                  {roles.map((role) => (
                    <option key={role.role_id} value={role.role_id}>
                      {role.name} ({role.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  能力标签
                </label>
                <input
                  type="text"
                  value={formData.capabilities}
                  onChange={(e) => setFormData({ ...formData, capabilities: e.target.value })}
                  className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="用逗号分隔，例如: 需求分析, 文档编写, 沟通"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  系统提示词
                </label>
                <textarea
                  rows={4}
                  value={formData.system_prompt}
                  onChange={(e) => setFormData({ ...formData, system_prompt: e.target.value })}
                  className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="定义智能体的行为方式和专业能力..."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingAgent ? '保存' : '创建'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

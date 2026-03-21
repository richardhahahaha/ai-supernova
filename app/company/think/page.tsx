'use client'

import { useEffect, useState } from 'react'
import { 
  Brain, 
  Send, 
  Loader2, 
  Building2,
  Users2,
  Settings2,
  GitBranch
} from 'lucide-react'
import Navigation from '../../../components/Navigation'
import { useRouter } from 'next/navigation'

interface Agent {
  id: string
  agent_name: string
  role_id: string
  company_roles: {
    name: string
    department: string
    level: number
  }
}

interface Thought {
  agent: string
  role: string
  thought: string
  timestamp: string
}

export default function AgentThinkPage() {
  const router = useRouter()
  const [agents, setAgents] = useState<Agent[]>([])
  const [selectedAgent, setSelectedAgent] = useState<string>('')
  const [task, setTask] = useState('')
  const [context, setContext] = useState('')
  const [loading, setLoading] = useState(false)
  const [thoughts, setThoughts] = useState<Thought[]>([])

  useEffect(() => {
    loadAgents()
  }, [])

  const loadAgents = async () => {
    try {
      const response = await fetch('/api/company/agents')
      const data = await response.json()
      
      if (response.ok) {
        setAgents(data.agents || [])
        if (data.agents?.length > 0) {
          setSelectedAgent(data.agents[0].id)
        }
      }
    } catch (err) {
      console.error('Load agents error:', err)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!selectedAgent || !task) return
    
    setLoading(true)
    
    try {
      const response = await fetch('/api/company/agents/think', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: selectedAgent,
          task,
          context
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        setThoughts([
          {
            agent: data.agent,
            role: data.role,
            thought: data.thought,
            timestamp: data.timestamp
          },
          ...thoughts
        ])
        setTask('')
        setContext('')
      } else {
        alert(data.error || '思考失败')
      }
    } catch (err) {
      console.error('Submit error:', err)
      alert('请求失败')
    } finally {
      setLoading(false)
    }
  }

  const selectedAgentInfo = agents.find(a => a.id === selectedAgent)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-3">
            <Brain className="w-8 h-8 text-purple-600" />
            智能体思考
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            让AI智能体真正"思考"并解决问题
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
            onClick={() => router.push('/company/think')}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg"
          >
            <Brain className="w-4 h-4" />
            思考
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Panel */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              提交任务
            </h2>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Agent Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  选择智能体
                </label>
                <select
                  value={selectedAgent}
                  onChange={(e) => setSelectedAgent(e.target.value)}
                  className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                >
                  {agents.map((agent) => (
                    <option key={agent.id} value={agent.id}>
                      {agent.agent_name} - {agent.company_roles.name}
                    </option>
                  ))}
                </select>
                
                {selectedAgentInfo && (
                  <div className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                    部门: {selectedAgentInfo.company_roles.department} | 
                    层级: {selectedAgentInfo.company_roles.level === 1 ? '决策层' : 
                           selectedAgentInfo.company_roles.level === 2 ? '管理层' : '执行层'}
                  </div>
                )}
              </div>

              {/* Task */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  任务描述 *
                </label>
                <textarea
                  required
                  rows={4}
                  value={task}
                  onChange={(e) => setTask(e.target.value)}
                  className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="描述你希望智能体完成的任务..."
                />
              </div>

              {/* Context */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  上下文信息（可选）
                </label>
                <textarea
                  rows={3}
                  value={context}
                  onChange={(e) => setContext(e.target.value)}
                  className="w-full px-3 py-2 border dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  placeholder="提供额外的背景信息..."
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading || !selectedAgent || !task}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    思考中...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    开始思考
                  </>
                )}
              </button>
            </form>

            {/* Quick Tasks */}
            <div className="mt-6 pt-6 border-t dark:border-gray-700">
              <h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                快速任务示例
              </h3>
              <div className="space-y-2">
                <button
                  onClick={() => setTask('分析用户登录功能的技术方案，包括前后端实现和数据库设计')}
                  className="block w-full text-left px-3 py-2 text-sm bg-gray-50 dark:bg-gray-700 rounded hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  💡 分析用户登录功能技术方案
                </button>
                <button
                  onClick={() => setTask('评估是否应该使用GraphQL替代REST API，给出你的建议')}
                  className="block w-full text-left px-3 py-2 text-sm bg-gray-50 dark:bg-gray-700 rounded hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  🔍 评估GraphQL vs REST API
                </button>
                <button
                  onClick={() => setTask('设计一个完整的用户权限管理系统，包括角色、权限、资源三个维度')}
                  className="block w-full text-left px-3 py-2 text-sm bg-gray-50 dark:bg-gray-700 rounded hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300"
                >
                  🎯 设计用户权限管理系统
                </button>
              </div>
            </div>
          </div>

          {/* Output Panel */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              思考结果
            </h2>
            
            {thoughts.length === 0 ? (
              <div className="text-center py-12 text-gray-500 dark:text-gray-400">
                <Brain className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>还没有思考记录</p>
                <p className="text-sm mt-1">提交任务后，智能体的思考会显示在这里</p>
              </div>
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-y-auto">
                {thoughts.map((thought, index) => (
                  <div 
                    key={index}
                    className="border dark:border-gray-700 rounded-lg p-4"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <span className="font-medium text-gray-900 dark:text-white">
                          {thought.agent}
                        </span>
                        <span className="text-sm text-gray-500 dark:text-gray-400 ml-2">
                          ({thought.role})
                        </span>
                      </div>
                      <span className="text-xs text-gray-400 dark:text-gray-500">
                        {new Date(thought.timestamp).toLocaleTimeString('zh-CN')}
                      </span>
                    </div>
                    <div className="prose dark:prose-invert prose-sm max-w-none">
                      <pre className="whitespace-pre-wrap text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 p-3 rounded">
                        {thought.thought}
                      </pre>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Info Card */}
        <div className="mt-8 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-purple-900 dark:text-purple-200 mb-4">
            🧠 关于智能体思考
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-purple-800 dark:text-purple-300 text-sm">
            <div>
              <h4 className="font-medium mb-2">工作原理</h4>
              <ul className="space-y-1">
                <li>• 每个智能体都有专属的系统提示词</li>
                <li>• 基于角色职责和能力进行思考</li>
                <li>• 使用Claude 3.5 Sonnet模型</li>
                <li>• 思考结果会保存到数据库</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">使用场景</h4>
              <ul className="space-y-1">
                <li>• 技术方案分析和评估</li>
                <li>• 项目规划和决策</li>
                <li>• 问题诊断和解决</li>
                <li>• 创意设计和优化</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

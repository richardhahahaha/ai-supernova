'use client'

import { useEffect, useState } from 'react'
import { 
  Workflow, 
  GitBranch, 
  CheckCircle, 
  Clock, 
  ArrowRight,
  ChevronRight,
  Building2,
  Users2,
  Settings2
} from 'lucide-react'
import Navigation from '../../../components/Navigation'
import { useRouter } from 'next/navigation'

interface Workflow {
  id: string
  workflow_id: string
  name: string
  description: string
  trigger_type: string
  trigger_config: any
  steps: any[]
  is_active: boolean
  created_at: string
}

interface DecisionFlow {
  id: string
  flow_id: string
  name: string
  description: string
  trigger_role: string
  decision_type: string
  approval_rules: any
  is_active: boolean
  created_at: string
}

export default function WorkflowsPage() {
  const router = useRouter()
  const [workflows, setWorkflows] = useState<Workflow[]>([])
  const [decisionFlows, setDecisionFlows] = useState<DecisionFlow[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'workflows' | 'decisions'>('workflows')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      // Note: 实际API需要创建
      // const wfRes = await fetch('/api/company/workflows')
      // const dfRes = await fetch('/api/company/decision-flows')
      
      // 暂时使用示例数据
      setWorkflows([
        {
          id: '1',
          workflow_id: 'product-development',
          name: '产品开发流程',
          description: '从需求分析到产品上线的完整流程',
          trigger_type: 'manual',
          trigger_config: {},
          steps: [
            { name: '需求分析', role: 'pm', action: 'analyze_requirements', duration: '2h' },
            { name: '原型设计', role: 'ux', action: 'design_prototype', duration: '4h' },
            { name: 'UI设计', role: 'ui', action: 'design_ui', duration: '4h' },
            { name: '技术评审', role: 'tech_lead', action: 'review_tech', duration: '1h' },
            { name: '开发实现', role: 'backend', action: 'implement', duration: '8h' },
            { name: '质量测试', role: 'qa', action: 'test', duration: '4h' },
            { name: '部署上线', role: 'devops', action: 'deploy', duration: '1h' }
          ],
          is_active: true,
          created_at: '2026-03-11T00:00:00Z'
        },
        {
          id: '2',
          workflow_id: 'bug-fix',
          name: 'Bug修复流程',
          description: '从Bug报告到验证修复的流程',
          trigger_type: 'webhook',
          trigger_config: { event: 'bug_reported' },
          steps: [
            { name: '问题分类', role: 'support', action: 'classify_issue', duration: '0.5h' },
            { name: '问题分配', role: 'tech_lead', action: 'assign_issue', duration: '0.5h' },
            { name: '问题修复', role: 'backend', action: 'fix_bug', duration: '2h' },
            { name: '测试验证', role: 'qa', action: 'verify_fix', duration: '1h' },
            { name: '部署热修', role: 'devops', action: 'hotfix_deploy', duration: '0.5h' }
          ],
          is_active: true,
          created_at: '2026-03-11T00:00:00Z'
        },
        {
          id: '3',
          workflow_id: 'tech-decision',
          name: '技术决策流程',
          description: '重大技术选型的决策流程',
          trigger_type: 'manual',
          trigger_config: {},
          steps: [
            { name: '方案设计', role: 'tech_lead', action: 'design_solution', duration: '4h' },
            { name: '技术评审', role: 'cto', action: 'review_solution', duration: '2h' },
            { name: '团队讨论', role: 'tech_lead', action: 'team_discussion', duration: '1h' },
            { name: '最终决策', role: 'cto', action: 'make_decision', duration: '1h' },
            { name: '文档沉淀', role: 'tech_lead', action: 'document', duration: '2h' }
          ],
          is_active: true,
          created_at: '2026-03-11T00:00:00Z'
        }
      ])

      setDecisionFlows([
        {
          id: '1',
          flow_id: 'budget-approval',
          name: '预算审批',
          description: '超过20%预算变更的审批流程',
          trigger_role: 'ceo',
          decision_type: 'approval',
          approval_rules: { threshold: '20%', approver: 'ceo' },
          is_active: true,
          created_at: '2026-03-11T00:00:00Z'
        },
        {
          id: '2',
          flow_id: 'tech-choice',
          name: '技术选型',
          description: '重大技术选型决策',
          trigger_role: 'cto',
          decision_type: 'consensus',
          approval_rules: { quorum: 3, roles: ['cto', 'tech_lead'] },
          is_active: true,
          created_at: '2026-03-11T00:00:00Z'
        },
        {
          id: '3',
          flow_id: 'feature-scope',
          name: '功能范围',
          description: '重大功能变更的决策',
          trigger_role: 'cpo',
          decision_type: 'approval',
          approval_rules: { threshold: '重大变更', approver: 'cpo' },
          is_active: true,
          created_at: '2026-03-11T00:00:00Z'
        },
        {
          id: '4',
          flow_id: 'security-issue',
          name: '安全问题',
          description: '安全相关问题的处理',
          trigger_role: 'cto',
          decision_type: 'immediate',
          approval_rules: { priority: 'critical' },
          is_active: true,
          created_at: '2026-03-11T00:00:00Z'
        }
      ])
    } catch (err) {
      console.error('Failed to load data:', err)
    } finally {
      setLoading(false)
    }
  }

  const getTriggerTypeLabel = (type: string) => {
    switch (type) {
      case 'manual': return { label: '手动触发', class: 'bg-blue-100 text-blue-800' }
      case 'webhook': return { label: '自动触发', class: 'bg-green-100 text-green-800' }
      case 'schedule': return { label: '定时触发', class: 'bg-purple-100 text-purple-800' }
      default: return { label: type, class: 'bg-gray-100 text-gray-800' }
    }
  }

  const getDecisionTypeLabel = (type: string) => {
    switch (type) {
      case 'approval': return { label: '审批制', icon: CheckCircle, class: 'text-green-600' }
      case 'consensus': return { label: '共识制', icon: Workflow, class: 'text-blue-600' }
      case 'immediate': return { label: '立即执行', icon: Clock, class: 'text-red-600' }
      default: return { label: type, icon: GitBranch, class: 'text-gray-600' }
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
            工作流程
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            AI软件公司的自动化工作流程和决策机制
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
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg"
          >
            <GitBranch className="w-4 h-4" />
            工作流程
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setActiveTab('workflows')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'workflows'
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
          >
            工作流程 ({workflows.length})
          </button>
          <button
            onClick={() => setActiveTab('decisions')}
            className={`px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === 'decisions'
                ? 'bg-blue-600 text-white'
                : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
          >
            决策流程 ({decisionFlows.length})
          </button>
        </div>

        {/* Workflows Tab */}
        {activeTab === 'workflows' && (
          <div className="space-y-6">
            {workflows.map((workflow) => {
              const triggerInfo = getTriggerTypeLabel(workflow.trigger_type)
              
              return (
                <div 
                  key={workflow.id} 
                  className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden"
                >
                  {/* Workflow Header */}
                  <div className="p-6 border-b dark:border-gray-700">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900 dark:text-white">
                          {workflow.name}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                          {workflow.description}
                        </p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${triggerInfo.class}`}>
                        {triggerInfo.label}
                      </span>
                    </div>
                  </div>

                  {/* Workflow Steps */}
                  <div className="p-6">
                    <div className="flex items-center overflow-x-auto pb-4">
                      {workflow.steps.map((step, index) => (
                        <div key={index} className="flex items-center flex-shrink-0">
                          <div className="flex flex-col items-center">
                            <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center mb-2">
                              <span className="text-blue-600 dark:text-blue-400 font-semibold">
                                {index + 1}
                              </span>
                            </div>
                            <div className="text-center max-w-[120px]">
                              <p className="text-sm font-medium text-gray-900 dark:text-white">
                                {step.name}
                              </p>
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {step.role}
                              </p>
                              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                {step.duration}
                              </p>
                            </div>
                          </div>
                          {index < workflow.steps.length - 1 && (
                            <ChevronRight className="w-6 h-6 text-gray-300 dark:text-gray-600 mx-4" />
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Workflow Footer */}
                  <div className="px-6 py-4 bg-gray-50 dark:bg-gray-700/50 flex items-center justify-between text-sm">
                    <span className="text-gray-500 dark:text-gray-400">
                      ID: {workflow.workflow_id}
                    </span>
                    <span className={`flex items-center gap-1 ${workflow.is_active ? 'text-green-600' : 'text-gray-400'}`}>
                      {workflow.is_active ? <CheckCircle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                      {workflow.is_active ? '已启用' : '未启用'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Decision Flows Tab */}
        {activeTab === 'decisions' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {decisionFlows.map((flow) => {
              const typeInfo = getDecisionTypeLabel(flow.decision_type)
              const Icon = typeInfo.icon
              
              return (
                <div 
                  key={flow.id} 
                  className="bg-white dark:bg-gray-800 rounded-lg shadow p-6"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                        {flow.name}
                      </h3>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {flow.description}
                      </p>
                    </div>
                    <Icon className={`w-6 h-6 ${typeInfo.class}`} />
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">触发角色</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {flow.trigger_role.toUpperCase()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-500 dark:text-gray-400">决策类型</span>
                      <span className={`font-medium ${typeInfo.class}`}>
                        {typeInfo.label}
                      </span>
                    </div>

                    <div className="pt-3 border-t dark:border-gray-700">
                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-2">
                        审批规则
                      </div>
                      <pre className="text-xs bg-gray-50 dark:bg-gray-700 p-2 rounded overflow-x-auto text-gray-700 dark:text-gray-300">
                        {JSON.stringify(flow.approval_rules, null, 2)}
                      </pre>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t dark:border-gray-700 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>ID: {flow.flow_id}</span>
                    <span className={flow.is_active ? 'text-green-600' : ''}>
                      {flow.is_active ? '已启用' : '未启用'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Info Card */}
        <div className="mt-8 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-purple-900 dark:text-purple-200 mb-4">
            工作流程说明
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-purple-800 dark:text-purple-300 text-sm">
            <div>
              <h4 className="font-medium mb-2">工作流程</h4>
              <ul className="space-y-1">
                <li>• 自动化任务执行路径</li>
                <li>• 明确角色职责分工</li>
                <li>• 支持手动/自动/定时触发</li>
                <li>• 完整的状态跟踪</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-2">决策流程</h4>
              <ul className="space-y-1">
                <li>• 审批制：需指定角色批准</li>
                <li>• 共识制：需要多人达成一致</li>
                <li>• 立即执行：紧急情况快速响应</li>
                <li>• 完整的决策记录追溯</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

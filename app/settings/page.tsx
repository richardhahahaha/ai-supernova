'use client'

import { useEffect, useState } from 'react'
import { 
  Settings as SettingsIcon, 
  Zap, 
  Clock,
  CheckCircle,
  AlertCircle,
  Loader2,
  ToggleLeft,
  ToggleRight,
  Save
} from 'lucide-react'

interface Policy {
  id: string
  key: string
  value: string | number | boolean
  description: string
  category: string
  updated_at: string
}

interface Trigger {
  id: string
  name: string
  description: string
  is_active: boolean
  condition_type: string
  condition_config: any
  action_type: string
  action_config: any
  created_at: string
}

interface Settings {
  policies: Policy[]
  triggers: Trigger[]
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'policies' | 'triggers'>('policies')

  const fetchSettings = async () => {
    try {
      const response = await fetch('/api/settings')
      if (!response.ok) throw new Error('Failed to fetch settings')
      
      const data = await response.json()
      setSettings(data)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error')
      // 使用模拟数据
      setSettings({
        policies: [
          {
            id: '1',
            key: 'mission_timeout_minutes',
            value: 30,
            description: '任务超时时间（分钟）',
            category: 'execution',
            updated_at: new Date().toISOString()
          },
          {
            id: '2',
            key: 'max_concurrent_tasks',
            value: 3,
            description: '最大并发任务数',
            category: 'execution',
            updated_at: new Date().toISOString()
          },
          {
            id: '3',
            key: 'auto_approve_missions',
            value: true,
            description: '自动批准任务',
            category: 'automation',
            updated_at: new Date().toISOString()
          },
          {
            id: '4',
            key: 'learning_enabled',
            value: true,
            description: '启用学习功能',
            category: 'learning',
            updated_at: new Date().toISOString()
          },
          {
            id: '5',
            key: 'tweet_frequency_daily',
            value: 3,
            description: '每日推文频率',
            category: 'content',
            updated_at: new Date().toISOString()
          },
          {
            id: '6',
            key: 'content_quality_threshold',
            value: 0.8,
            description: '内容质量阈值（0-1）',
            category: 'content',
            updated_at: new Date().toISOString()
          }
        ],
        triggers: [
          {
            id: '1',
            name: '推文高互动率',
            description: '当推文互动率超过5%时触发增长分析',
            is_active: true,
            condition_type: 'threshold',
            condition_config: { metric: 'engagement_rate', operator: '>', value: 0.05 },
            action_type: 'create_mission',
            action_config: { agent: 'Sage', mission_type: 'growth_analysis' },
            created_at: new Date(Date.now() - 86400000).toISOString()
          },
          {
            id: '2',
            name: '任务失败诊断',
            description: '当任务失败时触发 Sage 诊断',
            is_active: true,
            condition_type: 'event',
            condition_config: { event: 'mission_failed' },
            action_type: 'create_mission',
            action_config: { agent: 'Sage', mission_type: 'failure_diagnosis' },
            created_at: new Date(Date.now() - 86400000).toISOString()
          },
          {
            id: '3',
            name: '内容发布审查',
            description: '内容发布后触发 Observer 审查',
            is_active: true,
            condition_type: 'event',
            condition_config: { event: 'content_published' },
            action_type: 'create_mission',
            action_config: { agent: 'Observer', mission_type: 'content_review' },
            created_at: new Date(Date.now() - 86400000).toISOString()
          },
          {
            id: '4',
            name: '定期扫描信号',
            description: '每小时扫描外部信号源',
            is_active: true,
            condition_type: 'schedule',
            condition_config: { cron: '0 * * * *' },
            action_type: 'create_mission',
            action_config: { agent: 'Scout', mission_type: 'signal_scan' },
            created_at: new Date(Date.now() - 86400000).toISOString()
          },
          {
            id: '5',
            name: '定期起草推文',
            description: '每6小时起草新推文',
            is_active: true,
            condition_type: 'schedule',
            condition_config: { cron: '0 */6 * * *' },
            action_type: 'create_mission',
            action_config: { agent: 'Quill', mission_type: 'draft_tweet' },
            created_at: new Date(Date.now() - 86400000).toISOString()
          },
          {
            id: '6',
            name: '定期深度研究',
            description: '每天进行一次深度研究',
            is_active: true,
            condition_type: 'schedule',
            condition_config: { cron: '0 9 * * *' },
            action_type: 'create_mission',
            action_config: { agent: 'Sage', mission_type: 'deep_research' },
            created_at: new Date(Date.now() - 86400000).toISOString()
          }
        ]
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const handleToggleTrigger = async (triggerId: string, currentValue: boolean) => {
    setSavingId(triggerId)
    try {
      const response = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'trigger',
          id: triggerId,
          value: !currentValue
        })
      })

      if (response.ok) {
        // 更新本地状态
        setSettings(prev => {
          if (!prev) return prev
          return {
            ...prev,
            triggers: prev.triggers.map(t => 
              t.id === triggerId ? { ...t, is_active: !currentValue } : t
            )
          }
        })
      }
    } catch (error) {
      console.error('Toggle trigger error:', error)
    } finally {
      setSavingId(null)
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'execution':
        return 'bg-blue-100 text-blue-700'
      case 'automation':
        return 'bg-purple-100 text-purple-700'
      case 'learning':
        return 'bg-green-100 text-green-700'
      case 'content':
        return 'bg-yellow-100 text-yellow-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  const getConditionTypeLabel = (type: string) => {
    switch (type) {
      case 'threshold':
        return '阈值触发'
      case 'event':
        return '事件触发'
      case 'schedule':
        return '定时触发'
      default:
        return type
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
          <div>
            <h1 className="text-2xl font-bold text-gray-900">系统设置</h1>
            <p className="text-sm text-gray-500">AI超新星 - 配置策略和触发器</p>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tabs */}
        <div className="mb-6 flex gap-4">
          <button
            onClick={() => setActiveTab('policies')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'policies'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <SettingsIcon className="w-5 h-5" />
              策略配置
            </div>
          </button>
          <button
            onClick={() => setActiveTab('triggers')}
            className={`px-4 py-2 rounded-lg font-medium transition ${
              activeTab === 'triggers'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-white text-gray-600 hover:bg-gray-50'
            }`}
          >
            <div className="flex items-center gap-2">
              <Zap className="w-5 h-5" />
              触发器管理
            </div>
          </button>
        </div>

        {/* Policies Tab */}
        {activeTab === 'policies' && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">策略配置</h2>
              <p className="text-sm text-gray-500 mt-1">
                配置系统的运行策略和参数
              </p>
            </div>
            <div className="divide-y divide-gray-200">
              {settings?.policies.map((policy) => (
                <div key={policy.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-base font-medium text-gray-900">
                          {policy.description}
                        </h3>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(policy.category)}`}>
                          {policy.category}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mb-3">
                        键名: <code className="bg-gray-100 px-1 rounded">{policy.key}</code>
                      </p>
                      <div className="flex items-center gap-4">
                        <div className="text-sm">
                          <span className="text-gray-500">当前值：</span>
                          <span className="font-medium text-gray-900">
                            {typeof policy.value === 'boolean' 
                              ? (policy.value ? '启用' : '禁用')
                              : String(policy.value)}
                          </span>
                        </div>
                        <div className="text-sm text-gray-400">
                          <Clock className="w-4 h-4 inline mr-1" />
                          {new Date(policy.updated_at).toLocaleString('zh-CN')}
                        </div>
                      </div>
                    </div>
                    <button className="px-4 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition text-sm font-medium">
                      <Save className="w-4 h-4 inline mr-1" />
                      编辑
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Triggers Tab */}
        {activeTab === 'triggers' && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-medium text-gray-900">触发器管理</h2>
              <p className="text-sm text-gray-500 mt-1">
                配置自动触发任务的规则
              </p>
            </div>
            <div className="divide-y divide-gray-200">
              {settings?.triggers.map((trigger) => (
                <div key={trigger.id} className="p-6 hover:bg-gray-50">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-base font-medium text-gray-900">
                          {trigger.name}
                        </h3>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          trigger.condition_type === 'schedule'
                            ? 'bg-blue-100 text-blue-700'
                            : trigger.condition_type === 'event'
                            ? 'bg-purple-100 text-purple-700'
                            : 'bg-green-100 text-green-700'
                        }`}>
                          {getConditionTypeLabel(trigger.condition_type)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-500 mb-3">
                        {trigger.description}
                      </p>
                      <div className="flex items-center gap-4 text-sm">
                        <div className="text-gray-600">
                          <span className="text-gray-400">Agent：</span>
                          <span className="font-medium">{trigger.action_config.agent}</span>
                        </div>
                        <div className="text-gray-600">
                          <span className="text-gray-400">任务类型：</span>
                          <span className="font-medium">{trigger.action_config.mission_type}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => handleToggleTrigger(trigger.id, trigger.is_active)}
                      disabled={savingId === trigger.id}
                      className={`px-4 py-2 rounded-lg transition text-sm font-medium flex items-center gap-2 ${
                        trigger.is_active
                          ? 'bg-green-50 text-green-600 hover:bg-green-100'
                          : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {savingId === trigger.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : trigger.is_active ? (
                        <ToggleRight className="w-5 h-5" />
                      ) : (
                        <ToggleLeft className="w-5 h-5" />
                      )}
                      {trigger.is_active ? '已启用' : '已禁用'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

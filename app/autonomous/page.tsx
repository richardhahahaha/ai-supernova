'use client'

import { useState } from 'react'
import { 
  Zap, 
  Code, 
  Rocket,
  CheckCircle,
  AlertCircle,
  Loader2,
  FileCode,
  Play
} from 'lucide-react'
import Navigation from '../../components/Navigation'

export default function AutonomousDevelopmentPage() {
  const [loading, setLoading] = useState(false)
  const [selectedWorkflow, setSelectedWorkflow] = useState('')
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  const startDevelopment = async (workflow: string) => {
    setLoading(true)
    setError('')
    setResult(null)
    
    try {
      // 获取斗地主项目ID
      const requestsRes = await fetch('/api/requests')
      const requestsData = await requestsRes.json()
      const project = requestsData.requests.find((r: any) => 
        r.title.includes('斗地主')
      )
      
      if (!project) {
        throw new Error('未找到斗地主项目')
      }

      // 启动自主开发
      const response = await fetch('/api/autonomous/develop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: project.id,
          workflow: workflow
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        setResult(data)
      } else {
        setError(data.error || '执行失败')
      }
    } catch (err: any) {
      setError(err.message || '网络错误')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navigation />
      
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Zap className="w-8 h-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              自主开发中心
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            AI智能体自主开发软件 - 无需人工干预
          </p>
        </div>

        {/* 工作流卡片 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <button
            onClick={() => startDevelopment('game-engine')}
            disabled={loading}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-left hover:shadow-lg transition disabled:opacity-50"
          >
            <div className="flex items-center gap-3 mb-3">
              <Code className="w-6 h-6 text-green-600" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                游戏引擎
              </h3>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Backend-Zeta 自主开发斗地主核心逻辑
            </p>
            <ul className="text-xs text-gray-500 dark:text-gray-500 space-y-1">
              <li>✓ 发牌逻辑</li>
              <li>✓ 叫地主逻辑</li>
              <li>✓ 出牌规则验证</li>
              <li>✓ 牌型比较算法</li>
            </ul>
          </button>

          <button
            onClick={() => startDevelopment('api-routes')}
            disabled={loading}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-left hover:shadow-lg transition disabled:opacity-50"
          >
            <div className="flex items-center gap-3 mb-3">
              <Play className="w-6 h-6 text-purple-600" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                API路由
              </h3>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Backend-Zeta 自主开发游戏API
            </p>
            <ul className="text-xs text-gray-500 dark:text-gray-500 space-y-1">
              <li>✓ 创建房间 API</li>
              <li>✓ 加入房间 API</li>
              <li>✓ 出牌 API</li>
              <li>✓ 游戏状态查询</li>
            </ul>
          </button>

          <button
            onClick={() => startDevelopment('frontend-ui')}
            disabled={loading}
            className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-left hover:shadow-lg transition disabled:opacity-50"
          >
            <div className="flex items-center gap-3 mb-3">
              <Rocket className="w-6 h-6 text-orange-600" />
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                前端界面
              </h3>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
              Frontend-Eta 自主开发游戏UI
            </p>
            <ul className="text-xs text-gray-500 dark:text-gray-500 space-y-1">
              <li>✓ 扑克牌组件</li>
              <li>✓ 游戏房间界面</li>
              <li>✓ 出牌交互</li>
              <li>✓ 玩家信息显示</li>
            </ul>
          </button>
        </div>

        {/* 加载状态 */}
        {loading && (
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-6 mb-6">
            <div className="flex items-center gap-3">
              <Loader2 className="w-6 h-6 text-blue-600 animate-spin" />
              <div>
                <p className="font-medium text-blue-900 dark:text-blue-200">
                  智能体正在工作中...
                </p>
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  使用 step-3.5-flash 模型自主生成代码
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 错误信息 */}
        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-600" />
              <span className="text-red-800 dark:text-red-200">{error}</span>
            </div>
          </div>
        )}

        {/* 执行结果 */}
        {result && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle className="w-6 h-6 text-green-600" />
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                自主开发完成
              </h2>
            </div>

            <div className="space-y-4">
              {/* 基本信息 */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">工作流</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {result.workflow}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">执行智能体</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {result.agent}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">AI模型</p>
                  <p className="font-medium text-gray-900 dark:text-white text-xs">
                    {result.model}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">状态</p>
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                    完成
                  </span>
                </div>
              </div>

              {/* 任务描述 */}
              <div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  执行任务
                </p>
                <div className="bg-gray-50 dark:bg-gray-900 rounded p-3 text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                  {result.task}
                </div>
              </div>

              {/* 预期输出文件 */}
              <div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  <FileCode className="w-4 h-4 inline mr-1" />
                  预期输出文件
                </p>
                <div className="space-y-1">
                  {result.expectedFiles.map((file: string, i: number) => (
                    <div key={i} className="flex items-center gap-2 text-sm">
                      <CheckCircle className="w-4 h-4 text-green-600" />
                      <code className="text-gray-700 dark:text-gray-300">{file}</code>
                    </div>
                  ))}
                </div>
              </div>

              {/* AI输出 */}
              <div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  AI生成内容
                </p>
                <div className="bg-gray-900 dark:bg-gray-950 rounded p-4 text-sm text-gray-300 font-mono max-h-96 overflow-y-auto whitespace-pre-wrap">
                  {result.output}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 说明 */}
        <div className="mt-8 bg-gray-50 dark:bg-gray-800/50 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
            🚀 自主开发模式
          </h3>
          <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <li>✅ 智能体使用 <code className="bg-gray-200 dark:bg-gray-700 px-1 rounded">step-3.5-flash:free</code> 免费模型</li>
            <li>✅ 自动生成高质量代码</li>
            <li>✅ 完整的工具链支持（read/write/edit/exec）</li>
            <li>✅ 无需人工干预，端到端自动化</li>
            <li>💰 成本：<strong>¥0</strong>（完全免费）</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

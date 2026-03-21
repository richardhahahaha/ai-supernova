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
  Play,
  Terminal
} from 'lucide-react'
import Navigation from '../../components/Navigation'

export default function ClaudeCodePage() {
  const [loading, setLoading] = useState(false)
  const [customTask, setCustomTask] = useState('')
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  const executeWorkflow = async (workflow: string) => {
    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch('/api/claude-code/workflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow })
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

  const executeCustomTask = async () => {
    if (!customTask.trim()) {
      setError('请输入任务描述')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const response = await fetch('/api/claude-code/workflow', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customTask })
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
            <Terminal className="w-8 h-8 text-purple-600" />
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              ClaudeCode 自主开发
            </h1>
          </div>
          <p className="text-gray-600 dark:text-gray-400">
            使用 ClaudeCode CLI - 真正的AI开发能力
          </p>
        </div>

        {/* 预设工作流 */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            快速工作流
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => executeWorkflow('create-component')}
              disabled={loading}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 text-left hover:shadow-lg transition disabled:opacity-50"
            >
              <div className="flex items-center gap-2 mb-2">
                <Code className="w-5 h-5 text-blue-600" />
                <span className="font-medium text-gray-900 dark:text-white">
                  创建组件
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                生成React组件
              </p>
            </button>

            <button
              onClick={() => executeWorkflow('create-api')}
              disabled={loading}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 text-left hover:shadow-lg transition disabled:opacity-50"
            >
              <div className="flex items-center gap-2 mb-2">
                <Play className="w-5 h-5 text-green-600" />
                <span className="font-medium text-gray-900 dark:text-white">
                  创建API
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                生成API路由
              </p>
            </button>

            <button
              onClick={() => executeWorkflow('refactor-code')}
              disabled={loading}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 text-left hover:shadow-lg transition disabled:opacity-50"
            >
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-5 h-5 text-yellow-600" />
                <span className="font-medium text-gray-900 dark:text-white">
                  代码重构
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                优化代码质量
              </p>
            </button>

            <button
              onClick={() => executeWorkflow('write-tests')}
              disabled={loading}
              className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 text-left hover:shadow-lg transition disabled:opacity-50"
            >
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="w-5 h-5 text-purple-600" />
                <span className="font-medium text-gray-900 dark:text-white">
                  编写测试
                </span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                生成测试用例
              </p>
            </button>
          </div>
        </div>

        {/* 自定义任务 */}
        <div className="mb-8 bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            自定义任务
          </h2>
          <textarea
            value={customTask}
            onChange={(e) => setCustomTask(e.target.value)}
            placeholder="输入您的开发任务，例如：&#10;- 创建一个用户登录页面&#10;- 实现文件上传功能&#10;- 优化首页加载速度"
            className="w-full h-32 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 resize-none"
            disabled={loading}
          />
          <button
            onClick={executeCustomTask}
            disabled={loading || !customTask.trim()}
            className="mt-4 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '执行中...' : '开始执行'}
          </button>
        </div>

        {/* 加载状态 */}
        {loading && (
          <div className="bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg p-6 mb-6">
            <div className="flex items-center gap-3">
              <Loader2 className="w-6 h-6 text-purple-600 animate-spin" />
              <div>
                <p className="font-medium text-purple-900 dark:text-purple-200">
                  ClaudeCode 正在工作中...
                </p>
                <p className="text-sm text-purple-700 dark:text-purple-300">
                  使用 step-3.5-flash 模型，最多等待5分钟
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
                执行完成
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
                  <p className="text-sm text-gray-500 dark:text-gray-400">智能体</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {result.agent}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">模型</p>
                  <p className="font-medium text-gray-900 dark:text-white text-xs">
                    step-3.5-flash:free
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
                  任务描述
                </p>
                <div className="bg-gray-50 dark:bg-gray-900 rounded p-3 text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">
                  {result.task}
                </div>
              </div>

              {/* 输出文件 */}
              {Object.keys(result.outputFiles || {}).length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    <FileCode className="w-4 h-4 inline mr-1" />
                    生成的文件
                  </p>
                  <div className="space-y-2">
                    {Object.entries(result.outputFiles).map(([file, content]) => (
                      <div key={file}>
                        <div className="flex items-center gap-2 text-sm mb-1">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <code className="text-gray-700 dark:text-gray-300">{file}</code>
                        </div>
                        <div className="bg-gray-900 dark:bg-gray-950 rounded p-3 text-xs text-gray-300 font-mono max-h-64 overflow-y-auto">
                          <pre>{content as string}</pre>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ClaudeCode 输出 */}
              <div>
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  ClaudeCode 输出
                </p>
                <div className="bg-gray-900 dark:bg-gray-950 rounded p-4 text-sm text-gray-300 font-mono max-h-96 overflow-y-auto whitespace-pre-wrap">
                  {result.stdout}
                </div>
              </div>

              {/* 错误输出 */}
              {result.stderr && (
                <div>
                  <p className="text-sm font-medium text-red-700 dark:text-red-300 mb-2">
                    错误信息
                  </p>
                  <div className="bg-red-900/20 dark:bg-red-900/30 rounded p-3 text-sm text-red-300 font-mono max-h-64 overflow-y-auto whitespace-pre-wrap">
                    {result.stderr}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 说明 */}
        <div className="mt-8 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20 rounded-lg p-6">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
            🚀 ClaudeCode 集成说明
          </h3>
          <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
            <li>✅ 使用本地 ClaudeCode CLI（<code className="bg-gray-200 dark:bg-gray-700 px-1 rounded">/home/richard/.local/bin/coder.sh</code>）</li>
            <li>✅ 通过 OpenRouter API 调用 step-3.5-flash:free 模型</li>
            <li>✅ 完整的工具链能力（read/write/edit/exec/bash）</li>
            <li>✅ 真实的文件操作和命令执行</li>
            <li>💰 成本：<strong>¥0</strong>（免费模型）</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

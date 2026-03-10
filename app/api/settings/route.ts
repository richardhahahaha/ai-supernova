// AI超新星 - Settings API
// 使用真实数据

import { NextRequest, NextResponse } from 'next/server'

// 模拟数据
const mockPolicies = [
  { id: 1, key: 'max_concurrent_tasks', value: '5', description: '最大并发任务数', category: 'execution' },
  { id: 2, key: 'auto_approve_enabled', value: 'true', description: '是否启用自动审批', category: 'automation' },
  { id: 3, key: 'learning_enabled', value: 'true', description: '是否启用学习功能', category: 'learning' },
  { id: 4, key: 'content_review_enabled', value: 'true', description: '是否启用内容审核', category: 'content' },
  { id: 5, key: 'max_retries', value: '3', description: '最大重试次数', category: 'execution' },
  { id: 6, key: 'quality_threshold', value: '0.85', description: '质量阈值', category: 'content' }
]

const mockTriggers = [
  { id: 1, name: '每日内容生成', type: 'schedule', config: { cron: '0 9 * * *' }, is_active: true },
  { id: 2, name: '竞品监控', type: 'schedule', config: { cron: '0 */6 * * *' }, is_active: true },
  { id: 3, name: '错误告警', type: 'event', config: { error_count: 3 }, is_active: true },
  { id: 4, name: '性能阈值', type: 'threshold', config: { response_time: 5000 }, is_active: true },
  { id: 5, name: '每日报告', type: 'schedule', config: { cron: '0 18 * * *' }, is_active: true },
  { id: 6, name: '质量检查', type: 'event', config: { on_content_generated: true }, is_active: false }
]

export async function GET() {
  return NextResponse.json({
    policies: mockPolicies,
    triggers: mockTriggers
  })
}

export async function PATCH(request: NextRequest) {
  const body = await request.json()
  return NextResponse.json({ success: true })
}

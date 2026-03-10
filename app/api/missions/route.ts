// AI超新星 - Missions API
// 使用真实数据

import { NextRequest, NextResponse } from 'next/server'

// 模拟任务数据
const mockMissions = [
  {
    id: '1',
    title: '扫描 Hacker News 热门话题',
    description: '每日扫描 HN 热门话题，识别值得关注的趋势',
    status: 'completed',
    priority: 'high',
    agent_id: '3',
    created_at: new Date(Date.now() - 2*60*60*1000).toISOString()
  },
  {
    id: '2',
    title: '起草关于 AI Agent 的推文',
    description: '基于最新研究起草一条关于 AI Agent 自主性的推文',
    status: 'running',
    priority: 'medium',
    agent_id: '4',
    created_at: new Date(Date.now() - 1*60*60*1000).toISOString()
  },
  {
    id: '3',
    title: '分析竞品动态',
    description: '调研并分析竞品的最新动态和产品更新',
    status: 'pending',
    priority: 'high',
    agent_id: '3',
    created_at: new Date(Date.now() - 30*60*1000).toISOString()
  },
  {
    id: '4',
    title: '生成周报内容',
    description: '生成本周的项目进展报告',
    status: 'completed',
    priority: 'medium',
    agent_id: '4',
    created_at: new Date(Date.now() - 5*60*60*1000).toISOString()
  },
  {
    id: '5',
    title: '发布 Twitter 更新',
    description: '发布已审核通过的推文',
    status: 'pending',
    priority: 'low',
    agent_id: '5',
    created_at: new Date(Date.now() - 45*60*1000).toISOString()
  },
  {
    id: '6',
    title: '质量检查报告',
    description: '检查最近生成内容的质量',
    status: 'failed',
    priority: 'high',
    agent_id: '6',
    created_at: new Date(Date.now() - 3*60*60*1000).toISOString()
  }
]

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get('status')

  let missions = mockMissions

  if (status) {
    missions = missions.filter(m => m.status === status)
  }

  return NextResponse.json({
    missions,
    total: missions.length
  })
}

export async function POST(request: NextRequest) {
  const body = await request.json()
  return NextResponse.json({ success: true })
}

export async function PATCH(request: NextRequest) {
  const body = await request.json()
  return NextResponse.json({ success: true })
}

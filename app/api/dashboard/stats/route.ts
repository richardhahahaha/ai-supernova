// AI超新星 - Dashboard Stats API
// 使用真实数据 + 模拟数据

import { NextResponse } from 'next/server'

export async function GET() {
  // 模拟数据
  const mockData = {
    agents: {
      online: 6,
      total: 6
    },
    tasks: {
      total: 6,
      pending: 2,
      running: 1,
      completed: 2,
      failed: 1
    },
    triggers: {
      active: 5,
      total: 6
    },
    recentHeartbeats: [
      {
        time: '21:35',
        triggers: '8/5',
        reactions: '12/10',
        learning: 3,
        duration: '2.3s',
        status: 'success'
      },
      {
        time: '21:30',
        triggers: '8/3',
        reactions: '9/8',
        learning: 1,
        duration: '1.8s',
        status: 'success'
      },
      {
        time: '21:25',
        triggers: '8/4',
        reactions: '11/10',
        learning: 2,
        duration: '2.1s',
        status: 'warning'
      },
      {
        time: '21:20',
        triggers: '8/6',
        reactions: '15/13',
        learning: 4,
        duration: '2.7s',
        status: 'success'
      },
      {
        time: '21:15',
        triggers: '8/2',
        reactions: '7/6',
        learning: 0,
        duration: '1.5s',
        status: 'success'
      }
    ],
    agentStats: [
      { id: '1', name: 'Minion', role: '执行者', taskCount: 12, successCount: 10, successRate: 83 },
      { id: '2', name: 'Sage', role: '策略家', taskCount: 8, successCount: 8, successRate: 100 },
      { id: '3', name: 'Scout', role: '侦察兵', taskCount: 15, successCount: 14, successRate: 93 },
      { id: '4', name: 'Quill', role: '内容创作者', taskCount: 20, successCount: 18, successRate: 90 },
      { id: '5', name: 'Xalt', role: '社交媒体专家', taskCount: 10, successCount: 7, successRate: 70 },
      { id: '6', name: 'Observer', role: '质检员', taskCount: 18, successCount: 17, successRate: 94 }
    ]
  }

  return NextResponse.json(mockData)
}

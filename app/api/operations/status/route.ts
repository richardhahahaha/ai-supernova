// AI超新星 - 运营状态API

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  // Supabase credentials checked at runtime
}

const supabase = createClient(supabaseUrl!, supabaseKey!)

export async function GET() {
  try {
    // 获取统计信息
    const [
      agentsData,
      requestsData,
      tasksData,
      workflowData
    ] = await Promise.all([
      // 智能体统计
      supabase
        .from('agent_profiles')
        .select('id, status, role_id'),
      
      // 需求统计
      supabase
        .from('customer_requests')
        .select('id, status, priority, created_at')
        .order('created_at', { ascending: false })
        .limit(10),
      
      // 任务统计
      supabase
        .from('tasks')
        .select('id, status, priority, created_at')
        .order('created_at', { ascending: false })
        .limit(10),
      
      // 工作流实例统计
      supabase
        .from('workflow_instances')
        .select('id, status, workflow_id')
    ])

    // 计算统计数据
    const onlineAgents = agentsData.data?.filter(a => a.status === 'online').length || 0
    const busyAgents = agentsData.data?.filter(a => a.status === 'busy').length || 0
    const totalAgents = agentsData.data?.length || 0

    const pendingRequests = requestsData.data?.filter(r => r.status === 'pending').length || 0
    const inProgressRequests = requestsData.data?.filter(r => r.status === 'in-progress').length || 0
    const completedRequests = requestsData.data?.filter(r => r.status === 'completed').length || 0

    const pendingTasks = tasksData.data?.filter(t => t.status === 'pending').length || 0
    const inProgressTasks = tasksData.data?.filter(t => t.status === 'in-progress').length || 0

    const runningWorkflows = workflowData.data?.filter(w => w.status === 'running').length || 0

    return NextResponse.json({
      agents: {
        total: totalAgents,
        online: onlineAgents,
        busy: busyAgents,
        available: onlineAgents - busyAgents
      },
      requests: {
        total: requestsData.data?.length || 0,
        pending: pendingRequests,
        inProgress: inProgressRequests,
        completed: completedRequests,
        recent: requestsData.data?.slice(0, 5) || []
      },
      tasks: {
        total: tasksData.data?.length || 0,
        pending: pendingTasks,
        inProgress: inProgressTasks,
        recent: tasksData.data?.slice(0, 5) || []
      },
      workflows: {
        total: workflowData.data?.length || 0,
        running: runningWorkflows
      },
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('Get operations error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

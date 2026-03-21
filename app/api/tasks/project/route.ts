// AI超新星 - 项目任务查询API

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  // Supabase credentials checked at runtime
}

const supabase = createClient(supabaseUrl!, supabaseKey!)

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const requestId = searchParams.get('requestId')
    const type = searchParams.get('type')

    let query = supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false })

    // 按需求ID过滤
    if (requestId) {
      query = query.contains('metadata', { request_id: requestId })
    }

    // 按类型过滤
    if (type) {
      query = query.contains('metadata', { type })
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json({ 
        error: error.message,
        code: error.code,
        details: error.details
      }, { status: 500 })
    }

    // 统计信息
    const stats = {
      total: data?.length || 0,
      by_priority: {} as Record<string, number>,
      by_status: {} as Record<string, number>,
      total_hours: 0
    }

    data?.forEach(task => {
      // 统计优先级
      const priority = task.priority || 'medium'
      stats.by_priority[priority] = (stats.by_priority[priority] || 0) + 1

      // 统计状态
      const status = task.status || 'pending'
      stats.by_status[status] = (stats.by_status[status] || 0) + 1

      // 统计工时
      const hours = task.metadata?.estimated_hours || 0
      stats.total_hours += hours
    })

    return NextResponse.json({
      tasks: data || [],
      stats,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('Get project tasks error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// AI超新星 - 简单任务查询API（调试用）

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
    // 直接查询tasks表，按创建时间倒序
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50)  // 增加限制，获取更多数据

    if (error) {
      return NextResponse.json({ 
        error: error.message,
        code: error.code,
        details: error.details
      }, { status: 500 })
    }

    return NextResponse.json({
      tasks: data || [],
      total: data?.length || 0
    })
  } catch (error: any) {
    console.error('Get tasks error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

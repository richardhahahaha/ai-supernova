// AI超新星软件公司 - 数据库迁移 API

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials')
}

const supabase = createClient(supabaseUrl, supabaseKey)

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action } = body

    if (action === 'init-company-tables') {
      // 初始化公司表
      const result = await initCompanyTables()
      return NextResponse.json(result)
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (error: any) {
    console.error('Migration API error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

export async function GET() {
  try {
    // 检查表是否存在
    const tables = await checkTables()
    return NextResponse.json(tables)
  } catch (error: any) {
    console.error('Check tables error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

async function checkTables() {
  const tables = [
    'company_roles',
    'agent_profiles',
    'collaboration_matrix',
    'decision_flows',
    'workflows',
    'meetings',
    'knowledge_base'
  ]

  const results: any = {}

  for (const table of tables) {
    try {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true })

      results[table] = {
        exists: !error,
        count: count || 0,
        error: error?.message
      }
    } catch (error: any) {
      results[table] = {
        exists: false,
        count: 0,
        error: error.message
      }
    }
  }

  return results
}

async function initCompanyTables() {
  console.log('开始初始化公司表...')

  // 注意: Supabase 不支持直接执行 DDL
  // 这个函数需要在 Supabase SQL 编辑器中手动执行
  // 或者使用 Supabase CLI

  return {
    success: false,
    message: '请在 Supabase SQL 编辑器中运行 database/init-company-tables.sql',
    note: 'Supabase 不支持通过 API 执行 DDL 语句',
    file: 'database/init-company-tables.sql',
    steps: [
      '1. 打开 Supabase 项目',
      '2. 进入 SQL Editor',
      '3. 复制 database/init-company-tables.sql 的内容',
      '4. 执行 SQL 脚本',
      '5. 运行此 API 检查表是否创建成功'
    ]
  }
}

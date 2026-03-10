// AI超新星软件公司 - 智能体管理 API

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials')
}

const supabase = createClient(supabaseUrl, supabaseKey)

// GET: 获取所有智能体
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const role_id = searchParams.get('role_id')

    let query = supabase
      .from('agent_profiles')
      .select(`
        *,
        company_roles (
          name,
          department,
          level,
          description
        )
      `)
      .order('created_at', { ascending: false })

    if (status) {
      query = query.eq('status', status)
    }

    if (role_id) {
      query = query.eq('role_id', role_id)
    }

    const { data, error } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // 统计信息
    const stats = {
      total: data.length,
      online: data.filter((a: any) => a.status === 'online').length,
      offline: data.filter((a: any) => a.status === 'offline').length,
      busy: data.filter((a: any) => a.status === 'busy').length,
      error: data.filter((a: any) => a.status === 'error').length
    }

    return NextResponse.json({
      agents: data,
      stats
    })
  } catch (error: any) {
    console.error('Get agents error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

// POST: 创建新智能体
export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    const { 
      role_id, 
      agent_name, 
      capabilities, 
      config 
    } = body

    // 验证必填字段
    if (!role_id || !agent_name) {
      return NextResponse.json({ 
        error: 'Missing required fields: role_id, agent_name' 
      }, { status: 400 })
    }

    // 验证角色是否存在
    const { data: roleExists, error: roleError } = await supabase
      .from('company_roles')
      .select('role_id')
      .eq('role_id', role_id)
      .single()

    if (roleError || !roleExists) {
      return NextResponse.json({ 
        error: `Role ${role_id} does not exist` 
      }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('agent_profiles')
      .insert({
        role_id,
        agent_name,
        capabilities: capabilities || {},
        config: config || {},
        status: 'offline',
        performance_score: 0.00
      })
      .select(`
        *,
        company_roles (
          name,
          department,
          level,
          description
        )
      `)
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      agent: data
    })
  } catch (error: any) {
    console.error('Create agent error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

// PATCH: 更新智能体
export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json({ 
        error: 'Missing agent id' 
      }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('agent_profiles')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select(`
        *,
        company_roles (
          name,
          department,
          level,
          description
        )
      `)
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      agent: data
    })
  } catch (error: any) {
    console.error('Update agent error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

// DELETE: 删除智能体
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ 
        error: 'Missing agent id parameter' 
      }, { status: 400 })
    }

    const { error } = await supabase
      .from('agent_profiles')
      .delete()
      .eq('id', id)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `Agent ${id} deleted`
    })
  } catch (error: any) {
    console.error('Delete agent error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

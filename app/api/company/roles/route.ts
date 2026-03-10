// AI超新星软件公司 - 角色管理 API

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials')
}

const supabase = createClient(supabaseUrl, supabaseKey)

// GET: 获取所有角色
export async function GET() {
  try {
    const { data, error } = await supabase
      .from('company_roles')
      .select('*')
      .order('level', { ascending: true })
      .order('department', { ascending: true })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // 按部门分组
    const grouped = data.reduce((acc: any, role: any) => {
      const dept = role.department || 'other'
      if (!acc[dept]) {
        acc[dept] = []
      }
      acc[dept].push(role)
      return acc
    }, {})

    return NextResponse.json({
      roles: data,
      grouped,
      total: data.length
    })
  } catch (error: any) {
    console.error('Get roles error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

// POST: 创建新角色（仅管理员）
export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    const { 
      role_id, 
      name, 
      department, 
      level, 
      description, 
      responsibilities, 
      skills, 
      communication_style,
      escalation_rules 
    } = body

    // 验证必填字段
    if (!role_id || !name) {
      return NextResponse.json({ 
        error: 'Missing required fields: role_id, name' 
      }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('company_roles')
      .insert({
        role_id,
        name,
        department,
        level,
        description,
        responsibilities,
        skills,
        communication_style,
        escalation_rules
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      role: data
    })
  } catch (error: any) {
    console.error('Create role error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

// PATCH: 更新角色
export async function PATCH(request: Request) {
  try {
    const body = await request.json()
    const { role_id, ...updates } = body

    if (!role_id) {
      return NextResponse.json({ 
        error: 'Missing role_id' 
      }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('company_roles')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('role_id', role_id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      role: data
    })
  } catch (error: any) {
    console.error('Update role error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

// DELETE: 删除角色（谨慎使用）
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const role_id = searchParams.get('role_id')

    if (!role_id) {
      return NextResponse.json({ 
        error: 'Missing role_id parameter' 
      }, { status: 400 })
    }

    const { error } = await supabase
      .from('company_roles')
      .delete()
      .eq('role_id', role_id)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: `Role ${role_id} deleted`
    })
  } catch (error: any) {
    console.error('Delete role error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

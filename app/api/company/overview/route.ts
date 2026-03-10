// AI超新星软件公司 - 公司概览 API

import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials')
}

const supabase = createClient(supabaseUrl, supabaseKey)

export async function GET() {
  try {
    // 并行获取所有数据
    const [
      rolesResult,
      agentsResult,
      workflowsResult,
      meetingsResult,
      knowledgeResult
    ] = await Promise.all([
      supabase.from('company_roles').select('*'),
      supabase.from('agent_profiles').select(`
        *,
        company_roles (
          name,
          department,
          level
        )
      `),
      supabase.from('workflows').select('*'),
      supabase.from('meetings').select('*').order('start_time', { ascending: false }).limit(10),
      supabase.from('knowledge_base').select('*').order('created_at', { ascending: false }).limit(10)
    ])

    // 组织架构
    const organization = {
      management: {
        name: '管理层',
        roles: rolesResult.data?.filter((r: any) => r.department === 'management') || []
      },
      product: {
        name: '产品团队',
        roles: rolesResult.data?.filter((r: any) => r.department === 'product') || []
      },
      tech: {
        name: '技术团队',
        roles: rolesResult.data?.filter((r: any) => r.department === 'tech') || []
      },
      operations: {
        name: '运营团队',
        roles: rolesResult.data?.filter((r: any) => r.department === 'operations') || []
      }
    }

    // 智能体统计
    const agentStats = {
      total: agentsResult.data?.length || 0,
      online: agentsResult.data?.filter((a: any) => a.status === 'online').length || 0,
      offline: agentsResult.data?.filter((a: any) => a.status === 'offline').length || 0,
      busy: agentsResult.data?.filter((a: any) => a.status === 'busy').length || 0,
      error: agentsResult.data?.filter((a: any) => a.status === 'error').length || 0,
      avgPerformance: agentsResult.data?.reduce((sum: number, a: any) => sum + (a.performance_score || 0), 0) / (agentsResult.data?.length || 1) || 0
    }

    // 按部门分组智能体
    const agentsByDepartment = {
      management: agentsResult.data?.filter((a: any) => a.company_roles?.department === 'management') || [],
      product: agentsResult.data?.filter((a: any) => a.company_roles?.department === 'product') || [],
      tech: agentsResult.data?.filter((a: any) => a.company_roles?.department === 'tech') || [],
      operations: agentsResult.data?.filter((a: any) => a.company_roles?.department === 'operations') || []
    }

    return NextResponse.json({
      organization,
      agents: {
        all: agentsResult.data || [],
        stats: agentStats,
        byDepartment: agentsByDepartment
      },
      workflows: workflowsResult.data || [],
      recentMeetings: meetingsResult.data || [],
      recentKnowledge: knowledgeResult.data || [],
      summary: {
        totalRoles: rolesResult.data?.length || 0,
        totalAgents: agentsResult.data?.length || 0,
        totalWorkflows: workflowsResult.data?.length || 0,
        totalMeetings: meetingsResult.data?.length || 0,
        totalKnowledge: knowledgeResult.data?.length || 0
      }
    })
  } catch (error: any) {
    console.error('Company overview error:', error)
    return NextResponse.json({ 
      error: error.message,
      stack: error.stack 
    }, { status: 500 })
  }
}

// AI超新星 - 智能任务分配引擎

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials')
}

const supabase = createClient(supabaseUrl, supabaseKey)

// 角色能力映射
const ROLE_CAPABILITIES = {
  'pm': ['需求分析', '文档编写', '项目管理', '跨团队沟通', '用户故事', '功能验收'],
  'ux': ['用户研究', '原型设计', '可用性测试', '交互设计', '用户反馈分析'],
  'ui': ['视觉设计', '设计系统维护', '品牌一致性', '响应式设计'],
  'tech_lead': ['技术决策', '代码审查', '团队指导', '难题攻关', '最佳实践', '技术文档'],
  'backend': ['API开发', '数据库设计', '服务端逻辑', '性能优化', '单元测试'],
  'frontend': ['UI实现', '状态管理', '性能优化', '组件开发', '单元测试'],
  'qa': ['测试计划', '自动化测试', 'Bug报告', '质量标准', '回归测试'],
  'devops': ['CI/CD', '监控告警', '自动化部署', '基础设施管理', '事故响应'],
  'analyst': ['数据分析', '指标监控', '报告生成', '趋势预测'],
  'support': ['技术问题诊断', '用户支持', '知识库维护', '问题升级']
}

// 根据任务类型匹配最佳角色
function matchRoleForTask(taskType: string): string {
  const mapping: Record<string, string[]> = {
    'requirement_analysis': ['pm', 'ux'],
    'design': ['ux', 'ui'],
    'frontend_development': ['frontend', 'ui'],
    'backend_development': ['backend'],
    'api_development': ['backend'],
    'database_design': ['backend', 'tech_lead'],
    'testing': ['qa'],
    'deployment': ['devops'],
    'code_review': ['tech_lead'],
    'documentation': ['pm', 'tech_lead'],
    'user_support': ['support'],
    'data_analysis': ['analyst']
  }
  
  return mapping[taskType]?.[0] || 'pm'
}

// 自动分配任务
export async function autoAssignTask(taskId: string) {
  try {
    // 获取任务详情
    const { data: task, error: taskError } = await supabase
      .from('tasks')
      .select('*')
      .eq('id', taskId)
      .single()

    if (taskError || !task) {
      throw new Error('Task not found')
    }

    // 根据任务类型找到合适的角色
    const taskType = task.metadata?.type || 'general'
    const roleId = matchRoleForTask(taskType)

    // 找到该角色的在线智能体
    const { data: agents, error: agentError } = await supabase
      .from('agent_profiles')
      .select('id, agent_name, performance_score, current_task_id')
      .eq('role_id', roleId)
      .eq('status', 'online')
      .order('performance_score', { ascending: false })

    if (agentError || !agents || agents.length === 0) {
      throw new Error(`No available agent for role: ${roleId}`)
    }

    // 选择负载最轻的智能体
    const availableAgent = agents.find(a => !a.current_task_id) || agents[0]

    // 分配任务
    const { error: updateError } = await supabase
      .from('tasks')
      .update({
        assigned_to: availableAgent.id,
        status: 'assigned',
        updated_at: new Date().toISOString()
      })
      .eq('id', taskId)

    if (updateError) {
      throw updateError
    }

    // 更新智能体状态
    await supabase
      .from('agent_profiles')
      .update({
        current_task_id: taskId,
        status: 'busy',
        last_active: new Date().toISOString()
      })
      .eq('id', availableAgent.id)

    return {
      success: true,
      assigned_to: availableAgent.agent_name,
      agent_id: availableAgent.id
    }
  } catch (error: any) {
    console.error('Auto assign task error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 工作流程执行器
export async function executeWorkflow(workflowId: string, requestId: string) {
  try {
    // 获取工作流程定义
    const { data: workflow, error: wfError } = await supabase
      .from('workflows')
      .select('*')
      .eq('workflow_id', workflowId)
      .single()

    if (wfError || !workflow) {
      throw new Error('Workflow not found')
    }

    // 创建工作流程实例
    const { data: instance, error: instanceError } = await supabase
      .from('workflow_instances')
      .insert({
        workflow_id: workflowId,
        request_id: requestId,
        current_step: 0,
        status: 'running',
        started_at: new Date().toISOString()
      })
      .select()
      .single()

    if (instanceError) {
      throw instanceError
    }

    // 为每个步骤创建任务
    for (let i = 0; i < workflow.steps.length; i++) {
      const step = workflow.steps[i]
      
      await supabase
        .from('tasks')
        .insert({
          title: step.name,
          description: step.action,
          assigned_to: null, // 将由自动分配器分配
          priority: 'medium',
          status: i === 0 ? 'pending' : 'waiting',
          metadata: {
            type: step.action,
            workflow_instance_id: instance.id,
            step_index: i,
            role: step.role
          }
        })
    }

    // 自动分配第一个任务
    const { data: firstTask } = await supabase
      .from('tasks')
      .select('id')
      .eq('metadata->workflow_instance_id', instance.id)
      .eq('metadata->step_index', 0)
      .single()

    if (firstTask) {
      await autoAssignTask(firstTask.id)
    }

    return {
      success: true,
      instance_id: instance.id,
      total_steps: workflow.steps.length
    }
  } catch (error: any) {
    console.error('Execute workflow error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 获取团队工作负载
export async function getTeamWorkload() {
  try {
    const { data: agents, error } = await supabase
      .from('agent_profiles')
      .select(`
        id,
        agent_name,
        role_id,
        status,
        performance_score,
        company_roles (name, department)
      `)
      .order('role_id')

    if (error) throw error

    // 统计每个智能体的任务数
    const workloadData = await Promise.all(
      agents.map(async (agent) => {
        const { count } = await supabase
          .from('tasks')
          .select('*', { count: 'exact', head: true })
          .eq('assigned_to', agent.id)
          .in('status', ['pending', 'in-progress'])

        return {
          ...agent,
          active_tasks: count || 0
        }
      })
    )

    return {
      success: true,
      agents: workloadData
    }
  } catch (error: any) {
    console.error('Get team workload error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

export { matchRoleForTask, ROLE_CAPABILITIES }

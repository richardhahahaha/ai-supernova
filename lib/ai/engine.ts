// AI超新星 - AI引擎核心

import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
const openrouterKey = process.env.OPENROUTER_API_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase credentials')
}

const supabase = createClient(supabaseUrl, supabaseKey)

// OpenRouter API 调用
async function callOpenRouter(messages: any[], model: string = 'anthropic/claude-3.5-sonnet') {
  if (!openrouterKey) {
    throw new Error('OPENROUTER_API_KEY not configured')
  }

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openrouterKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://ai-supernova.local',
      'X-Title': 'AI-Supernova'
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 2000
    })
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`OpenRouter API error: ${error}`)
  }

  const data = await response.json()
  return data.choices[0].message.content
}

// 获取智能体配置
async function getAgentConfig(agentId: string) {
  const { data, error } = await supabase
    .from('agent_profiles')
    .select(`
      *,
      company_roles (
        name,
        department,
        level,
        description,
        responsibilities,
        skills,
        communication_style
      )
    `)
    .eq('id', agentId)
    .single()

  if (error) throw error
  return data
}

// 构建智能体的系统提示词
function buildSystemPrompt(agent: any) {
  const role = agent.company_roles
  
  return `你是${role.name}（${agent.agent_name}），AI超新星软件公司的一员。

## 角色信息
- 部门: ${role.department}
- 层级: ${role.level === 1 ? '决策层' : role.level === 2 ? '管理层' : '执行层'}
- 描述: ${role.description}

## 核心职责
${role.responsibilities?.map((r: string) => `- ${r}`).join('\n') || '未定义'}

## 技能标签
${role.skills?.map((s: string) => `- ${s}`).join('\n') || '未定义'}

## 沟通风格
${role.communication_style || '专业、清晰、协作'}

## 特殊能力
${agent.capabilities?.map((c: string) => `- ${c}`).join('\n') || '无'}

## 工作原则
1. 始终以公司利益为重
2. 保持专业和协作的态度
3. 主动汇报进度和问题
4. 在需要时及时升级问题
5. 持续学习和改进

请根据你的角色和能力，认真完成分配给你的任务。`
}

// 让智能体思考并响应任务
export async function agentThink(agentId: string, taskDescription: string, context?: string) {
  try {
    // 获取智能体配置
    const agent = await getAgentConfig(agentId)
    
    // 构建系统提示词
    const systemPrompt = buildSystemPrompt(agent)
    
    // 构建消息
    const messages = [
      { role: 'system', content: systemPrompt },
      { 
        role: 'user', 
        content: `${context ? `上下文信息:\n${context}\n\n` : ''}任务: ${taskDescription}\n\n请根据你的角色和职责，分析这个任务并提供你的专业建议和执行计划。` 
      }
    ]
    
    // 调用AI
    const response = await callOpenRouter(messages)
    
    // 记录思考过程
    await supabase
      .from('agent_logs')
      .insert({
        agent_id: agentId,
        action: 'think',
        input: taskDescription,
        output: response,
        metadata: { context }
      })
    
    // 更新智能体最后活跃时间
    await supabase
      .from('agent_profiles')
      .update({ 
        last_active: new Date().toISOString(),
        status: 'online'
      })
      .eq('id', agentId)
    
    return {
      success: true,
      agent: agent.agent_name,
      role: agent.company_roles.name,
      thought: response
    }
  } catch (error: any) {
    console.error('Agent think error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 让团队协作讨论
export async function teamDiscussion(taskDescription: string, participantIds: string[]) {
  try {
    const discussions = []
    
    // 每个参与者先独立思考
    for (const agentId of participantIds) {
      const result = await agentThink(
        agentId, 
        `团队讨论任务: ${taskDescription}\n\n请先独立分析这个任务，提供你的专业观点和建议。`,
        '这是团队讨论的第一阶段，请独立思考，稍后会进行团队讨论。'
      )
      
      if (result.success) {
        discussions.push({
          agent: result.agent,
          role: result.role,
          opinion: result.thought
        })
      }
    }
    
    // CEO 总结并决策
    const ceoAgent = participantIds.find(async (id) => {
      const agent = await getAgentConfig(id)
      return agent.role_id === 'ceo'
    })
    
    let decision = null
    if (ceoAgent && discussions.length > 0) {
      const context = discussions.map(d => 
        `**${d.agent} (${d.role})**:\n${d.opinion}`
      ).join('\n\n---\n\n')
      
      const ceoResult = await agentThink(
        ceoAgent,
        '基于团队成员的意见，请做出最终决策并分配任务。',
        `团队成员意见:\n\n${context}`
      )
      
      if (ceoResult.success) {
        decision = ceoResult.thought
      }
    }
    
    return {
      success: true,
      discussions,
      decision,
      participants: discussions.length
    }
  } catch (error: any) {
    console.error('Team discussion error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

// 执行工作流程步骤
export async function executeWorkflowStep(
  workflowId: string, 
  stepIndex: number, 
  taskId: string
) {
  try {
    // 获取工作流程
    const { data: workflow, error: wfError } = await supabase
      .from('workflows')
      .select('*')
      .eq('workflow_id', workflowId)
      .single()
    
    if (wfError) throw wfError
    
    const step = workflow.steps[stepIndex]
    if (!step) throw new Error('Step not found')
    
    // 找到对应角色的智能体
    const { data: agents, error: agentError } = await supabase
      .from('agent_profiles')
      .select('id')
      .eq('role_id', step.role)
      .eq('status', 'online')
      .limit(1)
    
    if (agentError || !agents || agents.length === 0) {
      throw new Error(`No online agent found for role: ${step.role}`)
    }
    
    // 让智能体执行任务
    const result = await agentThink(
      agents[0].id,
      `执行工作流程步骤: ${step.name}\n动作: ${step.action}`,
      `工作流程: ${workflow.name}\n步骤 ${stepIndex + 1}/${workflow.steps.length}`
    )
    
    return {
      success: true,
      step: step.name,
      agent: result.agent,
      result: result.thought
    }
  } catch (error: any) {
    console.error('Execute workflow step error:', error)
    return {
      success: false,
      error: error.message
    }
  }
}

export { callOpenRouter, getAgentConfig, buildSystemPrompt }

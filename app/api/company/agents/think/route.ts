// AI超新星 - 智能体思考API
import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(request: Request) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!
    )
    
    const body = await request.json()
    const { agentId, task, context } = body

    // 获取智能体信息
    const { data: agent, error: agentError } = await supabase
      .from('agent_profiles')
      .select(`
        id,
        agent_name,
        role_id,
        company_roles (name, responsibilities)
      `)
      .eq('id', agentId)
      .single()

    if (agentError || !agent) {
      return NextResponse.json({ 
        success: false, 
        error: 'Agent not found' 
      }, { status: 404 })
    }

    // 类型断言：company_roles是对象而非数组
    const roleData = (agent.company_roles as any)?.[0] || agent.company_roles as any

    // 调用OpenRouter进行思考（使用coder.sh的配置）
    const openrouterKey = process.env.OPENROUTER_API_KEY || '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'
    let response = '[模拟响应] 作为AI智能体，我会认真分析这个任务并制定执行计划。'

    if (openrouterKey) {
      try {
        console.log('[ThinkAPI] Calling OpenRouter API with model: stepfun/step-3.5-flash:free')
        const aiResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openrouterKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://ai-supernova.local',
            'X-Title': 'AI-Supernova'
          },
          body: JSON.stringify({
            model: 'stepfun/step-3.5-flash:free',  // 使用coder.sh相同的模型
            messages: [
              {
                role: 'system',
                content: `你是${agent.agent_name}，角色是${roleData?.name || '智能体'}。
职责：${roleData?.responsibilities || '完成分配的任务'}

请基于你的角色和职责，分析以下任务并给出专业的思考和建议。`
              },
              {
                role: 'user',
                content: `任务：${task}\n\n上下文：${context || '无额外上下文'}`
              }
            ]
          })
        })

        const aiData = await aiResponse.json()
        console.log('[ThinkAPI] OpenRouter response status:', aiResponse.status || 'ok')
        response = aiData.choices?.[0]?.message?.content || response
        console.log('[ThinkAPI] Response length:', response.length)
      } catch (aiError: any) {
        console.error('[ThinkAPI] OpenRouter API error:', aiError.message)
        // 失败时返回模拟响应
      }
    } else {
      console.log('[ThinkAPI] No OpenRouter API key found, using mock response')
    }

    return NextResponse.json({
      success: true,
      agent: agent.agent_name,
      role: roleData?.name,
      thought: response,
      timestamp: new Date().toISOString()
    })
  } catch (error: any) {
    console.error('Agent think error:', error)
    return NextResponse.json({ 
      success: false, 
      error: error.message 
    }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'AI智能体思考API',
    usage: {
      method: 'POST',
      body: {
        agentId: '智能体ID',
        task: '任务描述',
        context: '上下文（可选）'
      }
    }
  })
}

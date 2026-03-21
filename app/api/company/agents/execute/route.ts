// AI超新星 - 智能体执行引擎（集成OpenClaw）
// 让智能体能够实际执行开发任务

import { NextResponse } from 'next/server'

const OPENCLAW_API = process.env.OPENCLAW_API_URL || 'http://localhost:3000'

// 智能体到模型的映射
const AGENT_MODEL_MAP: Record<string, string> = {
  // 思考型智能体 - 使用GLM-5（免费）
  '06f71eab-7504-441e-8558-d4d33ddf18b0': 'zai/glm-5',  // CEO-Alpha
  '5e7aec0e-f2c4-4123-9266-40cec852d5a9': 'zai/glm-5',  // CTO-Beta
  'd3c9aabf-b287-485d-837d-4d9d8a1bfa7b': 'zai/glm-5',  // CPO-Gamma
  '044ad28d-c2c3-44d4-8ab1-bcdc62856741': 'zai/glm-5',  // PM-Epsilon

  // 执行型智能体 - 使用step-3.5-flash（免费，快速）
  '485cbcf4-0e5d-4e99-9b3f-74ca10486a2a': 'stepfun/step-3.5-flash:free',  // TechLead-Delta
  'e63fa35f-8bf2-4a79-b31b-476a4b08598c': 'stepfun/step-3.5-flash:free',  // Backend-Zeta
  '266feefd-8b7d-4e32-918f-ec40aba4944a': 'stepfun/step-3.5-flash:free',  // Frontend-Eta
  '9885706a-17de-4c11-8faf-82d9185c9d1c': 'stepfun/step-3.5-flash:free',  // QA-Theta
  '4aa4998e-21b0-44cb-92bb-0f276292409b': 'stepfun/step-3.5-flash:free',  // DevOps-Iota
  '09658616-22fa-42c0-9e93-73d93897ffa6': 'stepfun/step-3.5-flash:free'   // UX-Kappa
}

// 执行智能体任务
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { agentId, task, projectPath, context } = body

    if (!agentId || !task) {
      return NextResponse.json({
        error: 'Missing required fields: agentId, task'
      }, { status: 400 })
    }

    // 获取智能体对应的模型
    const model = AGENT_MODEL_MAP[agentId]
    if (!model) {
      return NextResponse.json({
        error: 'Agent not found or not executable'
      }, { status: 404 })
    }

    // 判断是思考型还是执行型
    const isExecutor = model.includes('step-3.5')

    if (!isExecutor) {
      return NextResponse.json({
        error: 'This agent can only think, not execute. Use /api/company/agents/think instead.'
      }, { status: 400 })
    }

    // 调用OpenClaw创建执行会话
    const sessionResponse = await fetch(`${OPENCLAW_API}/api/sessions/spawn`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.OPENCLAW_API_KEY || ''}`
      },
      body: JSON.stringify({
        runtime: 'acp',  // ACP harness
        agentId: model,  // 使用模型ID作为agentId
        task: task,
        mode: 'run',  // 一次性任务
        cwd: projectPath || process.cwd(),
        model: model,
        runTimeoutSeconds: 300  // 5分钟超时
      })
    })

    if (!sessionResponse.ok) {
      const error = await sessionResponse.text()
      console.error('Failed to spawn session:', error)
      return NextResponse.json({
        error: 'Failed to create execution session',
        details: error
      }, { status: 500 })
    }

    const session = await sessionResponse.json()

    // 返回会话信息
    return NextResponse.json({
      success: true,
      sessionId: session.sessionId || session.id,
      agentId: agentId,
      model: model,
      task: task,
      status: 'running',
      message: '执行会话已创建，智能体正在工作中...',
      checkStatus: `/api/company/agents/execute/status?sessionId=${session.sessionId || session.id}`
    })

  } catch (error: any) {
    console.error('Execute agent task error:', error)
    return NextResponse.json({
      error: error.message
    }, { status: 500 })
  }
}

// 查询执行状态
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('sessionId')

    if (!sessionId) {
      return NextResponse.json({
        error: 'Missing sessionId'
      }, { status: 400 })
    }

    // 查询会话状态
    const statusResponse = await fetch(
      `${OPENCLAW_API}/api/sessions/${sessionId}/status`,
      {
        headers: {
          'Authorization': `Bearer ${process.env.OPENCLAW_API_KEY || ''}`
        }
      }
    )

    if (!statusResponse.ok) {
      return NextResponse.json({
        error: 'Failed to get session status'
      }, { status: 500 })
    }

    const status = await statusResponse.json()

    return NextResponse.json({
      success: true,
      sessionId: sessionId,
      status: status.status,
      progress: status.progress,
      output: status.output,
      files: status.files
    })

  } catch (error: any) {
    console.error('Get execution status error:', error)
    return NextResponse.json({
      error: error.message
    }, { status: 500 })
  }
}

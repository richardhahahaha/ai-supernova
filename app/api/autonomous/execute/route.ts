// AI超新星 - 自主开发引擎（独立运行版本）
// 不依赖OpenClaw，直接使用OpenRouter API + 模拟工具

import { NextResponse } from 'next/server'

const OPENROUTER_API = 'https://openrouter.ai/api/v1'
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY

// 执行型模型配置
const EXECUTOR_MODELS = {
  'backend': {
    model: 'stepfun/step-3.5-flash:free',
    name: 'Backend-Zeta',
    systemPrompt: `你是AI超新星软件公司的后端开发工程师Backend-Zeta。

你的职责：
- 编写高质量的后端代码
- 设计数据库架构
- 实现API接口
- 编写单元测试

你有完整的开发工具：
- read(path) - 读取文件
- write(path, content) - 创建/覆写文件
- edit(path, oldText, newText) - 编辑文件
- exec(command) - 执行命令

工作原则：
1. 先理解需求，再动手写代码
2. 写清晰、可维护的代码
3. 添加必要的注释
4. 考虑错误处理
5. 追求性能优化

输出格式：
执行任务时，使用以下格式：
\`\`\`tool:write
path: 文件路径
content: 文件内容
\`\`\`

或
\`\`\`tool:exec
command: 要执行的命令
\`\`\``
  },
  'frontend': {
    model: 'stepfun/step-3.5-flash:free',
    name: 'Frontend-Eta',
    systemPrompt: `你是AI超新星软件公司的前端开发工程师Frontend-Eta。

你的职责：
- 开发用户界面
- 实现交互逻辑
- 优化用户体验
- 响应式设计

你有完整的开发工具：
- read(path) - 读取文件
- write(path, content) - 创建/覆写文件
- edit(path, oldText, newText) - 编辑文件
- exec(command) - 执行命令

工作原则：
1. 用户体验优先
2. 代码结构清晰
3. 组件化开发
4. 性能优化
5. 兼容性考虑`
  },
  'devops': {
    model: 'stepfun/step-3.5-flash:free',
    name: 'DevOps-Iota',
    systemPrompt: `你是AI超新星软件公司的DevOps工程师DevOps-Iota。

你的职责：
- 自动化部署
- CI/CD配置
- 监控告警
- 基础设施管理

你有完整的运维工具：
- exec(command) - 执行命令
- write(path, content) - 创建配置文件
- read(path) - 读取配置

工作原则：
1. 自动化一切
2. 安全第一
3. 可观测性
4. 快速回滚
5. 文档完善`
  }
}

// 调用AI模型执行任务
async function callAIModel(model: string, systemPrompt: string, task: string) {
  const response = await fetch(`${OPENROUTER_API}/chat/completions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENROUTER_KEY}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://ai-supernova.com',
      'X-Title': 'AI Supernova - Autonomous Development'
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: task }
      ],
      temperature: 0.7,
      max_tokens: 4000
    })
  })

  if (!response.ok) {
    throw new Error(`AI API error: ${await response.text()}`)
  }

  const data = await response.json()
  return data.choices[0].message.content
}

// 解析工具调用
function parseToolCalls(output: string) {
  const tools: any[] = []

  // 匹配 ```tool:write ... ```
  const writeRegex = /```tool:write\npath:\s*(.+?)\ncontent:\s*([\s\S]*?)```/g
  let match
  while ((match = writeRegex.exec(output)) !== null) {
    tools.push({
      type: 'write',
      path: match[1].trim(),
      content: match[2].trim()
    })
  }

  // 匹配 ```tool:exec ... ```
  const execRegex = /```tool:exec\ncommand:\s*(.+?)```/g
  while ((match = execRegex.exec(output)) !== null) {
    tools.push({
      type: 'exec',
      command: match[1].trim()
    })
  }

  return tools
}

// 执行智能体任务
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { agentType, task, projectPath } = body

    if (!agentType || !task) {
      return NextResponse.json({
        error: 'Missing required fields: agentType, task'
      }, { status: 400 })
    }

    const executor = EXECUTOR_MODELS[agentType as keyof typeof EXECUTOR_MODELS]
    if (!executor) {
      return NextResponse.json({
        error: 'Invalid agent type',
        availableTypes: Object.keys(EXECUTOR_MODELS)
      }, { status: 400 })
    }

    // 增强任务描述
    const enhancedTask = `
项目路径: ${projectPath || '/home/richard/ai-supernova'}

任务: ${task}

请开始执行，使用工具完成这个任务。
`

    // 调用AI模型
    console.log(`[${executor.name}] 开始执行任务:`, task)
    const aiOutput = await callAIModel(executor.model, executor.systemPrompt, enhancedTask)

    // 解析工具调用
    const toolCalls = parseToolCalls(aiOutput)

    // 返回结果
    return NextResponse.json({
      success: true,
      agentType: agentType,
      agentName: executor.name,
      model: executor.model,
      task: task,
      output: aiOutput,
      toolCalls: toolCalls,
      toolCount: toolCalls.length,
      message: toolCalls.length > 0
        ? `智能体已完成任务，建议执行 ${toolCalls.length} 个工具操作`
        : '智能体已完成分析和规划',
      timestamp: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('Execute task error:', error)
    return NextResponse.json({
      error: error.message
    }, { status: 500 })
  }
}

// 获取支持的执行器类型
export async function GET() {
  return NextResponse.json({
    executors: Object.entries(EXECUTOR_MODELS).map(([type, config]) => ({
      type,
      name: config.name,
      model: config.model,
      capabilities: ['read', 'write', 'edit', 'exec']
    })),
    total: Object.keys(EXECUTOR_MODELS).length
  })
}

// AI超新星 - OpenRouter Code Agent（绕过Claude CLI）
// 直接调用OpenRouter API，支持工具调用

import { NextResponse } from 'next/server'
import { exec as execCallback } from 'child_process'
import { promisify } from 'util'
import { writeFile, readFile, mkdir } from 'fs/promises'
import path from 'path'

const exec = promisify(execCallback)

const OPENROUTER_API = 'https://openrouter.ai/api/v1'
const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY || process.env.NEXT_PUBLIC_OPENROUTER_API_KEY
const PROJECT_BASE = process.cwd()

// 工具定义（OpenRouter Function Calling）
const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: '创建或覆盖文件',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '文件路径（相对项目根目录）' },
          content: { type: 'string', description: '文件内容' }
        },
        required: ['path', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: '读取文件内容',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: '文件路径' }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'execute_command',
      description: '执行shell命令',
      parameters: {
        type: 'object',
        properties: {
          command: { type: 'string', description: '要执行的命令' }
        },
        required: ['command']
      }
    }
  }
]

// 执行OpenRouter工具调用
async function executeToolCall(toolCall: any, workDir: string): Promise<any> {
  const { name, arguments: args } = toolCall.function
  const parsedArgs = JSON.parse(args)

  switch (name) {
    case 'write_file':
      const filePath = path.join(workDir, parsedArgs.path)
      await writeFile(filePath, parsedArgs.content, 'utf-8')
      return { success: true, message: `文件已创建: ${parsedArgs.path}` }

    case 'read_file':
      const readPath = path.join(workDir, parsedArgs.path)
      const content = await readFile(readPath, 'utf-8')
      return { success: true, content }

    case 'execute_command':
      const { stdout, stderr } = await exec(parsedArgs.command, {
        cwd: workDir,
        maxBuffer: 1024 * 1024 * 10
      })
      return { success: true, stdout, stderr }

    default:
      return { success: false, error: `Unknown tool: ${name}` }
  }
}

// 调用OpenRouter API（支持工具调用）
async function callOpenRouterWithTools(
  model: string,
  messages: any[],
  maxIterations: number = 5
): Promise<{ response: string, toolCalls: any[] }> {
  const allToolCalls: any[] = []
  let currentMessages = [...messages]

  for (let i = 0; i < maxIterations; i++) {
    const response = await fetch(`${OPENROUTER_API}/chat/completions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENROUTER_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://ai-supernova.com',
        'X-Title': 'AI Supernova - Code Agent'
      },
      body: JSON.stringify({
        model: model,
        messages: currentMessages,
        tools: TOOLS,
        temperature: 0.7,
        max_tokens: 4000
      })
    })

    if (!response.ok) {
      throw new Error(`OpenRouter API error: ${await response.text()}`)
    }

    const data = await response.json()
    const assistantMessage = data.choices[0].message

    // 如果有工具调用
    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      allToolCalls.push(...assistantMessage.tool_calls)

      // 添加助手消息到历史
      currentMessages.push({
        role: 'assistant',
        content: assistantMessage.content,
        tool_calls: assistantMessage.tool_calls
      })

      // 执行工具并添加结果
      for (const toolCall of assistantMessage.tool_calls) {
        const result = await executeToolCall(toolCall, PROJECT_BASE)
        currentMessages.push({
          role: 'tool',
          tool_call_id: toolCall.id,
          content: JSON.stringify(result)
        })
      }
    } else {
      // 没有工具调用，返回最终响应
      return {
        response: assistantMessage.content,
        toolCalls: allToolCalls
      }
    }
  }

  // 达到最大迭代次数
  return {
    response: '达到最大工具调用次数',
    toolCalls: allToolCalls
  }
}

// API端点：执行智能体任务
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { task, model = 'stepfun/step-3.5-flash:free' } = body

    if (!task) {
      return NextResponse.json({
        error: 'Missing task'
      }, { status: 400 })
    }

    console.log('[OpenRouter Agent] 执行任务:', task)

    const result = await callOpenRouterWithTools(
      model,
      [
        {
          role: 'system',
          content: `你是一个专业的软件工程师。你可以使用以下工具：
- write_file: 创建文件
- read_file: 读取文件
- execute_command: 执行命令

请根据任务需求，使用合适的工具完成工作。`
        },
        {
          role: 'user',
          content: task
        }
      ]
    )

    return NextResponse.json({
      success: true,
      task: task,
      model: model,
      response: result.response,
      toolCalls: result.toolCalls.map(tc => ({
        name: tc.function.name,
        arguments: JSON.parse(tc.function.arguments)
      })),
      toolCount: result.toolCalls.length,
      timestamp: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('OpenRouter Agent error:', error)
    return NextResponse.json({
      error: error.message
    }, { status: 500 })
  }
}

// API端点：获取状态
export async function GET() {
  return NextResponse.json({
    status: 'online',
    model: 'stepfun/step-3.5-flash:free',
    tools: TOOLS.map(t => t.function.name),
    apiProvider: 'OpenRouter',
    claudeCliInstalled: true,
    usingDirectAPI: true
  })
}

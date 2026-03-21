// Backend-Zeta 增强执行器 - 真实的代码生成能力
import { NextRequest, NextResponse } from 'next/server';

const PROJECT_ROOT = '/home/richard/.openclaw/workspace/ai-supernova';

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { task, requirements, useAI } = body;

  // 如果启用AI生成（需要OpenRouter API）
  if (useAI) {
    // 调用OpenRouter生成代码
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3101',
      },
      body: JSON.stringify({
        model: 'stepfun/step-3.5-flash:free',
        messages: [
          {
            role: 'system',
            content: `你是Backend-Zeta，AI超新星的后端开发工程师。

你的职责是：
1. 根据需求生成高质量的后端代码
2. 创建必要的文件和API
3. 确保代码通过TypeScript类型检查
4. 实现完整的业务逻辑

你有以下工具可用：
- write_file(path, content): 创建文件
- execute_command(cmd): 执行命令
- type_check(): 运行TypeScript检查

项目根目录: ${PROJECT_ROOT}

生成代码时必须：
1. 完整实现功能，不要留TODO或占位符
2. 使用TypeScript类型
3. 添加必要的错误处理
4. 确保代码可编译`
          },
          {
            role: 'user',
            content: `任务: ${task}\n\n需求:\n${JSON.stringify(requirements, null, 2)}\n\n请生成完整的代码实现。`
          }
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'write_file',
              description: '创建或覆盖文件',
              parameters: {
                type: 'object',
                properties: {
                  path: { type: 'string', description: '相对于项目根目录的文件路径' },
                  content: { type: 'string', description: '文件内容' }
                },
                required: ['path', 'content']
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
                  command: { type: 'string', description: '要执行的命令' },
                  cwd: { type: 'string', description: '工作目录（可选）' }
                },
                required: ['command']
              }
            }
          }
        ],
        tool_choice: 'auto'
      })
    });

    const data = await response.json();
    
    return NextResponse.json({
      success: true,
      agent: 'Backend-Zeta',
      action: 'develop',
      output: data,
      message: 'AI代码生成完成',
      timestamp: new Date().toISOString()
    });
  }

  // 模式2：演示模式（不调用AI，返回占位数据）
  return NextResponse.json({
    success: false,
    message: '请设置 useAI: true 以启用真实代码生成',
    hint: '需要在请求中添加 { "useAI": true, "task": "...", "requirements": {...} }',
    timestamp: new Date().toISOString()
  });
}

export async function GET() {
  return NextResponse.json({
    agent: 'Backend-Zeta',
    role: '后端开发工程师',
    capabilities: [
      '代码生成（需要OpenRouter API）',
      'API实现',
      '数据库设计',
      '业务逻辑实现'
    ],
    tools: ['write_file', 'execute_command', 'type_check'],
    status: 'ready',
    note: '需要在请求中设置 useAI: true 启用真实代码生成'
  });
}

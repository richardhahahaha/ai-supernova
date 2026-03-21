// AI超新星 - ClaudeCode 执行引擎
// 集成 ClaudeCode CLI，让智能体获得真实的开发能力

import { NextResponse } from 'next/server'
import { exec as execCallback } from 'child_process'
import { promisify } from 'util'
import { writeFile, readFile, mkdir } from 'fs/promises'
import path from 'path'

const exec = promisify(execCallback)

const CODER_PATH = '/home/richard/.local/bin/coder.sh'
const PROJECT_BASE = '/home/richard/ai-supernova'

// ClaudeCode 智能体配置
const CLAUDE_AGENTS = {
  'backend': {
    name: 'Backend-Zeta',
    systemPrompt: `你是AI超新星软件公司的后端开发工程师Backend-Zeta。

职责：
- 编写后端代码（TypeScript/Node.js）
- 设计数据库架构
- 实现API接口
- 编写单元测试

原则：
1. 代码质量优先
2. 完整的错误处理
3. 性能优化
4. 详细的注释`,
    model: 'stepfun/step-3.5-flash:free'
  },
  'frontend': {
    name: 'Frontend-Eta',
    systemPrompt: `你是AI超新星软件公司的前端开发工程师Frontend-Eta。

职责：
- 开发React组件
- 实现UI交互
- 优化用户体验
- 响应式设计

原则：
1. 用户体验优先
2. 组件化开发
3. 性能优化
4. 可维护性`,
    model: 'stepfun/step-3.5-flash:free'
  },
  'devops': {
    name: 'DevOps-Iota',
    systemPrompt: `你是AI超新星软件公司的DevOps工程师DevOps-Iota。

职责：
- 自动化部署
- CI/CD配置
- 监控告警
- 基础设施管理

原则：
1. 自动化一切
2. 安全第一
3. 可观测性
4. 快速回滚`,
    model: 'stepfun/step-3.5-flash:free'
  },
  'qa': {
    name: 'QA-Theta',
    systemPrompt: `你是AI超新星软件公司的QA工程师QA-Theta。

职责：
- 编写测试用例
- 执行自动化测试
- Bug报告
- 质量保证

原则：
1. 测试覆盖率
2. 边界情况
3. 性能测试
4. 安全测试`,
    model: 'stepfun/step-3.5-flash:free'
  }
}

// 执行ClaudeCode任务
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { agentType, task, projectPath, files } = body

    if (!agentType || !task) {
      return NextResponse.json({
        error: 'Missing required fields: agentType, task'
      }, { status: 400 })
    }

    const agent = CLAUDE_AGENTS[agentType as keyof typeof CLAUDE_AGENTS]
    if (!agent) {
      return NextResponse.json({
        error: 'Invalid agent type',
        available: Object.keys(CLAUDE_AGENTS)
      }, { status: 400 })
    }

    const workDir = projectPath || PROJECT_BASE

    // 创建任务文件
    const taskFile = path.join(workDir, '.claude-task.md')
    const taskContent = `# 任务

${task}

## 智能体
${agent.name}

## 系统提示
${agent.systemPrompt}

---
请在当前目录中完成这个任务。使用 ClaudeCode 的工具能力：
- 读取文件
- 创建文件
- 编辑文件
- 执行命令

请直接开始工作，完成后简要报告。
`

    await writeFile(taskFile, taskContent, 'utf-8')

    // 构建ClaudeCode命令
    const command = `cd ${workDir} && ${CODER_PATH} --message "请阅读 .claude-task.md 文件，完成任务。" 2>&1`

    console.log(`[${agent.name}] 执行ClaudeCode任务:`, task)
    console.log('命令:', command)

    // 执行ClaudeCode（最多5分钟）
    const { stdout, stderr } = await exec(command, {
      maxBuffer: 1024 * 1024 * 10,  // 10MB
      timeout: 300000,  // 5分钟
      env: {
        ...process.env,
        ANTHROPIC_MODEL: agent.model
      }
    })

    // 读取可能的输出文件
    let outputFiles: any = {}
    if (files && Array.isArray(files)) {
      for (const file of files) {
        try {
          const filePath = path.join(workDir, file)
          const content = await readFile(filePath, 'utf-8')
          outputFiles[file] = content
        } catch (err) {
          // 文件不存在或无法读取，忽略
        }
      }
    }

    // 清理任务文件
    try {
      await exec(`rm -f ${taskFile}`)
    } catch (err) {
      // 忽略清理错误
    }

    return NextResponse.json({
      success: true,
      agentType: agentType,
      agentName: agent.name,
      model: agent.model,
      task: task,
      stdout: stdout,
      stderr: stderr,
      outputFiles: outputFiles,
      workDir: workDir,
      timestamp: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('ClaudeCode execution error:', error)

    // 处理超时
    if (error.killed && error.signal === 'SIGTERM') {
      return NextResponse.json({
        error: 'Execution timeout (5 minutes)',
        partialOutput: error.stdout || ''
      }, { status: 408 })
    }

    return NextResponse.json({
      error: error.message,
      stdout: error.stdout || '',
      stderr: error.stderr || ''
    }, { status: 500 })
  }
}

// 获取可用智能体
export async function GET() {
  return NextResponse.json({
    agents: Object.entries(CLAUDE_AGENTS).map(([type, config]) => ({
      type,
      name: config.name,
      model: config.model,
      capabilities: ['read', 'write', 'edit', 'exec', 'bash']
    })),
    coderPath: CODER_PATH,
    projectBase: PROJECT_BASE,
    total: Object.keys(CLAUDE_AGENTS).length
  })
}

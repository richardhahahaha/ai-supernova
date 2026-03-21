// AI超新星 - ClaudeCode 工作流
// 使用ClaudeCode完成完整的开发任务

import { NextResponse } from 'next/server'
import { exec as execCallback } from 'child_process'
import { promisify } from 'util'
import { writeFile, readFile } from 'fs/promises'
import path from 'path'

const exec = promisify(execCallback)

const CODER_PATH = '/home/richard/.local/bin/coder.sh'
const PROJECT_BASE = '/home/richard/ai-supernova'

// 预定义工作流
const WORKFLOWS = {
  'create-component': {
    name: '创建React组件',
    agent: 'frontend',
    task: `创建一个React组件。

要求：
1. 使用TypeScript
2. 使用Tailwind CSS
3. Props类型定义
4. 组件文档注释

请创建组件文件并展示用法示例。`,
    outputFiles: ['components/NewComponent.tsx']
  },
  'create-api': {
    name: '创建API路由',
    agent: 'backend',
    task: `创建一个Next.js API路由。

要求：
1. RESTful设计
2. 错误处理
3. 输入验证
4. TypeScript类型

请创建API文件并测试。`,
    outputFiles: ['app/api/new/route.ts']
  },
  'refactor-code': {
    name: '代码重构',
    agent: 'backend',
    task: `重构现有代码。

要求：
1. 提升代码质量
2. 优化性能
3. 改进可读性
4. 添加注释

请分析并重构指定的代码文件。`,
    outputFiles: []
  },
  'write-tests': {
    name: '编写测试',
    agent: 'qa',
    task: `为指定代码编写测试用例。

要求：
1. Jest + Testing Library
2. 覆盖主要场景
3. 边界情况测试
4. 清晰的测试描述`,
    outputFiles: []
  }
}

// 执行工作流
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { workflow, customTask, projectPath } = body

    // 获取工作流配置
    const workflowConfig = WORKFLOWS[workflow as keyof typeof WORKFLOWS]

    if (!workflowConfig && !customTask) {
      return NextResponse.json({
        error: 'Invalid workflow or missing customTask',
        available: Object.keys(WORKFLOWS)
      }, { status: 400 })
    }

    const workDir = projectPath || PROJECT_BASE
    const agentType = workflowConfig?.agent || 'backend'
    const task = customTask || workflowConfig.task

    // 创建详细的任务文件
    const taskFile = path.join(workDir, '.claude-workflow.md')
    const taskContent = `# ClaudeCode 工作流任务

## 工作流
${workflow || 'custom'}

## 任务描述
${task}

## 项目路径
${workDir}

## 要求
1. 分析现有代码结构
2. 规划实现方案
3. 编写代码
4. 测试验证
5. 简要报告

---
请开始工作。完成后提供简洁的总结。
`

    await writeFile(taskFile, taskContent, 'utf-8')

    // 执行ClaudeCode
    const command = `cd ${workDir} && ${CODER_PATH} --message "请阅读 .claude-workflow.md，完成任务" 2>&1`

    console.log(`[ClaudeCode] 执行工作流:`, workflow || 'custom')

    const { stdout, stderr } = await exec(command, {
      maxBuffer: 1024 * 1024 * 10,
      timeout: 300000,  // 5分钟
      env: {
        ...process.env,
        ANTHROPIC_MODEL: 'stepfun/step-3.5-flash:free'
      }
    })

    // 收集输出文件
    const outputFiles: any = {}
    if (workflowConfig?.outputFiles) {
      for (const file of workflowConfig.outputFiles) {
        try {
          const filePath = path.join(workDir, file)
          const content = await readFile(filePath, 'utf-8')
          outputFiles[file] = content
        } catch (err) {
          // 文件不存在
        }
      }
    }

    // 清理
    try {
      await exec(`rm -f ${taskFile}`)
    } catch (err) {}

    return NextResponse.json({
      success: true,
      workflow: workflow || 'custom',
      task: task,
      agent: agentType,
      stdout: stdout,
      stderr: stderr,
      outputFiles: outputFiles,
      workDir: workDir,
      timestamp: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('ClaudeCode workflow error:', error)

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

// 获取可用工作流
export async function GET() {
  return NextResponse.json({
    workflows: Object.entries(WORKFLOWS).map(([id, config]) => ({
      id,
      name: config.name,
      agent: config.agent,
      outputFiles: config.outputFiles
    })),
    total: Object.keys(WORKFLOWS).length,
    coderPath: CODER_PATH
  })
}

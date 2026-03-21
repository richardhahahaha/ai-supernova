// AI超新星 - 工具执行器
// 实际执行智能体生成的工具调用

import { NextResponse } from 'next/server'
import { writeFile, readFile } from 'fs/promises'
import { exec as execCallback } from 'child_process'
import { promisify } from 'util'

const exec = promisify(execCallback)

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { toolCalls, projectPath } = body

    if (!toolCalls || !Array.isArray(toolCalls)) {
      return NextResponse.json({
        error: 'Invalid toolCalls'
      }, { status: 400 })
    }

    const results = []
    const basePath = projectPath || '/home/richard/ai-supernova'

    for (const tool of toolCalls) {
      try {
        let result: any = {
          tool: tool.type,
          success: false
        }

        switch (tool.type) {
          case 'write':
            // 写文件
            const filePath = `${basePath}/${tool.path}`
            await writeFile(filePath, tool.content, 'utf-8')
            result.success = true
            result.path = filePath
            result.message = `文件已创建: ${tool.path}`
            break

          case 'read':
            // 读文件
            const readPath = `${basePath}/${tool.path}`
            const content = await readFile(readPath, 'utf-8')
            result.success = true
            result.content = content
            result.message = `文件已读取: ${tool.path}`
            break

          case 'exec':
            // 执行命令
            const { stdout, stderr } = await exec(tool.command, {
              cwd: basePath,
              maxBuffer: 1024 * 1024 * 10  // 10MB
            })
            result.success = true
            result.stdout = stdout
            result.stderr = stderr
            result.message = `命令已执行: ${tool.command}`
            break

          default:
            result.error = `Unknown tool type: ${tool.type}`
        }

        results.push(result)

      } catch (error: any) {
        results.push({
          tool: tool.type,
          success: false,
          error: error.message
        })
      }
    }

    const successCount = results.filter(r => r.success).length

    return NextResponse.json({
      success: successCount === results.length,
      total: results.length,
      succeeded: successCount,
      failed: results.length - successCount,
      results: results,
      timestamp: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('Tool executor error:', error)
    return NextResponse.json({
      error: error.message
    }, { status: 500 })
  }
}

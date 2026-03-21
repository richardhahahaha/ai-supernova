// 智能体执行工具 - 赋予智能体真实的代码执行能力
import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs/promises';
import * as path from 'path';

const execAsync = promisify(exec);
const PROJECT_ROOT = process.env.PROJECT_ROOT || '/home/richard/.openclaw/workspace/ai-supernova';

// 工具定义
const TOOLS = {
  // 文件操作
  write_file: async (filePath: string, content: string) => {
    const fullPath = path.isAbsolute(filePath) ? filePath : path.join(PROJECT_ROOT, filePath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, 'utf-8');
    return { success: true, path: fullPath };
  },

  read_file: async (filePath: string) => {
    const fullPath = path.isAbsolute(filePath) ? filePath : path.join(PROJECT_ROOT, filePath);
    const content = await fs.readFile(fullPath, 'utf-8');
    return { success: true, content };
  },

  // 命令执行（使用exec，更简单可靠）
  execute_command: async (command: string, cwd: string = '.', stdin?: string) => {
    const workDir = path.isAbsolute(cwd) ? cwd : path.join(PROJECT_ROOT, cwd);
    
    console.log('[agent-tools] 执行命令:', command.substring(0, 100));
    console.log('[agent-tools] 工作目录:', workDir);
    
    try {
      // 如果有stdin，先写入临时文件
      let fullCommand = command;
      if (stdin) {
        const stdinFile = `/tmp/stdin-${Date.now()}.txt`;
        await fs.writeFile(stdinFile, stdin, 'utf-8');
        fullCommand = `cat ${stdinFile} | ${command}`;
      }
      
      const { stdout, stderr } = await execAsync(fullCommand, {
        cwd: workDir,
        maxBuffer: 1024 * 1024 * 10,  // 10MB
        timeout: 180000  // 3分钟
      });
      
      console.log('[agent-tools] 成功，stdout长度:', stdout.length);
      
      return {
        success: true,
        stdout,
        stderr,
        exitCode: 0
      };
    } catch (error: any) {
      console.log('[agent-tools] 失败:', error.message);
      return {
        success: false,
        stdout: error.stdout || '',
        stderr: error.stderr || error.message,
        exitCode: error.code || 1
      };
    }
  },

  // 类型检查
  type_check: async () => {
    try {
      const { stdout } = await execAsync('npx tsc --noEmit', {
        cwd: PROJECT_ROOT,
        timeout: 60000
      });
      return { success: true, errors: [], stdout };
    } catch (error: any) {
      return { 
        success: false, 
        errors: error.stdout?.split('\n').filter((l: string) => l.includes('error TS')) || [],
        stdout: error.stdout 
      };
    }
  },

  // 构建项目
  build_project: async () => {
    try {
      const { stdout } = await execAsync('npm run build', {
        cwd: PROJECT_ROOT,
        timeout: 120000
      });
      return { success: true, stdout };
    } catch (error: any) {
      return { success: false, error: error.stdout || error.message };
    }
  },

  // 检查文件是否存在
  file_exists: async (filePath: string) => {
    const fullPath = path.isAbsolute(filePath) ? filePath : path.join(PROJECT_ROOT, filePath);
    try {
      await fs.access(fullPath);
      return { success: true, exists: true };
    } catch {
      return { success: true, exists: false };
    }
  }
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tool, params, agentId } = body;

    // 权限验证
    const executionAgents = ['Backend-Zeta', 'Frontend-Eta', 'DevOps-Iota', 'QA-Theta', 'TechLead-Epsilon'];
    if (!executionAgents.includes(agentId)) {
      return NextResponse.json({
        success: false,
        error: `智能体 ${agentId} 没有执行权限`,
        allowedAgents: executionAgents
      }, { status: 403 });
    }

    // 执行工具
    let result;
    switch (tool) {
      case 'write_file':
        result = await TOOLS.write_file(params.path, params.content);
        break;
      case 'read_file':
        result = await TOOLS.read_file(params.path);
        break;
      case 'execute_command':
        result = await TOOLS.execute_command(params.command, params.cwd, params.stdin);
        break;
      case 'type_check':
        result = await TOOLS.type_check();
        break;
      case 'build_project':
        result = await TOOLS.build_project();
        break;
      case 'file_exists':
        result = await TOOLS.file_exists(params.path);
        break;
      default:
        return NextResponse.json({
          success: false,
          error: `Unknown tool: ${tool}`,
          availableTools: Object.keys(TOOLS)
        }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      tool,
      agentId,
      result
    });
  } catch (error: any) {
    console.error('[Agent Tools] Error:', error);
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json({
    availableTools: Object.keys(TOOLS),
    allowedAgents: ['Backend-Zeta', 'Frontend-Eta', 'DevOps-Iota', 'QA-Theta', 'TechLead-Epsilon']
  });
}

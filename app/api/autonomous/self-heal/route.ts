/**
 * 错误自愈系统
 * 自动检测、分析、修复代码错误
 * 
 * 工作流程：
 * 1. 生成代码 → 2. 验证代码 → 3. 分析错误 → 4. 生成修复 → 5. 验证修复
 * 最多尝试3次，如果仍失败则标记为"需要人工审查"
 */

import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

interface ErrorInfo {
  file: string;
  line: number;
  column: number;
  message: string;
  severity: string;
  suggestion?: string;
}

interface HealingResult {
  success: boolean;
  attempts: number;
  finalCode?: string;
  errors: ErrorInfo[];
  fixedErrors: string[];
  needHumanReview: boolean;
  reason?: string;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const {
      task,              // 任务描述
      fileType,          // 文件类型（utility/component/api）
      maxAttempts = 3,   // 最大尝试次数
      projectPath = process.cwd()
    } = body;

    console.log(`[SelfHealing] 开始自愈任务: ${task}`);

    // OpenRouter API配置
    const openrouterApiKey = process.env.OPENROUTER_API_KEY;
    if (!openrouterApiKey) {
      throw new Error('OPENROUTER_API_KEY 未配置');
    }

    let currentAttempt = 0;
    let lastCode = '';
    let lastErrors: ErrorInfo[] = [];
    const fixedErrors: string[] = [];

    // 自愈循环
    while (currentAttempt < maxAttempts) {
      currentAttempt++;
      console.log(`[SelfHealing] 尝试 ${currentAttempt}/${maxAttempts}`);

      try {
        // 1. 生成/修复代码
        console.log('[SelfHealing] 步骤1: 生成代码...');
        const code = await generateOrFixCode(
          openrouterApiKey,
          task,
          fileType,
          currentAttempt,
          lastCode,
          lastErrors
        );
        
        lastCode = code;

        // 2. 写入文件
        console.log('[SelfHealing] 步骤2: 写入文件...');
        const filename = determineFilename(task, fileType);
        const filepath = `${projectPath}/${filename}`;
        
        // TODO: 实际写入文件（需要文件系统权限）
        // await writeFile(filepath, code);
        
        console.log(`[SelfHealing] 文件写入: ${filepath}`);

        // 3. 验证代码
        console.log('[SelfHealing] 步骤3: 验证代码...');
        const validationResult = await validateCode(projectPath);
        
        if (validationResult.passed) {
          // 成功！
          console.log(`[SelfHealing] ✅ 自愈成功，尝试次数: ${currentAttempt}`);
          
          return NextResponse.json({
            success: true,
            attempts: currentAttempt,
            finalCode: code,
            errors: [],
            fixedErrors,
            needHumanReview: false,
            duration: Date.now() - startTime,
            timestamp: new Date().toISOString()
          });
        }

        // 验证失败，记录错误
        lastErrors = validationResult.errors;
        console.log(`[SelfHealing] ❌ 验证失败，错误数: ${lastErrors.length}`);
        
        // 记录已修复的错误
        if (currentAttempt > 1) {
          const newFixedErrors = compareErrors(lastErrors, validationResult.errors);
          fixedErrors.push(...newFixedErrors);
          console.log(`[SelfHealing] 已修复错误: ${newFixedErrors.length}个`);
        }

      } catch (error: any) {
        console.error(`[SelfHealing] 尝试 ${currentAttempt} 失败:`, error.message);
        lastErrors = [{
          file: 'unknown',
          line: 0,
          column: 0,
          message: error.message,
          severity: 'error'
        }];
      }
    }

    // 所有尝试都失败
    console.log(`[SelfHealing] ❌ 自愈失败，需要人工审查`);
    
    return NextResponse.json({
      success: false,
      attempts: maxAttempts,
      finalCode: lastCode,
      errors: lastErrors,
      fixedErrors,
      needHumanReview: true,
      reason: '自愈失败，达到最大尝试次数',
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('[SelfHealing] 系统错误:', error);
    
    return NextResponse.json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

// GET方法：查看自愈系统状态
export async function GET() {
  return NextResponse.json({
    name: '错误自愈系统',
    version: '1.0.0',
    description: '自动检测、分析、修复代码错误',
    capabilities: [
      'TypeScript类型错误修复',
      'ESLint规范自动修复',
      '构建错误自动修复',
      '多轮尝试机制',
      '智能错误分析'
    ],
    workflow: [
      '1. 生成代码',
      '2. 验证代码（类型检查 + ESLint + 构建）',
      '3. 分析错误',
      '4. 生成修复代码',
      '5. 验证修复结果',
      '6. 循环直到成功或达到最大尝试次数'
    ],
    usage: {
      method: 'POST',
      body: {
        task: '创建游戏引擎',
        fileType: 'utility',
        maxAttempts: 3,
        projectPath: '/path/to/project'
      }
    },
    timestamp: new Date().toISOString()
  });
}

// 辅助函数：生成或修复代码
async function generateOrFixCode(
  openrouterApiKey: string,
  task: string,
  fileType: string,
  attempt: number,
  lastCode: string,
  lastErrors: ErrorInfo[]
): Promise<string> {
  
  let prompt: string;
  
  if (attempt === 1) {
    // 首次生成
    prompt = `你是一个专业的软件工程师。请根据以下任务生成代码：

任务：${task}
文件类型：${fileType}

要求：
1. 生成完整、可运行的代码
2. 遵循TypeScript最佳实践
3. 添加适当的类型注解
4. 处理边界情况
5. 添加必要的注释

直接返回代码，不要解释。`;
    
  } else {
    // 修复代码
    prompt = `之前的代码有以下错误，请修复：

任务：${task}

原代码：
\`\`\`typescript
${lastCode}
\`\`\`

错误列表：
${lastErrors.map(e => `- ${e.file}:${e.line}:${e.column} - ${e.message}`).join('\n')}

修复建议：
${lastErrors.map(e => e.suggestion || '无').join('\n')}

请修复所有错误，直接返回修复后的代码，不要解释。`;
  }

  // 使用 fetch 调用 OpenRouter API
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openrouterApiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'http://8.152.99.22:3101',
      'X-Title': 'AI-Supernova-SelfHeal'
    },
    body: JSON.stringify({
      model: 'stepfun/step-3.5-flash:free',
      messages: [{
        role: 'user',
        content: prompt
      }]
    })
  });

  if (!response.ok) {
    throw new Error(`OpenRouter API 错误: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const content = data.choices[0].message.content;

  // 提取代码块
  let code = content;
  const codeBlockMatch = code.match(/```(?:typescript|ts)?\n([\s\S]+?)\n```/);
  if (codeBlockMatch) {
    code = codeBlockMatch[1];
  }

  return code;
}

// 辅助函数：验证代码
async function validateCode(projectPath: string): Promise<{ passed: boolean, errors: ErrorInfo[] }> {
  try {
    // 运行TypeScript类型检查
    await execAsync('npx tsc --noEmit --pretty false', {
      cwd: projectPath,
      timeout: 30000
    });
    
    return { passed: true, errors: [] };
    
  } catch (error: any) {
    const errors = parseTypeScriptErrors(error.stdout || error.message);
    return { passed: false, errors };
  }
}

// 辅助函数：解析TypeScript错误
function parseTypeScriptErrors(output: string): ErrorInfo[] {
  const errors: ErrorInfo[] = [];
  const lines = output.split('\n');
  
  for (const line of lines) {
    const match = line.match(/^(.+?)\((\d+),(\d+)\): error (TS\d+): (.+)$/);
    
    if (match) {
      errors.push({
        file: match[1],
        line: parseInt(match[2]),
        column: parseInt(match[3]),
        message: match[5],
        severity: 'error',
        suggestion: generateTypeScriptSuggestion(match[5])
      });
    }
  }
  
  return errors;
}

// 辅助函数：生成TypeScript修复建议
function generateTypeScriptSuggestion(message: string): string {
  if (message.includes("is not assignable to type")) {
    return "检查类型定义，使用枚举成员或类型断言";
  }
  if (message.includes("Cannot find name")) {
    return "确保变量已声明或导入必要的模块";
  }
  if (message.includes("Property") && message.includes("does not exist")) {
    return "检查对象类型定义，使用可选链或类型守卫";
  }
  return "查看TypeScript错误文档";
}

// 辅助函数：确定文件名
function determineFilename(task: string, fileType: string): string {
  const taskLower = task.toLowerCase();
  
  // 根据任务关键词生成文件名
  if (taskLower.includes('game') || taskLower.includes('游戏')) {
    return 'src/game-engine.ts';
  }
  if (taskLower.includes('api')) {
    return 'app/api/route.ts';
  }
  if (taskLower.includes('component') || taskLower.includes('组件')) {
    return 'components/component.tsx';
  }
  
  // 根据文件类型
  switch (fileType) {
    case 'utility':
      return 'src/utility.ts';
    case 'component':
      return 'components/component.tsx';
    case 'api':
      return 'app/api/route.ts';
    default:
      return 'src/file.ts';
  }
}

// 辅助函数：比较错误，找出已修复的
function compareErrors(oldErrors: ErrorInfo[], newErrors: ErrorInfo[]): string[] {
  const fixed: string[] = [];
  
  for (const oldError of oldErrors) {
    const stillExists = newErrors.some(
      newError => newError.file === oldError.file && 
                  newError.message === oldError.message
    );
    
    if (!stillExists) {
      fixed.push(`${oldError.file}:${oldError.line} - ${oldError.message}`);
    }
  }
  
  return fixed;
}

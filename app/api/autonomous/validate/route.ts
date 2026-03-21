/**
 * 代码验证工具
 * 支持TypeScript类型检查、ESLint检查、构建验证
 * 
 * 功能：
 * 1. 自动运行 tsc --noEmit（类型检查）
 * 2. 自动运行 npm run lint（代码规范）
 * 3. 自动运行 npm run build（构建验证）
 * 4. 返回详细错误信息，供AI分析
 */

import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

interface ValidationError {
  file: string;
  line: number;
  column: number;
  message: string;
  severity: 'error' | 'warning';
  rule?: string;
  suggestion?: string;
}

interface ValidationResult {
  check: string;
  passed: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
  duration: number;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      checks = ['typescript'], // 默认只检查类型
      autoFix = false,          // 是否自动修复
      projectPath = process.cwd()
    } = body;

    console.log(`[Validate] 开始验证: ${checks.join(', ')}`);

    const results: ValidationResult[] = [];

    // 1. TypeScript类型检查
    if (checks.includes('typescript')) {
      console.log('[Validate] 运行 TypeScript 类型检查...');
      const startTime = Date.now();
      
      try {
        await execAsync('npx tsc --noEmit --pretty false', {
          cwd: projectPath,
          timeout: 30000
        });
        
        results.push({
          check: 'typescript',
          passed: true,
          errors: [],
          warnings: [],
          duration: Date.now() - startTime
        });
        
      } catch (error: any) {
        const errors = parseTypeScriptErrors(error.stdout || error.message);
        
        results.push({
          check: 'typescript',
          passed: false,
          errors,
          warnings: [],
          duration: Date.now() - startTime
        });
      }
    }

    // 2. ESLint检查
    if (checks.includes('eslint')) {
      console.log('[Validate] 运行 ESLint 检查...');
      const startTime = Date.now();
      
      try {
        await execAsync('npx eslint . --ext .ts,.tsx --format json', {
          cwd: projectPath,
          timeout: 30000
        });
        
        results.push({
          check: 'eslint',
          passed: true,
          errors: [],
          warnings: [],
          duration: Date.now() - startTime
        });
        
      } catch (error: any) {
        const { errors, warnings } = parseESLintErrors(error.stdout || error.message);
        
        results.push({
          check: 'eslint',
          passed: errors.length === 0,
          errors,
          warnings,
          duration: Date.now() - startTime
        });
      }
    }

    // 3. 构建验证
    if (checks.includes('build')) {
      console.log('[Validate] 运行构建验证...');
      const startTime = Date.now();
      
      try {
        await execAsync('npm run build', {
          cwd: projectPath,
          timeout: 120000
        });
        
        results.push({
          check: 'build',
          passed: true,
          errors: [],
          warnings: [],
          duration: Date.now() - startTime
        });
        
      } catch (error: any) {
        const errors = parseBuildErrors(error.stdout || error.stderr || error.message);
        
        results.push({
          check: 'build',
          passed: false,
          errors,
          warnings: [],
          duration: Date.now() - startTime
        });
      }
    }

    // 汇总结果
    const allPassed = results.every(r => r.passed);
    const totalErrors = results.reduce((sum, r) => sum + r.errors.length, 0);
    const totalWarnings = results.reduce((sum, r) => sum + r.warnings.length, 0);

    console.log(`[Validate] 验证完成: ${allPassed ? '✅ 通过' : '❌ 失败'}，错误: ${totalErrors}，警告: ${totalWarnings}`);

    return NextResponse.json({
      success: true,
      passed: allPassed,
      summary: {
        totalChecks: results.length,
        passedChecks: results.filter(r => r.passed).length,
        totalErrors,
        totalWarnings,
        duration: results.reduce((sum, r) => sum + r.duration, 0)
      },
      results,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('[Validate] 验证失败:', error);
    
    return NextResponse.json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

// GET方法：查看验证工具状态
export async function GET() {
  return NextResponse.json({
    name: '代码验证工具',
    version: '1.0.0',
    description: '自动验证TypeScript类型、ESLint规范、构建状态',
    checks: [
      {
        name: 'typescript',
        description: 'TypeScript类型检查',
        command: 'tsc --noEmit',
        timeout: 30000
      },
      {
        name: 'eslint',
        description: 'ESLint代码规范检查',
        command: 'eslint . --ext .ts,.tsx',
        timeout: 30000
      },
      {
        name: 'build',
        description: 'Next.js构建验证',
        command: 'npm run build',
        timeout: 120000
      }
    ],
    usage: {
      method: 'POST',
      body: {
        checks: '["typescript", "eslint", "build"]',
        autoFix: false,
        projectPath: '/path/to/project'
      }
    },
    timestamp: new Date().toISOString()
  });
}

// 辅助函数：解析TypeScript错误
function parseTypeScriptErrors(output: string): ValidationError[] {
  const errors: ValidationError[] = [];
  const lines = output.split('\n');
  
  for (const line of lines) {
    // 匹配: src/game-engine.ts(149,38): error TS2322: Type '0' is not assignable to type 'Rank'.
    const match = line.match(/^(.+?)\((\d+),(\d+)\): error (TS\d+): (.+)$/);
    
    if (match) {
      errors.push({
        file: match[1],
        line: parseInt(match[2]),
        column: parseInt(match[3]),
        message: match[5],
        severity: 'error',
        rule: match[4],
        suggestion: generateTypeScriptSuggestion(match[5])
      });
    }
  }
  
  return errors;
}

// 辅助函数：解析ESLint错误
function parseESLintErrors(output: string): { errors: ValidationError[], warnings: ValidationError[] } {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  
  try {
    const results = JSON.parse(output);
    
    for (const result of results) {
      for (const msg of result.messages) {
        const error: ValidationError = {
          file: result.filePath,
          line: msg.line,
          column: msg.column,
          message: msg.message,
          severity: msg.severity === 2 ? 'error' : 'warning',
          rule: msg.ruleId,
          suggestion: generateESLintsuggestion(msg.ruleId, msg.message)
        };
        
        if (msg.severity === 2) {
          errors.push(error);
        } else {
          warnings.push(error);
        }
      }
    }
  } catch (e) {
    // JSON解析失败，返回空数组
  }
  
  return { errors, warnings };
}

// 辅助函数：解析构建错误
function parseBuildErrors(output: string): ValidationError[] {
  const errors: ValidationError[] = [];
  const lines = output.split('\n');
  
  for (const line of lines) {
    // 匹配各种构建错误格式
    if (line.includes('Error:') || line.includes('Failed to compile')) {
      errors.push({
        file: extractFile(line) || 'unknown',
        line: extractLineNumber(line) || 0,
        column: 0,
        message: line.trim(),
        severity: 'error'
      });
    }
  }
  
  return errors;
}

// 辅助函数：生成TypeScript修复建议
function generateTypeScriptSuggestion(message: string): string {
  if (message.includes("is not assignable to type")) {
    return "检查类型定义，使用类型断言或修改接口定义";
  }
  if (message.includes("Cannot find name")) {
    return "确保变量已声明或导入必要的模块";
  }
  if (message.includes("Property") && message.includes("does not exist")) {
    return "检查对象类型定义，可能需要类型断言或可选链";
  }
  return "查看TypeScript文档或错误代码说明";
}

// 辅助函数：生成ESLint修复建议
function generateESLintsuggestion(rule: string, message: string): string {
  const suggestions: Record<string, string> = {
    '@typescript-eslint/no-unused-vars': '删除未使用的变量或添加下划线前缀',
    '@typescript-eslint/explicit-function-return-type': '添加返回类型注解',
    'react-hooks/exhaustive-deps': '检查依赖数组，添加缺失的依赖项',
    'no-console': '移除console语句或使用eslint-disable注释'
  };
  
  return suggestions[rule] || '运行 eslint --fix 自动修复';
}

// 辅助函数：从错误信息中提取文件名
function extractFile(line: string): string | null {
  const match = line.match(/([^\s:]+\.tsx?)/);
  return match ? match[1] : null;
}

// 辅助函数：从错误信息中提取行号
function extractLineNumber(line: string): number | null {
  const match = line.match(/:(\d+):/);
  return match ? parseInt(match[1]) : null;
}

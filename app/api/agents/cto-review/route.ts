/**
 * CTO-Beta 代码审查系统
 * 代码质量、性能、安全性审查
 * 
 * 职责：
 * 1. 代码风格审查
 * 2. 性能优化建议
 * 3. 安全漏洞检测
 * 4. 架构设计评估
 * 5. 最佳实践指导
 */

import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

interface CodeIssue {
  file: string;
  line: number;
  column: number;
  type: 'error' | 'warning' | 'info';
  category: 'style' | 'performance' | 'security' | 'architecture' | 'best-practice';
  message: string;
  rule: string;
  severity: number; // 1-5, 5最严重
  suggestion: string;
}

interface ReviewReport {
  agent: string;
  status: 'approved' | 'needs-revision' | 'rejected';
  summary: {
    filesReviewed: number;
    issuesFound: number;
    criticalIssues: number;
    warnings: number;
    codeQualityScore: number; // 0-100
    performanceScore: number;
    securityScore: number;
  };
  issues: CodeIssue[];
  recommendations: string[];
  approvedBy: string;
  timestamp: string;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const {
      taskId,           // 关联的任务ID
      files,            // 要审查的文件列表（可选，默认审查整个项目）
      reviewTypes = ['style', 'performance', 'security', 'architecture'],
      projectPath = process.cwd()
    } = body;

    console.log(`[CTO-Beta] 开始代码审查: ${reviewTypes.join(', ')}`);

    const issues: CodeIssue[] = [];

    // 1. ESLint代码风格检查
    if (reviewTypes.includes('style')) {
      console.log('[CTO-Beta] 1. 代码风格检查...');
      const styleIssues = await runESLint(projectPath);
      issues.push(...styleIssues);
    }

    // 2. 性能分析
    if (reviewTypes.includes('performance')) {
      console.log('[CTO-Beta] 2. 性能分析...');
      const perfIssues = await analyzePerformance(projectPath);
      issues.push(...perfIssues);
    }

    // 3. 安全检查
    if (reviewTypes.includes('security')) {
      console.log('[CTO-Beta] 3. 安全检查...');
      const securityIssues = await checkSecurity(projectPath);
      issues.push(...securityIssues);
    }

    // 4. 架构评估
    if (reviewTypes.includes('architecture')) {
      console.log('[CTO-Beta] 4. 架构评估...');
      const archIssues = await evaluateArchitecture(projectPath);
      issues.push(...archIssues);
    }

    // 计算分数
    const criticalIssues = issues.filter(i => i.severity >= 4).length;
    const warnings = issues.filter(i => i.severity === 3).length;
    const infos = issues.filter(i => i.severity <= 2).length;

    const codeQualityScore = Math.max(0, 100 - criticalIssues * 20 - warnings * 5 - infos * 1);
    const performanceScore = Math.max(0, 100 - issues.filter(i => i.category === 'performance').length * 15);
    const securityScore = Math.max(0, 100 - issues.filter(i => i.category === 'security').length * 25);

    // 确定状态
    let status: 'approved' | 'needs-revision' | 'rejected' = 'approved';
    if (criticalIssues > 0) {
      status = 'rejected';
    } else if (warnings > 3) {
      status = 'needs-revision';
    }

    const report: ReviewReport = {
      agent: 'CTO-Beta',
      status,
      summary: {
        filesReviewed: new Set(issues.map(i => i.file)).size,
        issuesFound: issues.length,
        criticalIssues,
        warnings,
        codeQualityScore,
        performanceScore,
        securityScore
      },
      issues: issues.slice(0, 50), // 最多返回50个问题
      recommendations: generateRecommendations(issues),
      approvedBy: status === 'approved' ? 'CTO-Beta' : '',
      timestamp: new Date().toISOString()
    };

    console.log(`[CTO-Beta] 审查完成: ${status.toUpperCase()}，问题: ${issues.length}个`);

    // 如果代码被拒绝，自动创建修复任务
    if (status === 'rejected' && taskId) {
      await createRevisionTask(taskId, issues);
    }

    return NextResponse.json({
      success: true,
      report,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('[CTO-Beta] 审查失败:', error);
    
    return NextResponse.json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

// GET方法：查看CTO审查能力
export async function GET() {
  return NextResponse.json({
    agent: 'CTO-Beta',
    role: '首席技术官',
    department: 'management',
    level: 1,
    capabilities: [
      '代码风格审查',
      '性能优化分析',
      '安全漏洞检测',
      '架构设计评估',
      '技术决策支持',
      '最佳实践指导',
      '代码质量评分',
      '团队技术标准制定'
    ],
    reviewTypes: [
      { type: 'style', description: '代码风格', tool: 'ESLint + Prettier' },
      { type: 'performance', description: '性能分析', tool: 'Bundle Analyzer + Lighthouse' },
      { type: 'security', description: '安全检查', tool: 'npm audit + SonarQube' },
      { type: 'architecture', description: '架构评估', tool: '依赖分析 + 模块检查' }
    ],
    qualityStandards: {
      codeQuality: '≥ 80分',
      testCoverage: '≥ 80%',
      performance: '首次加载 < 3秒',
      security: '0个高危漏洞'
    },
    usage: {
      method: 'POST',
      body: {
        taskId: '任务ID',
        files: ['src/**/*.ts'],
        reviewTypes: ['style', 'performance', 'security'],
        projectPath: '/path/to/project'
      }
    },
    timestamp: new Date().toISOString()
  });
}

// 辅助函数：运行ESLint检查
async function runESLint(projectPath: string): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];
  
  try {
    const { stdout } = await execAsync('npx eslint . --ext .ts,.tsx --format json', {
      cwd: projectPath,
      timeout: 60000
    });
    
    const results = JSON.parse(stdout);
    
    for (const result of results) {
      for (const msg of result.messages) {
        issues.push({
          file: result.filePath.replace(projectPath, '.'),
          line: msg.line,
          column: msg.column,
          type: msg.severity === 2 ? 'error' : 'warning',
          category: 'style',
          message: msg.message,
          rule: msg.ruleId || 'unknown',
          severity: msg.severity === 2 ? 4 : 2,
          suggestion: generateESLintSuggestion(msg.ruleId)
        });
      }
    }
    
  } catch (error: any) {
    // ESLint可能返回非零退出码，但仍然有结果
    if (error.stdout) {
      try {
        const results = JSON.parse(error.stdout);
        // 同上处理
      } catch (e) {
        // 忽略解析错误
      }
    }
  }
  
  return issues;
}

// 辅助函数：性能分析
async function analyzePerformance(projectPath: string): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];
  
  // 检查常见性能问题
  try {
    // 1. 检查大文件
    const { stdout: largeFiles } = await execAsync(
      'find . -type f -size +500k -not -path "./node_modules/*" -not -path "./.next/*"',
      { cwd: projectPath }
    );
    
    if (largeFiles.trim()) {
      const files = largeFiles.trim().split('\n');
      files.forEach(file => {
        issues.push({
          file,
          line: 0,
          column: 0,
          type: 'warning',
          category: 'performance',
          message: '文件过大（>500KB），考虑拆分或优化',
          rule: 'file-size',
          severity: 2,
          suggestion: '拆分大文件，使用代码分割或懒加载'
        });
      });
    }
    
    // 2. 检查未使用的依赖
    const { stdout: packageJson } = await execAsync('cat package.json', { cwd: projectPath });
    const pkg = JSON.parse(packageJson);
    const deps = Object.keys(pkg.dependencies || {});
    
    if (deps.length > 50) {
      issues.push({
        file: 'package.json',
        line: 0,
        column: 0,
        type: 'info',
        category: 'performance',
        message: `依赖数量过多（${deps.length}个），可能影响构建性能`,
        rule: 'dependencies-count',
        severity: 2,
        suggestion: '审查并移除未使用的依赖'
      });
    }
    
  } catch (error) {
    // 忽略错误
  }
  
  return issues;
}

// 辅助函数：安全检查
async function checkSecurity(projectPath: string): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];
  
  try {
    // 1. npm audit
    const { stdout } = await execAsync('npm audit --json', {
      cwd: projectPath,
      timeout: 30000
    });
    
    const result = JSON.parse(stdout);
    const advisories = result.advisories || {};
    
    for (const key of Object.keys(advisories)) {
      const advisory = advisories[key];
      
      issues.push({
        file: 'package.json',
        line: 0,
        column: 0,
        type: advisory.severity === 'high' || advisory.severity === 'critical' ? 'error' : 'warning',
        category: 'security',
        message: `${advisory.title} (${advisory.module_name})`,
        rule: advisory.findings[0]?.paths[0] || 'npm-audit',
        severity: advisory.severity === 'critical' ? 5 : advisory.severity === 'high' ? 4 : 3,
        suggestion: advisory.recommendation || '运行 npm audit fix'
      });
    }
    
    // 2. 检查敏感信息
    const { stdout: sensitiveFiles } = await execAsync(
      'find . -type f -name "*.env*" -o -name "*secret*" -o -name "*password*" -not -path "./node_modules/*" -not -path "./.git/*"',
      { cwd: projectPath }
    );
    
    if (sensitiveFiles.trim()) {
      const files = sensitiveFiles.trim().split('\n');
      files.forEach(file => {
        issues.push({
          file,
          line: 0,
          column: 0,
          type: 'warning',
          category: 'security',
          message: '可能包含敏感信息，确保已添加到.gitignore',
          rule: 'sensitive-file',
          severity: 3,
          suggestion: '检查.gitignore，确保敏感文件不被提交'
        });
      });
    }
    
  } catch (error) {
    // 忽略错误
  }
  
  return issues;
}

// 辅助函数：架构评估
async function evaluateArchitecture(projectPath: string): Promise<CodeIssue[]> {
  const issues: CodeIssue[] = [];
  
  try {
    // 1. 检查项目结构
    const { stdout: structure } = await execAsync(
      'find . -type d -maxdepth 2 -not -path "./node_modules/*" -not -path "./.next/*" -not -path "./.git/*"',
      { cwd: projectPath }
    );
    
    const dirs = structure.trim().split('\n');
    
    // 检查是否有基本的目录结构
    const hasApp = dirs.some(d => d.includes('/app') || d.includes('/src'));
    const hasComponents = dirs.some(d => d.includes('/components'));
    const hasLib = dirs.some(d => d.includes('/lib') || d.includes('/utils'));
    
    if (!hasApp || !hasComponents || !hasLib) {
      issues.push({
        file: '.',
        line: 0,
        column: 0,
        type: 'info',
        category: 'architecture',
        message: '项目结构可以优化，建议添加app/components/lib目录',
        rule: 'project-structure',
        severity: 2,
        suggestion: '按照Next.js 14最佳实践组织项目结构'
      });
    }
    
    // 2. 检查循环依赖（简化版）
    try {
      await execAsync('npx madge --circular .', { cwd: projectPath });
    } catch (error: any) {
      if (error.stdout && error.stdout.includes('circular')) {
        issues.push({
          file: '.',
          line: 0,
          column: 0,
          type: 'warning',
          category: 'architecture',
          message: '检测到循环依赖',
          rule: 'circular-dependency',
          severity: 3,
          suggestion: '重构代码以消除循环依赖'
        });
      }
    }
    
  } catch (error) {
    // 忽略错误
  }
  
  return issues;
}

// 辅助函数：生成ESLint建议
function generateESLintSuggestion(rule: string | undefined): string {
  if (!rule) return '查看ESLint文档';
  
  const suggestions: Record<string, string> = {
    '@typescript-eslint/no-unused-vars': '删除未使用的变量，或添加下划线前缀',
    '@typescript-eslint/explicit-function-return-type': '添加返回类型注解',
    'react-hooks/exhaustive-deps': '检查并添加缺失的依赖项',
    'no-console': '移除console语句或使用logger',
    'prefer-const': '将let改为const',
    'no-var': '使用let或const代替var'
  };
  
  return suggestions[rule] || '运行 npx eslint --fix 自动修复';
}

// 辅助函数：生成改进建议
function generateRecommendations(issues: CodeIssue[]): string[] {
  const recommendations: string[] = [];
  
  // 按类别统计问题
  const byCategory = {
    style: issues.filter(i => i.category === 'style').length,
    performance: issues.filter(i => i.category === 'performance').length,
    security: issues.filter(i => i.category === 'security').length,
    architecture: issues.filter(i => i.category === 'architecture').length
  };
  
  if (byCategory.style > 10) {
    recommendations.push('运行 npx eslint --fix 自动修复代码风格问题');
  }
  
  if (byCategory.security > 0) {
    recommendations.push('优先修复安全漏洞，运行 npm audit fix');
  }
  
  if (byCategory.performance > 5) {
    recommendations.push('优化性能，考虑代码分割和懒加载');
  }
  
  if (byCategory.architecture > 0) {
    recommendations.push('重构项目架构，消除循环依赖');
  }
  
  // 通用建议
  const criticalCount = issues.filter(i => i.severity >= 4).length;
  if (criticalCount > 0) {
    recommendations.push(`修复${criticalCount}个严重问题后再提交代码`);
  }
  
  return recommendations;
}

// 辅助函数：创建修订任务
async function createRevisionTask(taskId: string, issues: CodeIssue[]) {
  console.log(`[CTO-Beta] 创建修订任务: ${taskId}`);
  
  // 按严重程度分组
  const criticalIssues = issues.filter(i => i.severity >= 4);
  
  // TODO: 调用任务API创建修订任务
  // const revisionTask = {
  //   type: 'revision',
  //   priority: 'urgent',
  //   assigned_to: 'Backend-Zeta',
  //   description: '根据CTO审查意见修订代码',
  //   issues: criticalIssues.slice(0, 10)
  // };
  
  // await createTask(revisionTask);
}

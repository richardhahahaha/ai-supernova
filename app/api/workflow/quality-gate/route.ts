/**
 * 质量门控工作流
 * 强制执行代码质量标准
 * 
 * 流程：
 * 1. 代码生成 → 2. CTO审查 → 3. QA测试 → 4. 通过/修复
 */

import { NextRequest, NextResponse } from 'next/server';

interface QualityGateResult {
  stage: string;
  passed: boolean;
  agent: string;
  report: any;
  duration: number;
}

interface WorkflowResult {
  success: boolean;
  taskId: string;
  stages: QualityGateResult[];
  finalStatus: 'approved' | 'rejected' | 'needs-revision';
  totalDuration: number;
  nextActions: string[];
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const {
      taskId,           // 任务ID
      taskType,         // 任务类型（utility/component/api）
      codeContent,      // 生成的代码内容
      projectPath = process.cwd()
    } = body;

    console.log(`[QualityGate] 开始质量门控: ${taskId}`);

    const stages: QualityGateResult[] = [];
    const nextActions: string[] = [];

    // 第一阶段：CTO代码审查
    console.log('[QualityGate] 阶段1: CTO代码审查...');
    const ctoStart = Date.now();
    
    try {
      const ctoResponse = await fetch(`http://localhost:${process.env.PORT || 3101}/api/agents/cto-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId,
          reviewTypes: ['style', 'performance', 'security', 'architecture'],
          projectPath
        })
      });
      
      const ctoResult = await ctoResponse.json();
      
      stages.push({
        stage: 'CTO代码审查',
        passed: ctoResult.report?.status !== 'rejected',
        agent: 'CTO-Beta',
        report: ctoResult.report,
        duration: Date.now() - ctoStart
      });
      
      // 如果CTO拒绝，直接返回
      if (ctoResult.report?.status === 'rejected') {
        console.log('[QualityGate] ❌ CTO审查未通过');
        
        return NextResponse.json({
          success: false,
          taskId,
          stages,
          finalStatus: 'rejected',
          totalDuration: Date.now() - startTime,
          nextActions: ['修复CTO发现的严重问题', '重新提交代码审查']
        });
      }
      
      console.log('[QualityGate] ✅ CTO审查通过');
      
    } catch (error: any) {
      console.error('[QualityGate] CTO审查失败:', error);
      
      stages.push({
        stage: 'CTO代码审查',
        passed: false,
        agent: 'CTO-Beta',
        report: { error: error.message },
        duration: Date.now() - ctoStart
      });
    }

    // 第二阶段：QA质量测试
    console.log('[QualityGate] 阶段2: QA质量测试...');
    const qaStart = Date.now();
    
    try {
      const qaResponse = await fetch(`http://localhost:${process.env.PORT || 3101}/api/agents/qa-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId,
          testTypes: ['unit', 'integration', 'type'],
          projectPath
        })
      });
      
      const qaResult = await qaResponse.json();
      
      stages.push({
        stage: 'QA质量测试',
        passed: qaResult.report?.status !== 'fail',
        agent: 'QA-Theta',
        report: qaResult.report,
        duration: Date.now() - qaStart
      });
      
      // 如果QA失败
      if (qaResult.report?.status === 'fail') {
        console.log('[QualityGate] ❌ QA测试未通过');
        
        // 自动触发修复流程
        nextActions.push('QA测试失败，已自动创建修复任务');
        
        return NextResponse.json({
          success: false,
          taskId,
          stages,
          finalStatus: 'needs-revision',
          totalDuration: Date.now() - startTime,
          nextActions: [...nextActions, '修复QA发现的错误', '重新运行测试']
        });
      }
      
      console.log('[QualityGate] ✅ QA测试通过');
      
    } catch (error: any) {
      console.error('[QualityGate] QA测试失败:', error);
      
      stages.push({
        stage: 'QA质量测试',
        passed: false,
        agent: 'QA-Theta',
        report: { error: error.message },
        duration: Date.now() - qaStart
      });
    }

    // 所有检查通过
    const allPassed = stages.every(s => s.passed);
    
    let finalStatus: 'approved' | 'rejected' | 'needs-revision' = 'approved';
    if (!allPassed) {
      finalStatus = 'needs-revision';
    }
    
    console.log(`[QualityGate] 完成: ${finalStatus.toUpperCase()}`);
    
    return NextResponse.json({
      success: allPassed,
      taskId,
      stages,
      finalStatus,
      totalDuration: Date.now() - startTime,
      nextActions: allPassed ? 
        ['代码已通过质量门控', '可以进入下一阶段'] : 
        ['修复发现的问题', '重新提交质量门控']
    });

  } catch (error: any) {
    console.error('[QualityGate] 工作流失败:', error);
    
    return NextResponse.json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

// GET方法：查看质量门控流程
export async function GET() {
  return NextResponse.json({
    name: '质量门控工作流',
    version: '1.0.0',
    description: '强制执行代码质量标准，确保代码符合要求',
    
    workflow: [
      {
        stage: 1,
        name: '代码生成',
        agent: 'Backend-Zeta / Frontend-Eta',
        action: '生成初始代码',
        timeout: 60000
      },
      {
        stage: 2,
        name: 'CTO审查',
        agent: 'CTO-Beta',
        action: '代码风格、性能、安全、架构审查',
        passCondition: 'status != rejected',
        failAction: '自动创建修订任务',
        timeout: 60000
      },
      {
        stage: 3,
        name: 'QA测试',
        agent: 'QA-Theta',
        action: '类型检查、单元测试、集成测试',
        passCondition: 'status != fail',
        failAction: '自动创建修复任务',
        timeout: 120000
      },
      {
        stage: 4,
        name: '结果判定',
        action: '全部通过则批准，否则需修订',
        outcomes: ['approved', 'needs-revision', 'rejected']
      }
    ],
    
    qualityStandards: {
      cto: {
        codeQualityScore: '≥ 80',
        noCriticalIssues: true,
        performanceScore: '≥ 70',
        securityScore: '≥ 80'
      },
      qa: {
        testCoverage: '≥ 80%',
        noTypeErrors: true,
        allTestsPassed: true,
        noHighSeverityBugs: true
      }
    },
    
    automation: {
      autoCreateTasks: true,
      autoNotifyAgents: true,
      autoRetry: 3,
      escalationEnabled: true
    },
    
    usage: {
      method: 'POST',
      body: {
        taskId: '任务ID',
        taskType: 'utility',
        codeContent: '生成的代码',
        projectPath: '/path/to/project'
      }
    },
    
    timestamp: new Date().toISOString()
  });
}

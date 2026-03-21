/**
 * 工作流编排引擎
 * 统一的工作流定义、执行、监控和管理
 * 
 * 功能：
 * 1. 工作流定义和配置
 * 2. 工作流执行和调度
 * 3. 状态跟踪和监控
 * 4. 错误处理和重试
 * 5. 工作流暂停/恢复/取消
 */

import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// 工作流定义
interface WorkflowDefinition {
  id: string;
  name: string;
  description: string;
  steps: WorkflowStep[];
  triggers: string[];
  timeout: number; // 分钟
  retryPolicy: {
    maxRetries: number;
    backoff: 'linear' | 'exponential';
  };
}

// 工作流实例
interface WorkflowInstance {
  instanceId: string;
  workflowId: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'paused' | 'cancelled';
  currentStep: number;
  progress: number;
  startTime: string;
  endTime?: string;
  steps: WorkflowStepExecution[];
  metadata: any;
  errors: WorkflowError[];
}

interface WorkflowStep {
  stepId: string;
  name: string;
  agent: string;
  action: string;
  timeout: number;
  retries: number;
}

interface WorkflowStepExecution {
  stepId: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped';
  startTime?: string;
  endTime?: string;
  duration?: number;
  result?: any;
  error?: string;
  retryCount: number;
}

interface WorkflowError {
  stepId: string;
  error: string;
  timestamp: string;
  retryCount: number;
}

// 内置工作流定义
const WORKFLOW_DEFINITIONS: Record<string, WorkflowDefinition> = {
  'product-development': {
    id: 'product-development',
    name: '产品开发流程',
    description: '从需求到交付的完整流程',
    steps: [
      { stepId: 'ceo-review', name: 'CEO审查', agent: 'CEO-Alpha', action: 'review', timeout: 60, retries: 2 },
      { stepId: 'pm-analyze', name: 'PM分析', agent: 'PM-Delta', action: 'analyze', timeout: 120, retries: 2 },
      { stepId: 'cpo-plan', name: 'CPO规划', agent: 'CPO-Gamma', action: 'plan', timeout: 120, retries: 2 },
      { stepId: 'ux-design', name: 'UX设计', agent: 'UX-Kappa', action: 'design', timeout: 240, retries: 2 },
      { stepId: 'techlead-evaluate', name: 'TechLead评估', agent: 'TechLead-Epsilon', action: 'evaluate', timeout: 120, retries: 2 },
      { stepId: 'backend-develop', name: 'Backend开发', agent: 'Backend-Zeta', action: 'develop', timeout: 480, retries: 3 },
      { stepId: 'cto-review', name: 'CTO审查', agent: 'CTO-Beta', action: 'review', timeout: 60, retries: 2 },
      { stepId: 'qa-test', name: 'QA测试', agent: 'QA-Theta', action: 'test', timeout: 180, retries: 3 },
      { stepId: 'devops-deploy', name: 'DevOps部署', agent: 'DevOps-Iota', action: 'deploy', timeout: 60, retries: 3 }
    ],
    triggers: ['manual', 'webhook'],
    timeout: 10080, // 7天（分钟）
    retryPolicy: {
      maxRetries: 3,
      backoff: 'exponential'
    }
  },
  'bug-fix': {
    id: 'bug-fix',
    name: 'Bug修复流程',
    description: '从Bug报告到修复验证',
    steps: [
      { stepId: 'classify', name: '问题分类', agent: 'Support', action: 'classify', timeout: 30, retries: 2 },
      { stepId: 'assign', name: '问题分配', agent: 'TechLead-Epsilon', action: 'assign', timeout: 30, retries: 2 },
      { stepId: 'fix', name: '问题修复', agent: 'Backend-Zeta', action: 'fix', timeout: 120, retries: 2 },
      { stepId: 'verify', name: '测试验证', agent: 'QA-Theta', action: 'verify', timeout: 60, retries: 2 },
      { stepId: 'deploy', name: '部署热修', agent: 'DevOps-Iota', action: 'hotfix', timeout: 30, retries: 3 }
    ],
    triggers: ['webhook', 'manual'],
    timeout: 480, // 8小时（分钟）
    retryPolicy: {
      maxRetries: 3,
      backoff: 'linear'
    }
  },
  'tech-decision': {
    id: 'tech-decision',
    name: '技术决策流程',
    description: '重大技术选型决策',
    steps: [
      { stepId: 'design', name: '方案设计', agent: 'TechLead-Epsilon', action: 'design', timeout: 240, retries: 2 },
      { stepId: 'review', name: '技术评审', agent: 'CTO-Beta', action: 'review', timeout: 120, retries: 2 },
      { stepId: 'discuss', name: '团队讨论', agent: 'TechLead-Epsilon', action: 'discuss', timeout: 60, retries: 1 },
      { stepId: 'decide', name: '最终决策', agent: 'CTO-Beta', action: 'decide', timeout: 60, retries: 1 },
      { stepId: 'document', name: '文档沉淀', agent: 'TechLead-Epsilon', action: 'document', timeout: 120, retries: 2 }
    ],
    triggers: ['manual'],
    timeout: 1440, // 1天（分钟）
    retryPolicy: {
      maxRetries: 2,
      backoff: 'linear'
    }
  }
};

// 工作流实例存储（简化版，实际应使用数据库）
const workflowInstances = new Map<string, WorkflowInstance>();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      action = 'start',  // start | pause | resume | cancel | retry
      workflowId,        // 工作流ID
      instanceId,        // 实例ID（用于暂停/恢复/取消）
      metadata           // 工作流元数据
    } = body;

    console.log(`[工作流引擎] 执行操作: ${action}`);

    switch (action) {
      case 'start':
        return await startWorkflow(workflowId, metadata);
      case 'pause':
        return await pauseWorkflow(instanceId);
      case 'resume':
        return await resumeWorkflow(instanceId);
      case 'cancel':
        return await cancelWorkflow(instanceId);
      case 'retry':
        return await retryWorkflow(instanceId);
      default:
        return NextResponse.json({
          success: false,
          error: `未知操作: ${action}`
        }, { status: 400 });
    }

  } catch (error: any) {
    console.error('[工作流引擎] 执行失败:', error);
    
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 });
  }
}

// GET方法：查询工作流
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get('action') || 'list';
  const instanceId = searchParams.get('instanceId');
  const workflowId = searchParams.get('workflowId');

  switch (action) {
    case 'list':
      return NextResponse.json({
        success: true,
        definitions: Object.values(WORKFLOW_DEFINITIONS),
        instances: Array.from(workflowInstances.values()),
        count: workflowInstances.size
      });

    case 'get':
      if (!instanceId) {
        return NextResponse.json({
          success: false,
          error: '缺少instanceId参数'
        }, { status: 400 });
      }
      
      const instance = workflowInstances.get(instanceId);
      if (!instance) {
        return NextResponse.json({
          success: false,
          error: '工作流实例不存在'
        }, { status: 404 });
      }
      
      return NextResponse.json({
        success: true,
        instance
      });

    case 'definition':
      if (!workflowId) {
        return NextResponse.json({
          success: false,
          error: '缺少workflowId参数'
        }, { status: 400 });
      }
      
      const definition = WORKFLOW_DEFINITIONS[workflowId];
      if (!definition) {
        return NextResponse.json({
          success: false,
          error: '工作流定义不存在'
        }, { status: 404 });
      }
      
      return NextResponse.json({
        success: true,
        definition
      });

    default:
      return NextResponse.json({
        success: false,
        error: `未知操作: ${action}`
      }, { status: 400 });
  }
}

// 辅助函数：启动工作流
async function startWorkflow(workflowId: string, metadata: any): Promise<NextResponse> {
  const definition = WORKFLOW_DEFINITIONS[workflowId];
  
  if (!definition) {
    return NextResponse.json({
      success: false,
      error: `工作流不存在: ${workflowId}`
    }, { status: 404 });
  }

  const instanceId = `wf-instance-${Date.now()}`;
  
  const instance: WorkflowInstance = {
    instanceId,
    workflowId,
    status: 'running',
    currentStep: 0,
    progress: 0,
    startTime: new Date().toISOString(),
    steps: definition.steps.map(step => ({
      stepId: step.stepId,
      status: 'pending',
      retryCount: 0
    })),
    metadata,
    errors: []
  };

  workflowInstances.set(instanceId, instance);

  // 异步执行工作流（不阻塞响应）
  executeWorkflowAsync(instance, definition);

  return NextResponse.json({
    success: true,
    instance,
    message: '工作流已启动',
    timestamp: new Date().toISOString()
  });
}

// 辅助函数：异步执行工作流
async function executeWorkflowAsync(instance: WorkflowInstance, definition: WorkflowDefinition) {
  console.log(`[工作流引擎] 开始执行: ${instance.instanceId}`);

  for (let i = 0; i < definition.steps.length; i++) {
    const step = definition.steps[i];
    const stepExecution = instance.steps[i];
    
    instance.currentStep = i;
    stepExecution.status = 'in_progress';
    stepExecution.startTime = new Date().toISOString();
    
    console.log(`[工作流引擎] 执行步骤${i + 1}: ${step.name}`);
    
    try {
      // 模拟执行步骤（实际应调用智能体API）
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      stepExecution.status = 'completed';
      stepExecution.endTime = new Date().toISOString();
      stepExecution.duration = Date.now() - new Date(stepExecution.startTime).getTime();
      stepExecution.result = { success: true };
      
      instance.progress = Math.round(((i + 1) / definition.steps.length) * 100);
      
    } catch (error: any) {
      stepExecution.status = 'failed';
      stepExecution.error = error.message;
      stepExecution.retryCount++;
      
      instance.errors.push({
        stepId: step.stepId,
        error: error.message,
        timestamp: new Date().toISOString(),
        retryCount: stepExecution.retryCount
      });

      // 检查是否需要重试
      if (stepExecution.retryCount < step.retries) {
        console.log(`[工作流引擎] 重试步骤${i + 1}: ${step.name}`);
        i--; // 重试当前步骤
        continue;
      } else {
        // 超过重试次数，工作流失败
        instance.status = 'failed';
        instance.endTime = new Date().toISOString();
        console.error(`[工作流引擎] 工作流失败: ${instance.instanceId}`);
        return;
      }
    }
  }

  // 所有步骤完成
  instance.status = 'completed';
  instance.endTime = new Date().toISOString();
  instance.progress = 100;
  
  console.log(`[工作流引擎] 工作流完成: ${instance.instanceId}`);
}

// 辅助函数：暂停工作流
async function pauseWorkflow(instanceId: string): Promise<NextResponse> {
  const instance = workflowInstances.get(instanceId);
  
  if (!instance) {
    return NextResponse.json({
      success: false,
      error: '工作流实例不存在'
    }, { status: 404 });
  }

  if (instance.status !== 'running') {
    return NextResponse.json({
      success: false,
      error: '只能暂停正在运行的工作流'
    }, { status: 400 });
  }

  instance.status = 'paused';
  
  return NextResponse.json({
    success: true,
    instance,
    message: '工作流已暂停'
  });
}

// 辅助函数：恢复工作流
async function resumeWorkflow(instanceId: string): Promise<NextResponse> {
  const instance = workflowInstances.get(instanceId);
  
  if (!instance) {
    return NextResponse.json({
      success: false,
      error: '工作流实例不存在'
    }, { status: 404 });
  }

  if (instance.status !== 'paused') {
    return NextResponse.json({
      success: false,
      error: '只能恢复已暂停的工作流'
    }, { status: 400 });
  }

  instance.status = 'running';
  
  // 重新启动工作流执行
  const definition = WORKFLOW_DEFINITIONS[instance.workflowId];
  if (definition) {
    executeWorkflowAsync(instance, definition);
  }
  
  return NextResponse.json({
    success: true,
    instance,
    message: '工作流已恢复'
  });
}

// 辅助函数：取消工作流
async function cancelWorkflow(instanceId: string): Promise<NextResponse> {
  const instance = workflowInstances.get(instanceId);
  
  if (!instance) {
    return NextResponse.json({
      success: false,
      error: '工作流实例不存在'
    }, { status: 404 });
  }

  instance.status = 'cancelled';
  instance.endTime = new Date().toISOString();
  
  return NextResponse.json({
    success: true,
    instance,
    message: '工作流已取消'
  });
}

// 辅助函数：重试工作流
async function retryWorkflow(instanceId: string): Promise<NextResponse> {
  const instance = workflowInstances.get(instanceId);
  
  if (!instance) {
    return NextResponse.json({
      success: false,
      error: '工作流实例不存在'
    }, { status: 404 });
  }

  if (instance.status !== 'failed') {
    return NextResponse.json({
      success: false,
      error: '只能重试失败的工作流'
    }, { status: 400 });
  }

  // 重置状态
  instance.status = 'running';
  instance.errors = [];
  instance.currentStep = 0;
  instance.progress = 0;
  instance.steps.forEach(step => {
    step.status = 'pending';
    step.error = undefined;
    step.retryCount = 0;
  });
  
  // 重新执行
  const definition = WORKFLOW_DEFINITIONS[instance.workflowId];
  if (definition) {
    executeWorkflowAsync(instance, definition);
  }
  
  return NextResponse.json({
    success: true,
    instance,
    message: '工作流重试中'
  });
}

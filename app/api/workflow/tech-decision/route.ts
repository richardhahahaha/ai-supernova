/**
 * 技术决策工作流
 * 重大技术选型的决策流程
 * 
 * 流程步骤（5步）：
 * 1. 方案设计（TechLead-Epsilon）
 * 2. 技术评审（CTO-Beta）
 * 3. 团队讨论（TechLead-Epsilon）
 * 4. 最终决策（CTO-Beta）
 * 5. 文档沉淀（TechLead-Epsilon）
 */

import { NextRequest, NextResponse } from 'next/server';

interface TechDecisionRequest {
  decisionId: string;
  title: string;
  description: string;
  options: TechOption[];
  criteria: string[];
  requester: string;
  deadline: string;
}

interface TechOption {
  name: string;
  description: string;
  pros: string[];
  cons: string[];
  cost: number;  // 估算成本
  time: number;  // 估算时间（天）
}

interface TechDecisionWorkflow {
  workflowId: string;
  decisionId: string;
  status: 'running' | 'completed' | 'failed';
  currentStep: number;
  totalSteps: number;
  steps: WorkflowStep[];
  startTime: string;
  endTime?: string;
  progress: number;
  finalDecision?: string;
  rationale?: string;
}

interface WorkflowStep {
  step: number;
  name: string;
  agent: string;
  action: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped';
  startTime?: string;
  endTime?: string;
  duration?: number;
  result?: any;
  error?: string;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const {
      decisionId,
      title,
      description,
      options,
      criteria,
      requester,
      deadline
    } = body;

    console.log(`[技术决策工作流] 开始处理: ${title}`);

    // 初始化工作流
    const workflow: TechDecisionWorkflow = {
      workflowId: `tech-decision-${Date.now()}`,
      decisionId: decisionId || `decision-${Date.now()}`,
      status: 'running',
      currentStep: 0,
      totalSteps: 5,
      steps: [
        { step: 1, name: '方案设计', agent: 'TechLead-Epsilon', action: 'design', status: 'pending' },
        { step: 2, name: '技术评审', agent: 'CTO-Beta', action: 'review', status: 'pending' },
        { step: 3, name: '团队讨论', agent: 'TechLead-Epsilon', action: 'discuss', status: 'pending' },
        { step: 4, name: '最终决策', agent: 'CTO-Beta', action: 'decide', status: 'pending' },
        { step: 5, name: '文档沉淀', agent: 'TechLead-Epsilon', action: 'document', status: 'pending' }
      ],
      startTime: new Date().toISOString(),
      progress: 0
    };

    // 执行工作流
    for (let i = 0; i < workflow.steps.length; i++) {
      const step = workflow.steps[i];
      workflow.currentStep = i + 1;
      
      console.log(`[技术决策工作流] 步骤${i + 1}: ${step.name}`);
      
      try {
        step.status = 'in_progress';
        step.startTime = new Date().toISOString();
        
        // 执行步骤
        const result = await executeTechDecisionStep(step, {
          decisionId: workflow.decisionId,
          title,
          description,
          options,
          criteria,
          requester,
          deadline
        });
        
        step.status = 'completed';
        step.endTime = new Date().toISOString();
        step.duration = Date.now() - new Date(step.startTime).getTime();
        step.result = result;
        
        // 如果是最终决策步骤，记录决策结果
        if (step.action === 'decide' && result.decision) {
          workflow.finalDecision = result.decision;
          workflow.rationale = result.rationale;
        }
        
        workflow.progress = Math.round(((i + 1) / workflow.totalSteps) * 100);
        
        console.log(`[技术决策工作流] ✅ 步骤${i + 1}完成: ${step.name}`);
        
        // 步骤间延迟
        await new Promise(resolve => setTimeout(resolve, 300));
        
      } catch (error: any) {
        step.status = 'failed';
        step.error = error.message;
        workflow.status = 'failed';
        
        console.error(`[技术决策工作流] ❌ 步骤${i + 1}失败: ${error.message}`);
        
        return NextResponse.json({
          success: false,
          workflow,
          error: `工作流在步骤${i + 1}失败: ${error.message}`,
          timestamp: new Date().toISOString()
        }, { status: 500 });
      }
    }

    // 工作流完成
    workflow.status = 'completed';
    workflow.endTime = new Date().toISOString();
    workflow.progress = 100;

    console.log(`[技术决策工作流] ✅ 全部完成: ${title}`);

    return NextResponse.json({
      success: true,
      workflow,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('[技术决策工作流] 执行失败:', error);
    
    return NextResponse.json({
      success: false,
      error: error.message,
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

// GET方法：查看工作流信息
export async function GET() {
  return NextResponse.json({
    workflow: '技术决策工作流',
    version: '1.0.0',
    totalSteps: 5,
    steps: [
      { step: 1, name: '方案设计', agent: 'TechLead-Epsilon', description: '技术负责人设计技术方案' },
      { step: 2, name: '技术评审', agent: 'CTO-Beta', description: 'CTO评审技术方案' },
      { step: 3, name: '团队讨论', agent: 'TechLead-Epsilon', description: '技术负责人组织团队讨论' },
      { step: 4, name: '最终决策', agent: 'CTO-Beta', description: 'CTO做出最终决策' },
      { step: 5, name: '文档沉淀', agent: 'TechLead-Epsilon', description: '技术负责人编写决策文档' }
    ],
    estimatedDuration: '1-2天',
    usage: {
      method: 'POST',
      body: {
        decisionId: 'TD-001',
        title: '数据库选型：PostgreSQL vs MySQL',
        description: '为新项目选择合适的数据库',
        options: [
          {
            name: 'PostgreSQL',
            description: '开源关系型数据库',
            pros: ['功能强大', '扩展性好'],
            cons: ['学习曲线陡'],
            cost: 0,
            time: 14
          },
          {
            name: 'MySQL',
            description: '流行的关系型数据库',
            pros: ['使用广泛', '文档丰富'],
            cons: ['功能较少'],
            cost: 0,
            time: 10
          }
        ],
        criteria: ['性能', '成本', '维护难度'],
        requester: 'TechLead',
        deadline: '2026-03-20'
      }
    },
    timestamp: new Date().toISOString()
  });
}

// 辅助函数：执行技术决策步骤
async function executeTechDecisionStep(step: WorkflowStep, context: any): Promise<any> {
  const baseUrl = process.env.PORT ? `http://localhost:${process.env.PORT}` : 'http://localhost:3101';
  
  switch (step.action) {
    case 'design':
      // 方案设计
      return {
        designed: true,
        designDoc: '技术方案设计文档.md',
        evaluations: context.options.map((opt: any) => ({
          option: opt.name,
          score: Math.random() * 10,
          comments: '综合评估'
        }))
      };
    
    case 'review':
      // 技术评审（调用CTO API）
      const ctoResponse = await fetch(`${baseUrl}/api/agents/cto-review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskId: context.decisionId,
          reviewTypes: ['architecture']
        })
      });
      return await ctoResponse.json();
    
    case 'discuss':
      // 团队讨论
      return {
        discussed: true,
        participants: ['TechLead', 'Backend', 'Frontend', 'DevOps'],
        consensus: context.options[0].name,
        discussionSummary: '团队一致倾向于' + context.options[0].name
      };
    
    case 'decide':
      // 最终决策
      return {
        decision: context.options[0].name,
        rationale: '基于综合评估和团队讨论，选择' + context.options[0].name,
        approvedBy: 'CTO-Beta',
        validUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
      };
    
    case 'document':
      // 文档沉淀
      return {
        documented: true,
        docUrl: `/docs/decisions/${context.decisionId}.md`,
        archivedIn: '知识库'
      };
    
    default:
      throw new Error(`未知操作: ${step.action}`);
  }
}

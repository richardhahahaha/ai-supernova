/**
 * 决策审批工作流
 * 不同类型决策的审批流程
 * 
 * 支持的审批类型：
 * 1. 预算审批（CEO） - 超过20%预算变更
 * 2. 技术选型（CTO） - 重大技术决策
 * 3. 功能范围（CPO） - 重大功能变更
 */

import { NextRequest, NextResponse } from 'next/server';

interface ApprovalRequest {
  approvalId: string;
  type: 'budget' | 'tech' | 'feature' | 'resource';
  title: string;
  description: string;
  requester: string;
  requestDate: string;
  impact: {
    cost?: number;
    timeline?: number;
    scope?: string[];
    risk?: 'low' | 'medium' | 'high';
  };
  details: any;
}

interface ApprovalWorkflow {
  workflowId: string;
  approvalId: string;
  type: string;
  status: 'pending' | 'approved' | 'rejected' | 'escalated';
  approver: string;
  steps: ApprovalStep[];
  startTime: string;
  endTime?: string;
  finalDecision?: string;
  comments?: string[];
}

interface ApprovalStep {
  step: number;
  name: string;
  action: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  result?: any;
  timestamp?: string;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const body = await request.json();
    const {
      approvalId,
      type,
      title,
      description,
      requester,
      requestDate,
      impact,
      details
    } = body;

    console.log(`[决策审批工作流] 开始处理: ${title}`);

    // 确定审批人
    const approver = determineApprover(type, impact);
    
    // 初始化工作流
    const workflow: ApprovalWorkflow = {
      workflowId: `approval-${Date.now()}`,
      approvalId: approvalId || `approval-${Date.now()}`,
      type,
      status: 'pending',
      approver,
      steps: [
        { step: 1, name: '提交申请', action: 'submit', status: 'completed' },
        { step: 2, name: '权限检查', action: 'check_permission', status: 'pending' },
        { step: 3, name: '影响评估', action: 'assess_impact', status: 'pending' },
        { step: 4, name: '审批决策', action: 'decide', status: 'pending' },
        { step: 5, name: '结果通知', action: 'notify', status: 'pending' }
      ],
      startTime: new Date().toISOString()
    };

    // 执行工作流
    for (let i = 1; i < workflow.steps.length; i++) {
      const step = workflow.steps[i];
      
      console.log(`[决策审批工作流] 步骤${i + 1}: ${step.name}`);
      
      try {
        step.status = 'in_progress';
        
        // 执行步骤
        const result = await executeApprovalStep(step, {
          approvalId: workflow.approvalId,
          type,
          title,
          description,
          requester,
          impact,
          details,
          approver
        });
        
        step.status = 'completed';
        step.result = result;
        step.timestamp = new Date().toISOString();
        
        // 如果是决策步骤，记录决策结果
        if (step.action === 'decide') {
          workflow.status = result.decision;
          workflow.finalDecision = result.rationale;
          workflow.comments = result.comments;
          
          // 如果被拒绝，提前结束
          if (result.decision === 'rejected') {
            break;
          }
        }
        
        console.log(`[决策审批工作流] ✅ 步骤${i + 1}完成: ${step.name}`);
        
        // 步骤间延迟
        await new Promise(resolve => setTimeout(resolve, 200));
        
      } catch (error: any) {
        step.status = 'failed';
        step.result = { error: error.message };
        
        console.error(`[决策审批工作流] ❌ 步骤${i + 1}失败: ${error.message}`);
        
        return NextResponse.json({
          success: false,
          workflow,
          error: `审批流程在步骤${i + 1}失败: ${error.message}`,
          timestamp: new Date().toISOString()
        }, { status: 500 });
      }
    }

    // 工作流完成
    workflow.endTime = new Date().toISOString();

    console.log(`[决策审批工作流] ✅ 全部完成: ${title}`);

    return NextResponse.json({
      success: true,
      workflow,
      duration: Date.now() - startTime,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    console.error('[决策审批工作流] 执行失败:', error);
    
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
    workflow: '决策审批工作流',
    version: '1.0.0',
    totalSteps: 5,
    steps: [
      { step: 1, name: '提交申请', description: '提交审批请求' },
      { step: 2, name: '权限检查', description: '检查请求者权限' },
      { step: 3, name: '影响评估', description: '评估决策的影响范围' },
      { step: 4, name: '审批决策', description: '审批人做出决策' },
      { step: 5, name: '结果通知', description: '通知相关人员' }
    ],
    approvalTypes: [
      { type: 'budget', name: '预算审批', approver: 'CEO-Alpha', threshold: '20%' },
      { type: 'tech', name: '技术选型', approver: 'CTO-Beta', threshold: '重大变更' },
      { type: 'feature', name: '功能范围', approver: 'CPO-Gamma', threshold: '重大变更' },
      { type: 'resource', name: '资源调配', approver: 'PM-Delta', threshold: '≥3人' }
    ],
    usage: {
      method: 'POST',
      body: {
        approvalId: 'APP-001',
        type: 'budget',
        title: '增加20%项目预算',
        description: '因需求变更，需要增加预算',
        requester: 'TechLead',
        requestDate: '2026-03-11',
        impact: {
          cost: 20000,
          timeline: 7,
          risk: 'medium'
        },
        details: {
          reason: '需求变更',
          currentBudget: 100000,
          newBudget: 120000
        }
      }
    },
    timestamp: new Date().toISOString()
  });
}

// 辅助函数：确定审批人
function determineApprover(type: string, impact: any): string {
  switch (type) {
    case 'budget':
      return 'CEO-Alpha';
    case 'tech':
      return 'CTO-Beta';
    case 'feature':
      return 'CPO-Gamma';
    case 'resource':
      return 'PM-Delta';
    default:
      return 'CEO-Alpha';
  }
}

// 辅助函数：执行审批步骤
async function executeApprovalStep(step: ApprovalStep, context: any): Promise<any> {
  switch (step.action) {
    case 'submit':
      // 提交申请（已在外部完成）
      return { submitted: true, timestamp: new Date().toISOString() };
    
    case 'check_permission':
      // 权限检查
      return {
        hasPermission: true,
        role: context.requester,
        canRequest: true
      };
    
    case 'assess_impact':
      // 影响评估
      return {
        impactLevel: context.impact.risk || 'medium',
        affectedAreas: ['预算', '时间', '范围'],
        recommendation: context.impact.risk === 'high' ? '需要谨慎考虑' : '风险可控'
      };
    
    case 'decide':
      // 审批决策（模拟审批逻辑）
      const isApproved = Math.random() > 0.3; // 70%通过率
      
      return {
        decision: isApproved ? 'approved' : 'rejected',
        decisionBy: context.approver,
        rationale: isApproved 
          ? '请求合理，影响可控，批准执行' 
          : '当前条件不满足，建议重新评估',
        comments: [
          '已审核影响范围',
          isApproved ? '同意执行' : '需要更多论证'
        ],
        validUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      };
    
    case 'notify':
      // 结果通知
      return {
        notified: true,
        recipients: [context.requester, context.approver],
        channels: ['email', 'system'],
        sentAt: new Date().toISOString()
      };
    
    default:
      throw new Error(`未知操作: ${step.action}`);
  }
}

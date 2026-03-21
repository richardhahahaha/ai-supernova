/**
 * 工作流列表API
 * 返回所有可用的工作流定义
 */

import { NextResponse } from 'next/server';

export async function GET() {
  const workflows = [
    {
      id: 'product-development',
      name: '产品开发工作流',
      description: '8步完整的产品开发流程',
      stages: 8,
      agents: ['CEO-Alpha', 'PM-Epsilon', 'UX-Kappa', 'TechLead-Delta', 'Backend-Zeta', 'QA-Theta', 'DevOps-Iota'],
      endpoint: '/api/workflow/product-development',
      status: 'active'
    },
    {
      id: 'quality-gate',
      name: '质量门控工作流',
      description: '4步质量保证流程（代码生成 → CTO审查 → QA测试 → 判定）',
      stages: 4,
      agents: ['Backend-Zeta', 'Frontend-Eta', 'CTO-Beta', 'QA-Theta'],
      endpoint: '/api/workflow/quality-gate',
      status: 'active'
    },
    {
      id: 'bug-fix',
      name: 'Bug修复工作流',
      description: '5步Bug修复流程',
      stages: 5,
      agents: ['TechLead-Delta', 'Backend-Zeta', 'QA-Theta', 'DevOps-Iota'],
      endpoint: '/api/workflow/bug-fix',
      status: 'active'
    },
    {
      id: 'tech-decision',
      name: '技术决策工作流',
      description: '5步技术决策流程',
      stages: 5,
      agents: ['TechLead-Delta', 'CTO-Beta'],
      endpoint: '/api/workflow/tech-decision',
      status: 'active'
    },
    {
      id: 'approval',
      name: '审批工作流',
      description: '决策审批流程',
      stages: 3,
      agents: ['CEO-Alpha', 'CPO-Gamma', 'CTO-Beta'],
      endpoint: '/api/workflow/approval',
      status: 'active'
    }
  ];

  return NextResponse.json({
    success: true,
    workflows,
    total: workflows.length,
    timestamp: new Date().toISOString()
  });
}

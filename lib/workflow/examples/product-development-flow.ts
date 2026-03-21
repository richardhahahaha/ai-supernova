// 示例工作流：产品开发流程
// 展示如何使用工作流引擎

import { createFlow, FlowEngine } from '../workflow-engine';
import { FlowState, StepContext } from '../types';

/**
 * 产品开发工作流
 * 
 * 流程：
 * 1. CEO审查需求
 * 2. CPO规划产品
 * 3. UX设计界面
 * 4. TechLead评估技术方案
 * 5. Backend开发后端
 * 6. Frontend开发前端
 * 7. CTO代码审查
 * 8. QA测试
 * 9. DevOps部署
 */

// 模拟智能体执行器
async function ceoReview(context: StepContext): Promise<any> {
  console.log('CEO-Alpha: 审查需求...');
  await sleep(1000);
  
  return {
    reviewResult: 'approved',
    priority: 'high',
    comments: '这是一个重要的产品需求'
  };
}

async function cpoPlanning(context: StepContext): Promise<any> {
  console.log('CPO-Gamma: 产品规划...');
  await sleep(1500);
  
  return {
    productPlan: {
      features: ['核心功能1', '核心功能2'],
      timeline: '2周',
      resources: ['Backend', 'Frontend', 'UX']
    }
  };
}

async function uxDesign(context: StepContext): Promise<any> {
  console.log('UX-Kappa: 设计界面...');
  await sleep(2000);
  
  return {
    design: {
      wireframes: 3,
      mockups: 5,
      styleGuide: '已创建'
    }
  };
}

async function techLeadEvaluate(context: StepContext): Promise<any> {
  console.log('TechLead-Epsilon: 技术评估...');
  await sleep(1000);
  
  const state = context.state as any;
  
  return {
    techStack: ['Next.js', 'Supabase', 'TypeScript'],
    architecture: '微服务架构',
    risks: ['性能瓶颈', '第三方API依赖']
  };
}

async function backendDevelop(context: StepContext): Promise<any> {
  console.log('Backend-Zeta: 开发后端...');
  await sleep(3000);
  
  return {
    apis: ['/api/users', '/api/products'],
    database: 'schema updated',
    tests: '单元测试通过'
  };
}

async function frontendDevelop(context: StepContext): Promise<any> {
  console.log('Frontend-Eta: 开发前端...');
  await sleep(2500);
  
  return {
    pages: ['Dashboard', 'Settings', 'Profile'],
    components: 12,
    tests: 'E2E测试通过'
  };
}

async function ctoReview(context: StepContext): Promise<any> {
  console.log('CTO-Beta: 代码审查...');
  await sleep(1500);
  
  const state = context.state as any;
  
  // 条件分支：如果测试覆盖率低于80%，需要补充测试
  const testCoverage = Math.random() * 100;
  
  if (testCoverage < 80) {
    return {
      reviewResult: 'needs-improvement',
      issues: ['测试覆盖率不足'],
      testCoverage
    };
  }
  
  return {
    reviewResult: 'approved',
    testCoverage
  };
}

async function qaTest(context: StepContext): Promise<any> {
  console.log('QA-Theta: 测试验证...');
  await sleep(2000);
  
  const state = context.state as any;
  
  return {
    testCases: 50,
    passed: 48,
    failed: 2,
    bugs: ['minor-UI-issue', 'edge-case-error']
  };
}

async function devopsDeploy(context: StepContext): Promise<any> {
  console.log('DevOps-Iota: 部署上线...');
  await sleep(1500);
  
  return {
    environment: 'production',
    url: 'https://app.example.com',
    status: 'healthy'
  };
}

/**
 * 创建产品开发工作流
 */
export function createProductDevelopmentFlow(): FlowEngine {
  const definition = createFlow('product-development', '产品开发流程')
    // 步骤1: CEO审查
    .start('ceo-review', ceoReview)
    
    // 步骤2: CPO规划
    .step('cpo-planning', cpoPlanning, {
      name: 'CPO产品规划',
      agent: 'CPO-Gamma',
      action: 'planning',
      timeout: 120
    })
    
    // 步骤3: UX设计
    .step('ux-design', uxDesign, {
      name: 'UX界面设计',
      agent: 'UX-Kappa',
      action: 'design',
      timeout: 240
    })
    
    // 步骤4: TechLead评估
    .step('techlead-evaluate', techLeadEvaluate, {
      name: 'TechLead技术评估',
      agent: 'TechLead-Epsilon',
      action: 'evaluate',
      timeout: 120
    })
    
    // 步骤5: Backend开发
    .step('backend-develop', backendDevelop, {
      name: 'Backend后端开发',
      agent: 'Backend-Zeta',
      action: 'develop',
      timeout: 480
    })
    
    // 步骤6: Frontend开发（可以并行）
    .step('frontend-develop', frontendDevelop, {
      name: 'Frontend前端开发',
      agent: 'Frontend-Eta',
      action: 'develop',
      timeout: 480
    })
    
    // 步骤7: CTO审查
    .step('cto-review', ctoReview, {
      name: 'CTO代码审查',
      agent: 'CTO-Beta',
      action: 'review',
      timeout: 60
    })
    
    // 路由：根据CTO审查结果决定下一步
    .router('cto-review', (state: FlowState) => {
      const s = state as any;
      if (s.reviewResult === 'needs-improvement') {
        return 'backend-develop'; // 回到开发阶段
      }
      return 'qa-test';
    })
    
    // 步骤8: QA测试
    .step('qa-test', qaTest, {
      name: 'QA质量测试',
      agent: 'QA-Theta',
      action: 'test',
      timeout: 180
    })
    
    // 步骤9: DevOps部署
    .step('devops-deploy', devopsDeploy, {
      name: 'DevOps部署上线',
      agent: 'DevOps-Iota',
      action: 'deploy',
      timeout: 60
    })
    
    .timeout(10080) // 7天
    .persist(true)
    .build();

  const engine = new FlowEngine(definition, {
    persistToDatabase: true,
    emitEvents: true,
    maxConcurrentSteps: 1, // 串行执行（可根据需要改为并行）
    defaultTimeout: 300
  });

  // 注册事件处理器
  engine.on('step:start', (event) => {
    console.log(`[Step Started] ${event.payload.stepId}`);
  });

  engine.on('step:complete', (event) => {
    console.log(`[Step Completed] ${event.payload.stepId}`);
    console.log(`Result:`, event.payload.result);
  });

  engine.on('flow:complete', (event) => {
    console.log('\n[Flow Completed]');
    console.log('Final State:', JSON.stringify(event.payload.state, null, 2));
  });

  engine.on('flow:error', (event) => {
    console.error('\n[Flow Failed]');
    console.error('Error:', event.payload.error);
  });

  return engine;
}

// 辅助函数
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 测试运行
 */
async function main() {
  console.log('='.repeat(60));
  console.log('产品开发工作流测试');
  console.log('='.repeat(60));
  console.log();

  const engine = createProductDevelopmentFlow();
  
  const initialState: FlowState = {
    requestId: 'req-001',
    title: '新增用户管理模块',
    description: '需要实现用户的增删改查功能',
    submittedBy: 'PM-Delta'
  };

  try {
    const instance = await engine.start(initialState);
    
    console.log('\n' + '='.repeat(60));
    console.log('工作流执行结果');
    console.log('='.repeat(60));
    console.log('Instance ID:', instance.instance_id);
    console.log('Status:', instance.status);
    console.log('Progress:', `${instance.progress}%`);
    console.log('Duration:', instance.end_time && instance.start_time 
      ? `${(instance.end_time.getTime() - instance.start_time.getTime()) / 1000}秒`
      : 'N/A');
    console.log('Steps Completed:', instance.steps.length);
  } catch (error) {
    console.error('工作流执行失败:', error);
  }
}

// 如果直接运行此文件
if (require.main === module) {
  main();
}

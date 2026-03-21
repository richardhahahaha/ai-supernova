// 示例工作流：Bug修复流程
// 展示条件分支和路由器

import { createFlow, FlowEngine, or_ } from '../workflow-engine';
import { FlowState, StepContext } from '../types';

/**
 * Bug修复工作流
 * 
 * 流程：
 * 1. 问题分类（确定优先级）
 * 2. 技术负责人分配
 * 3. 根据类型路由：
 *    - 前端Bug → Frontend修复
 *    - 后端Bug → Backend修复
 *    - 数据库Bug → DBA修复
 * 4. 测试验证
 * 5. 部署热修
 */

// 步骤执行器
async function classifyBug(context: StepContext): Promise<any> {
  console.log('Support: 问题分类...');
  await sleep(500);
  
  const state = context.state as any;
  
  // 模拟分类逻辑
  const severity = state.severity || 'medium';
  const type = state.bugType || 'backend';
  
  return {
    severity,
    type,
    priority: severity === 'critical' ? 'P0' : severity === 'high' ? 'P1' : 'P2',
    estimatedTime: severity === 'critical' ? '1小时' : '4小时'
  };
}

async function assignBug(context: StepContext): Promise<any> {
  console.log('TechLead: 分配问题...');
  await sleep(500);
  
  const state = context.state as any;
  
  return {
    assignee: state.type === 'frontend' ? 'Frontend-Eta' : 
              state.type === 'backend' ? 'Backend-Zeta' : 
              'DBA',
    deadline: new Date(Date.now() + 4 * 60 * 60 * 1000)
  };
}

async function fixFrontendBug(context: StepContext): Promise<any> {
  console.log('Frontend-Eta: 修复前端Bug...');
  await sleep(1500);
  
  return {
    filesChanged: ['src/components/Button.tsx', 'src/styles/button.css'],
    testsAdded: 2,
    fixDescription: '修复按钮点击事件不触发的问题'
  };
}

async function fixBackendBug(context: StepContext): Promise<any> {
  console.log('Backend-Zeta: 修复后端Bug...');
  await sleep(2000);
  
  return {
    filesChanged: ['lib/api/users.ts', 'lib/database/queries.ts'],
    testsAdded: 3,
    fixDescription: '修复用户查询返回空数组的问题'
  };
}

async function fixDatabaseBug(context: StepContext): Promise<any> {
  console.log('DBA: 修复数据库问题...');
  await sleep(2500);
  
  return {
    migrationApplied: true,
    schemaChanges: ['添加索引', '修改字段类型'],
    fixDescription: '优化查询性能，添加复合索引'
  };
}

async function verifyFix(context: StepContext): Promise<any> {
  console.log('QA-Theta: 验证修复...');
  await sleep(1000);
  
  const state = context.state as any;
  
  // 模拟测试
  const testsPassed = Math.random() > 0.2; // 80% 通过率
  
  if (!testsPassed) {
    return {
      verified: false,
      reason: '测试未通过，需要重新修复'
    };
  }
  
  return {
    verified: true,
    testCases: 10,
    passed: 10,
    failed: 0
  };
}

async function deployHotfix(context: StepContext): Promise<any> {
  console.log('DevOps-Iota: 部署热修...');
  await sleep(1000);
  
  return {
    deployed: true,
    version: `v${Date.now()}`,
    rollbackPlan: '准备完毕'
  };
}

/**
 * 创建Bug修复工作流
 */
export function createBugFixFlow(): FlowEngine {
  const definition = createFlow('bug-fix', 'Bug修复流程')
    // 步骤1: 分类
    .start('classify', classifyBug)
    
    // 步骤2: 分配
    .step('assign', assignBug, {
      name: 'TechLead分配',
      agent: 'TechLead-Epsilon',
      action: 'assign',
      timeout: 30
    })
    
    // 路由：根据Bug类型选择修复路径
    .router('assign', (state: FlowState) => {
      const s = state as any;
      switch (s.type) {
        case 'frontend':
          return 'fix-frontend';
        case 'backend':
          return 'fix-backend';
        case 'database':
          return 'fix-database';
        default:
          return 'fix-backend';
      }
    })
    
    // 步骤3a: 前端修复
    .step('fix-frontend', fixFrontendBug, {
      name: '前端修复',
      agent: 'Frontend-Eta',
      action: 'fix',
      timeout: 120,
      retryPolicy: {
        maxRetries: 3,
        backoff: 'exponential',
        initialDelay: 1000
      }
    })
    
    // 步骤3b: 后端修复
    .step('fix-backend', fixBackendBug, {
      name: '后端修复',
      agent: 'Backend-Zeta',
      action: 'fix',
      timeout: 120
    })
    
    // 步骤3c: 数据库修复
    .step('fix-database', fixDatabaseBug, {
      name: '数据库修复',
      agent: 'DBA',
      action: 'fix',
      timeout: 180
    })
    
    // 步骤4: 验证
    .step('verify', verifyFix, {
      name: 'QA验证',
      agent: 'QA-Theta',
      action: 'verify',
      timeout: 60
    })
    
    // 路由：根据验证结果决定是否需要重新修复
    .router('verify', (state: FlowState) => {
      const s = state as any;
      if (s.verified === false) {
        // 回到修复步骤
        return s.type === 'frontend' ? 'fix-frontend' : 
               s.type === 'backend' ? 'fix-backend' : 'fix-database';
      }
      return 'deploy';
    })
    
    // 步骤5: 部署
    .step('deploy', deployHotfix, {
      name: '部署热修',
      agent: 'DevOps-Iota',
      action: 'hotfix',
      timeout: 30
    })
    
    .timeout(120) // 2小时
    .persist(true)
    .build();

  const engine = new FlowEngine(definition, {
    persistToDatabase: true,
    emitEvents: true,
    defaultRetryPolicy: {
      maxRetries: 3,
      backoff: 'exponential',
      initialDelay: 2000
    }
  });

  // 注册事件处理器
  engine.on('router:branch', (event) => {
    console.log(`[Router] 分支到: ${event.payload.branch}`);
  });

  engine.on('step:skip', (event) => {
    console.log(`[Step Skipped] ${event.payload.stepId}`);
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
  console.log('Bug修复工作流测试');
  console.log('='.repeat(60));
  console.log();

  const engine = createBugFixFlow();
  
  // 测试场景1: 前端Bug
  console.log('\n场景1: 前端Bug');
  console.log('-'.repeat(60));
  const instance1 = await engine.start({
    bugId: 'BUG-001',
    title: '按钮点击无响应',
    description: '用户反馈按钮点击后无反应',
    bugType: 'frontend',
    severity: 'high'
  });
  
  console.log('\n结果:', {
    status: instance1.status,
    steps: instance1.steps.length,
    duration: instance1.end_time && instance1.start_time
      ? `${(instance1.end_time.getTime() - instance1.start_time.getTime()) / 1000}秒`
      : 'N/A'
  });

  // 测试场景2: 后端Bug
  console.log('\n\n场景2: 后端Bug');
  console.log('-'.repeat(60));
  const engine2 = createBugFixFlow();
  const instance2 = await engine2.start({
    bugId: 'BUG-002',
    title: 'API返回空数据',
    description: '查询接口返回空数组',
    bugType: 'backend',
    severity: 'critical'
  });
  
  console.log('\n结果:', {
    status: instance2.status,
    steps: instance2.steps.length
  });
}

// 如果直接运行此文件
if (require.main === module) {
  main();
}

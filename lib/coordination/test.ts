/**
 * 协调机制测试
 * 
 * 验证核心功能：
 * 1. 任务分配
 * 2. 结果验证
 * 3. 冲突处理
 * 4. 管理器协调
 */

import {
  coordinationManager,
  Task,
  TaskPriority,
  TaskStatus,
  AgentProfile,
  AgentRole,
  AgentLevel,
  ConflictType,
  ConflictSeverity,
  ValidationType
} from './index';

// ============================================================================
// 测试数据
// ============================================================================

const testAgents: AgentProfile[] = [
  {
    id: 'ceo-1',
    role: AgentRole.CEO,
    level: AgentLevel.MANAGEMENT,
    skills: ['strategic_planning', 'decision_making'],
    current_load: 0,
    max_concurrent_tasks: 5,
    performance_score: 0.95,
    specializations: ['resource_allocation']
  },
  {
    id: 'backend-1',
    role: AgentRole.BACKEND,
    level: AgentLevel.EXECUTOR,
    skills: ['api_development', 'database_design', 'typescript', 'nodejs'],
    current_load: 0.2,
    max_concurrent_tasks: 3,
    performance_score: 0.85,
    specializations: ['rest_api', 'authentication']
  },
  {
    id: 'frontend-1',
    role: AgentRole.FRONTEND,
    level: AgentLevel.EXECUTOR,
    skills: ['ui_implementation', 'react', 'typescript', 'css'],
    current_load: 0.5,
    max_concurrent_tasks: 3,
    performance_score: 0.80,
    specializations: ['responsive_design']
  },
  {
    id: 'devops-1',
    role: AgentRole.DEVOPS,
    level: AgentLevel.EXECUTOR,
    skills: ['ci_cd', 'monitoring', 'deployment', 'docker'],
    current_load: 0.1,
    max_concurrent_tasks: 4,
    performance_score: 0.90,
    specializations: ['kubernetes', 'aws']
  }
];

const testTasks: Task[] = [
  {
    id: 'task-001',
    title: '开发用户认证API',
    description: '实现JWT认证系统，包括登录、注册、刷新令牌功能',
    priority: TaskPriority.HIGH,
    status: TaskStatus.PENDING,
    required_skills: ['api_development', 'authentication'],
    dependencies: [],
    created_at: new Date(),
    updated_at: new Date(),
    estimated_hours: 8
  },
  {
    id: 'task-002',
    title: '设计登录页面UI',
    description: '创建响应式登录页面，包括表单验证和错误提示',
    priority: TaskPriority.MEDIUM,
    status: TaskStatus.PENDING,
    required_skills: ['ui_implementation', 'react'],
    dependencies: [],
    created_at: new Date(),
    updated_at: new Date(),
    estimated_hours: 4
  },
  {
    id: 'task-003',
    title: '配置CI/CD流水线',
    description: '设置自动构建、测试和部署流程',
    priority: TaskPriority.HIGH,
    status: TaskStatus.PENDING,
    required_skills: ['ci_cd', 'deployment'],
    dependencies: [],
    created_at: new Date(),
    updated_at: new Date(),
    estimated_hours: 6
  }
];

// ============================================================================
// 测试函数
// ============================================================================

/**
 * 测试任务分配
 */
async function testTaskAssignment() {
  console.log('\n=== 测试任务分配 ===\n');
  
  // 注册智能体
  testAgents.forEach(agent => {
    coordinationManager.registerAgent(agent);
  });
  console.log(`✓ 已注册 ${testAgents.length} 个智能体`);
  
  // 添加任务
  for (const task of testTasks) {
    const assignment = await coordinationManager.addTask(task);
    if (assignment) {
      console.log(`✓ 任务 "${task.title}" 分配给 ${assignment.assigned_to}`);
      console.log(`  置信度: ${assignment.confidence.toFixed(2)}`);
      console.log(`  理由: ${assignment.reason}\n`);
    } else {
      console.log(`✗ 任务 "${task.title}" 无法分配（无可用智能体）\n`);
    }
  }
  
  // 检查状态
  const metrics = coordinationManager.getMetrics();
  console.log('当前指标:');
  console.log(`  - 智能体利用率:`);
  metrics.agent_utilization.forEach((load, id) => {
    console.log(`    ${id}: ${(load * 100).toFixed(0)}%`);
  });
}

/**
 * 测试结果验证
 */
async function testResultValidation() {
  console.log('\n=== 测试结果验证 ===\n');
  
  const task = testTasks[0];
  const goodResult = {
    status: 'completed',
    code: `
      // JWT认证API
      export async function login(email: string, password: string) {
        // 验证逻辑
        return { token: generateJWT({ userId: 1 }) };
      }
    `,
    test_results: {
      passed: 15,
      failed: 0
    },
    execution_time: 45000 // 45秒
  };
  
  const badResult = {
    status: 'incomplete',
    error: '未完成所有功能'
  };
  
  // 验证好结果
  console.log('验证成功结果:');
  const goodValidation = await coordinationManager.reportTaskCompletion(
    'task-001',
    goodResult
  );
  console.log(`  通过: ${goodValidation.passed}`);
  console.log(`  分数: ${goodValidation.score.toFixed(2)}`);
  console.log(`  检查项: ${goodValidation.checks.length}`);
  
  // 验证坏结果
  console.log('\n验证失败结果:');
  const badValidation = await coordinationManager.reportTaskCompletion(
    'task-002',
    badResult
  );
  console.log(`  通过: ${badValidation.passed}`);
  console.log(`  分数: ${badValidation.score.toFixed(2)}`);
  console.log(`  反馈: ${badValidation.feedback.join('; ')}`);
}

/**
 * 测试冲突检测
 */
async function testConflictDetection() {
  console.log('\n=== 测试冲突检测 ===\n');
  
  // 创建资源竞争场景
  const overloadedAgent = {
    ...testAgents[1],
    id: 'backend-2',
    current_load: 0.9 // 高负载
  };
  
  coordinationManager.registerAgent(overloadedAgent);
  
  // 添加多个高优先级任务
  const highPriorityTasks: Task[] = [
    {
      id: 'task-004',
      title: '紧急修复生产bug',
      description: '修复严重的登录失败问题',
      priority: TaskPriority.CRITICAL,
      status: TaskStatus.PENDING,
      required_skills: ['api_development'],
      dependencies: [],
      created_at: new Date(),
      updated_at: new Date(),
      deadline: new Date(Date.now() + 2 * 60 * 60 * 1000) // 2小时后
    },
    {
      id: 'task-005',
      title: '性能优化',
      description: '优化API响应时间',
      priority: TaskPriority.HIGH,
      status: TaskStatus.PENDING,
      required_skills: ['api_development'],
      dependencies: [],
      created_at: new Date(),
      updated_at: new Date(),
      deadline: new Date(Date.now() + 4 * 60 * 60 * 1000) // 4小时后
    }
  ];
  
  for (const task of highPriorityTasks) {
    await coordinationManager.addTask(task);
  }
  
  // 触发协调（会检测冲突）
  await coordinationManager.coordinate();
  
  // 检查冲突
  const conflicts = coordinationManager.getActiveConflicts();
  console.log(`检测到 ${conflicts.length} 个冲突:`);
  
  conflicts.forEach(conflict => {
    console.log(`\n冲突 #${conflict.id}:`);
    console.log(`  类型: ${conflict.type}`);
    console.log(`  严重程度: ${conflict.severity}`);
    console.log(`  描述: ${conflict.description}`);
    console.log(`  涉及智能体: ${conflict.involved_agents.join(', ')}`);
    console.log(`  涉及任务: ${conflict.involved_tasks.length} 个`);
  });
}

/**
 * 测试管理器协调
 */
async function testManagerCoordination() {
  console.log('\n=== 测试管理器协调 ===\n');
  
  // 健康检查
  const health = coordinationManager.healthCheck();
  console.log('健康检查:');
  console.log(`  状态: ${health.healthy ? '✓ 健康' : '✗ 有问题'}`);
  if (health.issues.length > 0) {
    console.log(`  问题: ${health.issues.join(', ')}`);
  }
  
  // 获取指标
  const metrics = coordinationManager.getMetrics();
  console.log('\n协调指标:');
  console.log(`  完成任务: ${metrics.tasks_completed}`);
  console.log(`  失败任务: ${metrics.tasks_failed}`);
  console.log(`  冲突数: ${metrics.conflict_count}`);
  console.log(`  冲突解决率: ${(metrics.conflict_resolution_rate * 100).toFixed(0)}%`);
  
  // 获取日志
  const logs = coordinationManager.getLogs(5);
  console.log(`\n最近 ${logs.length} 条日志:`);
  logs.forEach((log, index) => {
    console.log(`  ${index + 1}. [${log.event}] ${log.timestamp.toLocaleTimeString()}`);
    if (log.task_id) console.log(`     任务: ${log.task_id}`);
    if (log.agent_id) console.log(`     智能体: ${log.agent_id}`);
  });
}

// ============================================================================
// 运行测试
// ============================================================================

async function runTests() {
  console.log('╔════════════════════════════════════════════╗');
  console.log('║   协调机制功能测试                        ║');
  console.log('╚════════════════════════════════════════════╝');
  
  try {
    // 启动管理器
    await coordinationManager.start();
    console.log('✓ 管理器已启动\n');
    
    // 运行测试
    await testTaskAssignment();
    await testResultValidation();
    await testConflictDetection();
    await testManagerCoordination();
    
    // 停止管理器
    await coordinationManager.stop();
    console.log('\n✓ 管理器已停止');
    
    console.log('\n╔════════════════════════════════════════════╗');
    console.log('║   所有测试完成 ✓                         ║');
    console.log('╚════════════════════════════════════════════╝');
  } catch (error) {
    console.error('\n✗ 测试失败:', error);
    await coordinationManager.stop();
  }
}

// 如果直接运行此文件
if (require.main === module) {
  runTests();
}

export { runTests };

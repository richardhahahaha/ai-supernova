/**
 * 协调机制 - 统一导出
 * 
 * 参考 CrewAI Hierarchical Process 设计
 * 
 * 使用方式：
 * ```typescript
 * import { CoordinationManager, coordinationManager } from '@/lib/coordination';
 * 
 * // 启动管理器
 * await coordinationManager.start();
 * 
 * // 注册智能体
 * coordinationManager.registerAgent(agentProfile);
 * 
 * // 添加任务
 * await coordinationManager.addTask(task);
 * 
 * // 报告完成
 * await coordinationManager.reportTaskCompletion(taskId, result);
 * ```
 */

// ============================================================================
// 核心管理器
// ============================================================================

export { CoordinationManager, coordinationManager } from './manager';

// ============================================================================
// 任务分配
// ============================================================================

export {
  calculateAssignmentScore,
  findBestAgent,
  assignMultipleTasks,
  reassignFailedTask
} from './task-assigner';

// ============================================================================
// 结果验证
// ============================================================================

export { ResultValidator, resultValidator } from './result-validator';

// ============================================================================
// 冲突处理
// ============================================================================

export {
  ConflictDetector,
  ConflictResolver,
  conflictDetector,
  conflictResolver
} from './conflict-resolver';

// ============================================================================
// 类型定义
// ============================================================================

export {
  // 任务类型
  Task,
  TaskPriority,
  TaskStatus,
  
  // 智能体类型
  AgentRole,
  AgentLevel,
  AgentProfile,
  
  // 分配类型
  AssignmentResult,
  AssignmentScore,
  
  // 验证类型
  ValidationResult,
  ValidationCheck,
  ValidationType,
  
  // 冲突类型
  ConflictType,
  ConflictSeverity,
  Conflict,
  ConflictResolution,
  ResolutionStrategy,
  
  // 管理器类型
  ManagerState,
  CoordinationMetrics,
  CoordinationEvent,
  CoordinationLog
} from './types';

// ============================================================================
// 快速开始指南
// ============================================================================

/**
 * ## 快速开始
 * 
 * ### 1. 初始化管理器
 * ```typescript
 * import { coordinationManager } from '@/lib/coordination';
 * 
 * await coordinationManager.start();
 * ```
 * 
 * ### 2. 注册智能体
 * ```typescript
 * import { AgentProfile, AgentRole, AgentLevel } from '@/lib/coordination';
 * 
 * const agent: AgentProfile = {
 *   id: 'backend-1',
 *   role: AgentRole.BACKEND,
 *   level: AgentLevel.EXECUTOR,
 *   skills: ['api_development', 'database_design', 'typescript'],
 *   current_load: 0,
 *   max_concurrent_tasks: 3,
 *   performance_score: 0.85,
 *   specializations: ['rest_api', 'graphql']
 * };
 * 
 * coordinationManager.registerAgent(agent);
 * ```
 * 
 * ### 3. 添加任务
 * ```typescript
 * import { Task, TaskPriority, TaskStatus } from '@/lib/coordination';
 * 
 * const task: Task = {
 *   id: 'task-001',
 *   title: '开发用户认证API',
 *   description: '实现JWT认证系统，包括登录、注册、刷新令牌',
 *   priority: TaskPriority.HIGH,
 *   status: TaskStatus.PENDING,
 *   required_skills: ['api_development', 'authentication'],
 *   dependencies: [],
 *   created_at: new Date(),
 *   updated_at: new Date()
 * };
 * 
 * const assignment = await coordinationManager.addTask(task);
 * console.log(`任务分配给: ${assignment?.assigned_to}`);
 * ```
 * 
 * ### 4. 报告任务完成
 * ```typescript
 * const result = {
 *   status: 'completed',
 *   code: '...',
 *   test_results: { passed: 15, failed: 0 }
 * };
 * 
 * const validation = await coordinationManager.reportTaskCompletion(
 *   'task-001',
 *   result
 * );
 * 
 * if (validation.passed) {
 *   console.log('任务完成！');
 * } else {
 *   console.log('需要修订:', validation.feedback);
 * }
 * ```
 * 
 * ### 5. 监控状态
 * ```typescript
 * // 获取指标
 * const metrics = coordinationManager.getMetrics();
 * console.log('完成任务数:', metrics.tasks_completed);
 * console.log('冲突解决率:', metrics.conflict_resolution_rate);
 * 
 * // 健康检查
 * const health = coordinationManager.healthCheck();
 * if (!health.healthy) {
 *   console.log('问题:', health.issues);
 * }
 * ```
 * 
 * ## 架构说明
 * 
 * ### 层级结构
 * ```
 * CoordinationManager（管理器）
 *   ├── TaskAssigner（任务分配）
 *   ├── ResultValidator（结果验证）
 *   └── ConflictResolver（冲突处理）
 * ```
 * 
 * ### 工作流程
 * 1. **任务创建** → 自动分配给最合适的智能体
 * 2. **智能体执行** → 完成后报告结果
 * 3. **结果验证** → 多维度检查质量
 * 4. **冲突处理** → 自动检测和解决冲突
 * 5. **持续监控** → 定期协调循环
 * 
 * ### 关键特性
 * - **智能分配**: 基于技能、角色、负载、性能的综合评分
 * - **多维度验证**: 功能、质量、性能、安全等6个维度
 * - **自动冲突解决**: 资源竞争、优先级冲突、依赖循环等
 * - **实时监控**: 健康检查、指标统计、日志记录
 */

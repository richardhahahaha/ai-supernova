/**
 * 层级协调管理器（Manager）
 * 
 * 参考 CrewAI Hierarchical Process 设计
 * 
 * 核心功能：
 * 1. 自动任务分配
 * 2. 工作流协调
 * 3. 结果验证
 * 4. 冲突处理
 * 5. 状态监控
 */

import {
  Task,
  AgentProfile,
  AssignmentResult,
  ValidationResult,
  Conflict,
  ManagerState,
  CoordinationMetrics,
  CoordinationEvent,
  CoordinationLog,
  TaskStatus,
  ConflictSeverity
} from './types';
import {
  findBestAgent,
  assignMultipleTasks,
  reassignFailedTask
} from './task-assigner';
import { ResultValidator } from './result-validator';
import {
  ConflictDetector,
  ConflictResolver,
  conflictDetector,
  conflictResolver
} from './conflict-resolver';

// ============================================================================
// 管理器配置
// ============================================================================

const MANAGER_CONFIG = {
  // 协调间隔（毫秒）
  coordination_interval_ms: 30000, // 30秒
  
  // 最大并发任务数
  max_concurrent_tasks: 20,
  
  // 任务超时（小时）
  task_timeout_hours: 24,
  
  // 自动重新分配失败任务的次数
  max_reassign_attempts: 2,
  
  // 日志保留时间（天）
  log_retention_days: 30
};

// ============================================================================
// 层级协调管理器
// ============================================================================

export class CoordinationManager {
  private state: ManagerState;
  private validator: ResultValidator;
  private conflictDetector: ConflictDetector;
  private conflictResolver: ConflictResolver;
  private coordinationLog: CoordinationLog[];
  private coordinationTimer?: NodeJS.Timeout;
  
  constructor() {
    this.state = {
      is_active: false,
      current_tasks: new Map(),
      agent_pool: new Map(),
      active_assignments: new Map(),
      pending_validations: new Map(),
      active_conflicts: new Map(),
      last_coordinated: new Date(),
      coordination_count: 0
    };
    
    this.validator = new ResultValidator();
    this.conflictDetector = conflictDetector;
    this.conflictResolver = conflictResolver;
    this.coordinationLog = [];
  }
  
  // ==========================================================================
  // 生命周期管理
  // ==========================================================================
  
  /**
   * 启动管理器
   */
  async start(): Promise<void> {
    if (this.state.is_active) {
      console.log('[Manager] Already active');
      return;
    }
    
    this.state.is_active = true;
    this.log(CoordinationEvent.TASK_CREATED, undefined, undefined, {
      message: 'Coordination manager started'
    });
    
    // 启动定期协调
    this.startPeriodicCoordination();
    
    console.log('[Manager] Coordination manager started successfully');
  }
  
  /**
   * 停止管理器
   */
  async stop(): Promise<void> {
    this.state.is_active = false;
    
    if (this.coordinationTimer) {
      clearInterval(this.coordinationTimer);
      this.coordinationTimer = undefined;
    }
    
    console.log('[Manager] Coordination manager stopped');
  }
  
  /**
   * 启动定期协调
   */
  private startPeriodicCoordination(): void {
    this.coordinationTimer = setInterval(async () => {
      try {
        await this.coordinate();
      } catch (error) {
        console.error('[Manager] Periodic coordination error:', error);
      }
    }, MANAGER_CONFIG.coordination_interval_ms);
  }
  
  // ==========================================================================
  // 智能体管理
  // ==========================================================================
  
  /**
   * 注册智能体
   */
  registerAgent(agent: AgentProfile): void {
    this.state.agent_pool.set(agent.id, agent);
    this.log(CoordinationEvent.AGENT_AVAILABLE, undefined, agent.id, {
      message: `Agent ${agent.id} registered`,
      role: agent.role
    });
  }
  
  /**
   * 批量注册智能体
   */
  registerAgents(agents: AgentProfile[]): void {
    agents.forEach(agent => this.registerAgent(agent));
    console.log(`[Manager] Registered ${agents.length} agents`);
  }
  
  /**
   * 更新智能体状态
   */
  updateAgentStatus(agentId: string, updates: Partial<AgentProfile>): void {
    const agent = this.state.agent_pool.get(agentId);
    if (agent) {
      Object.assign(agent, updates);
      
      // 检查是否过载
      if (agent.current_load > 0.8) {
        this.log(CoordinationEvent.AGENT_OVERLOADED, undefined, agentId, {
          load: agent.current_load
        });
      }
    }
  }
  
  /**
   * 获取所有智能体
   */
  getAgents(): AgentProfile[] {
    return Array.from(this.state.agent_pool.values());
  }
  
  /**
   * 获取可用智能体
   */
  getAvailableAgents(): AgentProfile[] {
    return this.getAgents().filter(a => a.current_load < 0.8);
  }
  
  // ==========================================================================
  // 任务管理
  // ==========================================================================
  
  /**
   * 添加任务
   */
  async addTask(task: Task): Promise<AssignmentResult | null> {
    // 添加到任务池
    this.state.current_tasks.set(task.id, task);
    
    this.log(CoordinationEvent.TASK_CREATED, task.id, undefined, {
      title: task.title,
      priority: task.priority
    });
    
    // 立即尝试分配
    const availableAgents = this.getAvailableAgents();
    const assignment = findBestAgent(task, availableAgents);
    
    if (assignment) {
      await this.assignTask(task, assignment);
      return assignment;
    }
    
    console.log(`[Manager] Task ${task.id} queued (no available agents)`);
    return null;
  }
  
  /**
   * 批量添加任务
   */
  async addTasks(tasks: Task[]): Promise<Map<string, AssignmentResult>> {
    const results = new Map<string, AssignmentResult>();
    
    for (const task of tasks) {
      const result = await this.addTask(task);
      if (result) {
        results.set(task.id, result);
      }
    }
    
    return results;
  }
  
  /**
   * 分配任务
   */
  private async assignTask(task: Task, assignment: AssignmentResult): Promise<void> {
    // 更新任务状态
    task.assigned_to = assignment.assigned_to;
    task.status = TaskStatus.ASSIGNED;
    task.updated_at = new Date();
    
    // 更新智能体负载
    const agent = this.state.agent_pool.get(assignment.assigned_to);
    if (agent) {
      agent.current_load += 0.1;
    }
    
    // 记录分配
    this.state.active_assignments.set(task.id, assignment);
    
    this.log(CoordinationEvent.TASK_ASSIGNED, task.id, assignment.assigned_to, {
      confidence: assignment.confidence,
      reason: assignment.reason
    });
    
    console.log(`[Manager] Task ${task.id} assigned to ${assignment.assigned_to}`);
  }
  
  /**
   * 报告任务完成
   */
  async reportTaskCompletion(
    taskId: string,
    result: any
  ): Promise<ValidationResult> {
    const task = this.state.current_tasks.get(taskId);
    if (!task) {
      throw new Error(`Task ${taskId} not found`);
    }
    
    // 验证结果
    const validation = await this.validator.validateTask(task, result);
    this.state.pending_validations.set(taskId, validation);
    
    if (validation.passed) {
      // 标记任务完成
      task.status = TaskStatus.COMPLETED;
      task.updated_at = new Date();
      
      // 释放智能体负载
      this.releaseAgentLoad(task.assigned_to!);
      
      this.log(CoordinationEvent.TASK_COMPLETED, taskId, task.assigned_to, {
        score: validation.score,
        checks: validation.checks.length
      });
      
      console.log(`[Manager] Task ${taskId} completed (score: ${validation.score.toFixed(2)})`);
    } else {
      // 处理失败
      await this.handleTaskFailure(taskId, result, validation);
    }
    
    return validation;
  }
  
  /**
   * 处理任务失败
   */
  private async handleTaskFailure(
    taskId: string,
    result: any,
    validation: ValidationResult
  ): Promise<void> {
    const task = this.state.current_tasks.get(taskId);
    if (!task) return;
    
    this.log(CoordinationEvent.TASK_FAILED, taskId, task.assigned_to, {
      score: validation.score,
      feedback: validation.feedback
    });
    
    // 如果需要修订，保留任务
    if (validation.requires_revision) {
      task.status = TaskStatus.REVIEW;
      console.log(`[Manager] Task ${taskId} requires revision`);
      return;
    }
    
    // 尝试重新分配
    const reassignCount = (task as any).reassign_count || 0;
    
    if (reassignCount < MANAGER_CONFIG.max_reassign_attempts) {
      const newAssignment = reassignFailedTask(
        task,
        this.getAgents(),
        task.assigned_to!
      );
      
      if (newAssignment) {
        (task as any).reassign_count = reassignCount + 1;
        await this.assignTask(task, newAssignment);
        console.log(`[Manager] Task ${taskId} reassigned to ${newAssignment.assigned_to}`);
        return;
      }
    }
    
    // 无法重新分配，标记失败
    task.status = TaskStatus.FAILED;
    this.releaseAgentLoad(task.assigned_to!);
    console.log(`[Manager] Task ${taskId} failed permanently`);
  }
  
  /**
   * 释放智能体负载
   */
  private releaseAgentLoad(agentId: string): void {
    const agent = this.state.agent_pool.get(agentId);
    if (agent) {
      agent.current_load = Math.max(0, agent.current_load - 0.1);
    }
  }
  
  // ==========================================================================
  // 冲突处理
  // ==========================================================================
  
  /**
   * 检测并处理冲突
   */
  private async detectAndResolveConflicts(): Promise<void> {
    const tasks = Array.from(this.state.current_tasks.values());
    const conflicts = this.conflictDetector.detectAllConflicts(tasks);
    
    for (const conflict of conflicts) {
      // 记录冲突
      this.state.active_conflicts.set(conflict.id, conflict);
      
      this.log(CoordinationEvent.CONFLICT_DETECTED, undefined, undefined, {
        conflict_id: conflict.id,
        type: conflict.type,
        severity: conflict.severity,
        description: conflict.description
      });
      
      // 尝试自动解决
      if (conflict.severity !== ConflictSeverity.CRITICAL) {
        const resolution = await this.conflictResolver.resolve(
          conflict,
          tasks,
          this.getAgents()
        );
        
        conflict.resolution = resolution;
        
        if (resolution.resolved_at) {
          this.state.active_conflicts.delete(conflict.id);
          
          this.log(CoordinationEvent.CONFLICT_RESOLVED, undefined, undefined, {
            conflict_id: conflict.id,
            strategy: resolution.strategy,
            action: resolution.action
          });
          
          console.log(`[Manager] Conflict ${conflict.id} resolved: ${resolution.action}`);
        }
      } else {
        // 关键冲突需要人工介入
        console.log(`[Manager] Critical conflict ${conflict.id} requires manual intervention`);
      }
    }
  }
  
  /**
   * 获取活跃冲突
   */
  getActiveConflicts(): Conflict[] {
    return Array.from(this.state.active_conflicts.values());
  }
  
  // ==========================================================================
  // 协调循环
  // ==========================================================================
  
  /**
   * 执行一次协调
   */
  async coordinate(): Promise<void> {
    if (!this.state.is_active) {
      return;
    }
    
    this.state.coordination_count++;
    this.state.last_coordinated = new Date();
    
    console.log(`[Manager] Coordination cycle #${this.state.coordination_count}`);
    
    // 1. 检查待分配任务
    await this.assignPendingTasks();
    
    // 2. 检查任务超时
    await this.checkTaskTimeouts();
    
    // 3. 检测并处理冲突
    await this.detectAndResolveConflicts();
    
    // 4. 清理完成的任务
    await this.cleanupCompletedTasks();
  }
  
  /**
   * 分配待处理任务
   */
  private async assignPendingTasks(): Promise<void> {
    const pendingTasks = Array.from(this.state.current_tasks.values())
      .filter(t => t.status === TaskStatus.PENDING);
    
    if (pendingTasks.length === 0) {
      return;
    }
    
    const availableAgents = this.getAvailableAgents();
    
    if (availableAgents.length === 0) {
      console.log('[Manager] No available agents for pending tasks');
      return;
    }
    
    // 批量分配
    const assignments = assignMultipleTasks(pendingTasks, availableAgents);
    
    for (const [taskId, assignment] of assignments) {
      const task = this.state.current_tasks.get(taskId);
      if (task) {
        await this.assignTask(task, assignment);
      }
    }
    
    console.log(`[Manager] Assigned ${assignments.size} pending tasks`);
  }
  
  /**
   * 检查任务超时
   */
  private async checkTaskTimeouts(): Promise<void> {
    const now = Date.now();
    const timeoutMs = MANAGER_CONFIG.task_timeout_hours * 60 * 60 * 1000;
    
    for (const task of this.state.current_tasks.values()) {
      if (task.status === TaskStatus.IN_PROGRESS) {
        const elapsed = now - task.updated_at.getTime();
        
        if (elapsed > timeoutMs) {
          console.log(`[Manager] Task ${task.id} timed out`);
          task.status = TaskStatus.FAILED;
          this.releaseAgentLoad(task.assigned_to!);
          
          this.log(CoordinationEvent.TASK_FAILED, task.id, task.assigned_to, {
            reason: 'timeout',
            elapsed_hours: elapsed / (60 * 60 * 1000)
          });
        }
      }
    }
  }
  
  /**
   * 清理完成的任务
   */
  private async cleanupCompletedTasks(): Promise<void> {
    const retentionMs = MANAGER_CONFIG.log_retention_days * 24 * 60 * 60 * 1000;
    const cutoff = Date.now() - retentionMs;
    
    for (const [taskId, task] of this.state.current_tasks) {
      if (
        (task.status === TaskStatus.COMPLETED || task.status === TaskStatus.FAILED) &&
        task.updated_at.getTime() < cutoff
      ) {
        this.state.current_tasks.delete(taskId);
        this.state.active_assignments.delete(taskId);
        this.state.pending_validations.delete(taskId);
      }
    }
  }
  
  // ==========================================================================
  // 状态和指标
  // ==========================================================================
  
  /**
   * 获取管理器状态
   */
  getState(): ManagerState {
    return { ...this.state };
  }
  
  /**
   * 获取协调指标
   */
  getMetrics(): CoordinationMetrics {
    const tasks = Array.from(this.state.current_tasks.values());
    const completed = tasks.filter(t => t.status === TaskStatus.COMPLETED);
    const failed = tasks.filter(t => t.status === TaskStatus.FAILED);
    
    const agentUtilization = new Map<string, number>();
    this.state.agent_pool.forEach((agent, id) => {
      agentUtilization.set(id, agent.current_load);
    });
    
    const resolvedConflicts = this.coordinationLog.filter(
      log => log.event === CoordinationEvent.CONFLICT_RESOLVED
    ).length;
    
    const totalConflicts = this.coordinationLog.filter(
      log => log.event === CoordinationEvent.CONFLICT_DETECTED
    ).length;
    
    return {
      tasks_completed: completed.length,
      tasks_failed: failed.length,
      avg_completion_time: 0, // TODO: 计算平均完成时间
      agent_utilization: agentUtilization,
      conflict_count: totalConflicts,
      conflict_resolution_rate: totalConflicts > 0 
        ? resolvedConflicts / totalConflicts 
        : 1.0
    };
  }
  
  /**
   * 获取协调日志
   */
  getLogs(limit?: number): CoordinationLog[] {
    const logs = [...this.coordinationLog].reverse();
    return limit ? logs.slice(0, limit) : logs;
  }
  
  // ==========================================================================
  // 辅助方法
  // ==========================================================================
  
  /**
   * 记录日志
   */
  private log(
    event: CoordinationEvent,
    taskId?: string,
    agentId?: string,
    details?: Record<string, any>
  ): void {
    this.coordinationLog.push({
      timestamp: new Date(),
      event,
      task_id: taskId,
      agent_id: agentId,
      details: details || {}
    });
    
    // 保持日志大小合理
    if (this.coordinationLog.length > 1000) {
      this.coordinationLog = this.coordinationLog.slice(-500);
    }
  }
  
  /**
   * 健康检查
   */
  healthCheck(): {
    healthy: boolean;
    issues: string[];
  } {
    const issues: string[] = [];
    
    // 检查智能体池
    if (this.state.agent_pool.size === 0) {
      issues.push('No agents registered');
    }
    
    // 检查活跃冲突
    const criticalConflicts = Array.from(this.state.active_conflicts.values())
      .filter(c => c.severity === ConflictSeverity.CRITICAL);
    
    if (criticalConflicts.length > 0) {
      issues.push(`${criticalConflicts.length} critical conflicts unresolved`);
    }
    
    // 检查过载智能体
    const overloadedAgents = Array.from(this.state.agent_pool.values())
      .filter(a => a.current_load > 0.9);
    
    if (overloadedAgents.length > 0) {
      issues.push(`${overloadedAgents.length} agents overloaded`);
    }
    
    return {
      healthy: issues.length === 0,
      issues
    };
  }
}

// ============================================================================
// 导出单例
// ============================================================================

export const coordinationManager = new CoordinationManager();

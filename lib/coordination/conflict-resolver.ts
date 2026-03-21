/**
 * 冲突处理机制
 * 
 * 核心功能：
 * 1. 冲突检测
 * 2. 严重程度评估
 * 3. 自动解决策略
 * 4. 升级机制
 */

import {
  Conflict,
  ConflictType,
  ConflictSeverity,
  ConflictResolution,
  ResolutionStrategy,
  Task,
  AgentProfile
} from './types';

// ============================================================================
// 冲突检测配置
// ============================================================================

const CONFLICT_CONFIG = {
  // 资源竞争阈值
  resource_contention_threshold: 3, // 多少个任务竞争同一资源
  
  // 截止时间缓冲
  deadline_buffer_hours: 2,
  
  // 自动解决尝试次数
  max_auto_resolve_attempts: 3,
  
  // 冲突冷却时间（毫秒）
  conflict_cooldown_ms: 60000
};

// ============================================================================
// 冲突检测器
// ============================================================================

export class ConflictDetector {
  /**
   * 检测资源竞争冲突
   */
  detectResourceContention(tasks: Task[]): Conflict | null {
    // 统计每个智能体的任务数
    const agentTaskCount = new Map<string, Task[]>();
    
    for (const task of tasks) {
      if (task.assigned_to) {
        if (!agentTaskCount.has(task.assigned_to)) {
          agentTaskCount.set(task.assigned_to, []);
        }
        agentTaskCount.get(task.assigned_to)!.push(task);
      }
    }
    
    // 检查是否超过阈值
    for (const [agentId, agentTasks] of agentTaskCount) {
      const activeTasks = agentTasks.filter(t => 
        t.status !== 'completed' && t.status !== 'failed'
      );
      
      if (activeTasks.length >= CONFLICT_CONFIG.resource_contention_threshold) {
        return {
          id: `conflict-resource-${agentId}-${Date.now()}`,
          type: ConflictType.RESOURCE_CONTENTION,
          severity: this.assessResourceContentionSeverity(activeTasks),
          description: `智能体 ${agentId} 同时处理 ${activeTasks.length} 个任务，存在资源竞争`,
          involved_agents: [agentId],
          involved_tasks: activeTasks.map(t => t.id),
          detected_at: new Date()
        };
      }
    }
    
    return null;
  }
  
  /**
   * 评估资源竞争严重程度
   */
  private assessResourceContentionSeverity(tasks: Task[]): ConflictSeverity {
    // 检查是否有高优先级任务
    const hasHighPriority = tasks.some(t => 
      t.priority === 'critical' || t.priority === 'high'
    );
    
    // 检查是否有紧急截止时间
    const hasUrgentDeadline = tasks.some(t => {
      if (!t.deadline) return false;
      const hoursUntilDeadline = (t.deadline.getTime() - Date.now()) / (1000 * 60 * 60);
      return hoursUntilDeadline < CONFLICT_CONFIG.deadline_buffer_hours;
    });
    
    if (hasHighPriority && hasUrgentDeadline) {
      return ConflictSeverity.CRITICAL;
    } else if (hasHighPriority || hasUrgentDeadline) {
      return ConflictSeverity.HIGH;
    } else if (tasks.length >= 4) {
      return ConflictSeverity.MEDIUM;
    }
    
    return ConflictSeverity.LOW;
  }
  
  /**
   * 检测依赖循环
   */
  detectDependencyCycle(tasks: Task[]): Conflict | null {
    const taskMap = new Map<string, Task>();
    tasks.forEach(t => taskMap.set(t.id, t));
    
    // 深度优先搜索检测循环
    const visited = new Set<string>();
    const recursionStack = new Set<string>();
    
    for (const task of tasks) {
      if (this.hasCycleDFS(task.id, taskMap, visited, recursionStack)) {
        return {
          id: `conflict-cycle-${Date.now()}`,
          type: ConflictType.DEPENDENCY_CYCLE,
          severity: ConflictSeverity.HIGH,
          description: '检测到任务依赖循环',
          involved_agents: [],
          involved_tasks: Array.from(recursionStack),
          detected_at: new Date()
        };
      }
    }
    
    return null;
  }
  
  /**
   * DFS检测循环
   */
  private hasCycleDFS(
    taskId: string,
    taskMap: Map<string, Task>,
    visited: Set<string>,
    recursionStack: Set<string>
  ): boolean {
    if (recursionStack.has(taskId)) {
      return true;
    }
    
    if (visited.has(taskId)) {
      return false;
    }
    
    visited.add(taskId);
    recursionStack.add(taskId);
    
    const task = taskMap.get(taskId);
    if (task && task.dependencies) {
      for (const depId of task.dependencies) {
        if (this.hasCycleDFS(depId, taskMap, visited, recursionStack)) {
          return true;
        }
      }
    }
    
    recursionStack.delete(taskId);
    return false;
  }
  
  /**
   * 检测优先级冲突
   */
  detectPriorityConflict(tasks: Task[]): Conflict | null {
    // 找出同一智能体的所有高优先级任务
    const agentHighPriorityTasks = new Map<string, Task[]>();
    
    for (const task of tasks) {
      if (task.assigned_to && (task.priority === 'critical' || task.priority === 'high')) {
        if (!agentHighPriorityTasks.has(task.assigned_to)) {
          agentHighPriorityTasks.set(task.assigned_to, []);
        }
        agentHighPriorityTasks.get(task.assigned_to)!.push(task);
      }
    }
    
    // 检查是否有多于一个高优先级任务
    for (const [agentId, highTasks] of agentHighPriorityTasks) {
      if (highTasks.length > 1) {
        // 检查截止时间是否冲突
        const sortedByDeadline = highTasks
          .filter(t => t.deadline)
          .sort((a, b) => a.deadline!.getTime() - b.deadline!.getTime());
        
        if (sortedByDeadline.length >= 2) {
          return {
            id: `conflict-priority-${agentId}-${Date.now()}`,
            type: ConflictType.PRIORITY_CONFLICT,
            severity: ConflictSeverity.HIGH,
            description: `智能体 ${agentId} 有 ${highTasks.length} 个高优先级任务，存在优先级冲突`,
            involved_agents: [agentId],
            involved_tasks: highTasks.map(t => t.id),
            detected_at: new Date()
          };
        }
      }
    }
    
    return null;
  }
  
  /**
   * 检测截止时间冲突
   */
  detectDeadlineConflict(tasks: Task[]): Conflict | null {
    // 按智能体分组
    const agentTasks = new Map<string, Task[]>();
    
    for (const task of tasks) {
      if (task.assigned_to && task.deadline) {
        if (!agentTasks.has(task.assigned_to)) {
          agentTasks.set(task.assigned_to, []);
        }
        agentTasks.get(task.assigned_to)!.push(task);
      }
    }
    
    // 检查时间冲突
    for (const [agentId, agentTaskList] of agentTasks) {
      // 按截止时间排序
      const sorted = agentTaskList.sort((a, b) => 
        a.deadline!.getTime() - b.deadline!.getTime()
      );
      
      // 检查是否有重叠
      for (let i = 0; i < sorted.length - 1; i++) {
        const current = sorted[i];
        const next = sorted[i + 1];
        
        const estimatedFinish = new Date(
          current.deadline!.getTime() + 
          (current.estimated_hours || 4) * 60 * 60 * 1000
        );
        
        if (estimatedFinish > next.deadline!) {
          return {
            id: `conflict-deadline-${agentId}-${Date.now()}`,
            type: ConflictType.DEADLINE_CONFLICT,
            severity: ConflictSeverity.HIGH,
            description: `智能体 ${agentId} 的任务 "${current.title}" 可能无法在 "${next.title}" 截止前完成`,
            involved_agents: [agentId],
            involved_tasks: [current.id, next.id],
            detected_at: new Date()
          };
        }
      }
    }
    
    return null;
  }
  
  /**
   * 全面冲突检测
   */
  detectAllConflicts(tasks: Task[]): Conflict[] {
    const conflicts: Conflict[] = [];
    
    const detectors = [
      () => this.detectResourceContention(tasks),
      () => this.detectDependencyCycle(tasks),
      () => this.detectPriorityConflict(tasks),
      () => this.detectDeadlineConflict(tasks)
    ];
    
    for (const detector of detectors) {
      const conflict = detector();
      if (conflict) {
        conflicts.push(conflict);
      }
    }
    
    return conflicts;
  }
}

// ============================================================================
// 冲突解决器
// ============================================================================

export class ConflictResolver {
  /**
   * 自动解决冲突
   */
  async resolve(
    conflict: Conflict,
    tasks: Task[],
    agents: AgentProfile[]
  ): Promise<ConflictResolution> {
    switch (conflict.type) {
      case ConflictType.RESOURCE_CONTENTION:
        return this.resolveResourceContention(conflict, tasks, agents);
      
      case ConflictType.DEPENDENCY_CYCLE:
        return this.resolveDependencyCycle(conflict, tasks);
      
      case ConflictType.PRIORITY_CONFLICT:
        return this.resolvePriorityConflict(conflict, tasks);
      
      case ConflictType.DEADLINE_CONFLICT:
        return this.resolveDeadlineConflict(conflict, tasks, agents);
      
      default:
        return this.escalate(conflict);
    }
  }
  
  /**
   * 解决资源竞争
   */
  private resolveResourceContention(
    conflict: Conflict,
    tasks: Task[],
    agents: AgentProfile[]
  ): ConflictResolution {
    const agentId = conflict.involved_agents[0];
    const conflictingTasks = tasks.filter(t => 
      conflict.involved_tasks.includes(t.id)
    );
    
    // 策略1：分配给其他智能体（如果可能）
    const alternativeAgents = agents.filter(a => 
      a.id !== agentId && a.current_load < 0.5
    );
    
    if (alternativeAgents.length > 0) {
      return {
        strategy: ResolutionStrategy.SKILL_BASED,
        action: `将低优先级任务重新分配给 ${alternativeAgents[0].id}`,
        assigned_to: alternativeAgents[0].id,
        resolved_at: new Date()
      };
    }
    
    // 策略2：按优先级排序，暂停低优先级任务
    const sortedTasks = conflictingTasks.sort((a, b) => {
      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });
    
    return {
      strategy: ResolutionStrategy.PRIORITY_BASED,
      action: `按优先级处理任务，暂停低优先级任务`,
      deadline: new Date(Date.now() + 4 * 60 * 60 * 1000) // 4小时后
    };
  }
  
  /**
   * 解决依赖循环
   */
  private resolveDependencyCycle(
    conflict: Conflict,
    tasks: Task[]
  ): ConflictResolution {
    // 依赖循环需要人工干预或打破循环
    const taskMap = new Map<string, Task>();
    tasks.forEach(t => taskMap.set(t.id, t));
    
    // 找到可以打破循环的依赖
    for (const taskId of conflict.involved_tasks) {
      const task = taskMap.get(taskId);
      if (task && task.dependencies && task.dependencies.length > 0) {
        // 建议移除一个依赖
        const depToRemove = task.dependencies[task.dependencies.length - 1];
        return {
          strategy: ResolutionStrategy.ESCALATION,
          action: `建议移除任务 ${taskId} 对 ${depToRemove} 的依赖以打破循环`,
          resolved_at: new Date()
        };
      }
    }
    
    return this.escalate(conflict);
  }
  
  /**
   * 解决优先级冲突
   */
  private resolvePriorityConflict(
    conflict: Conflict,
    tasks: Task[]
  ): ConflictResolution {
    const conflictingTasks = tasks.filter(t => 
      conflict.involved_tasks.includes(t.id)
    );
    
    // 按截止时间和优先级排序
    const sorted = conflictingTasks.sort((a, b) => {
      // 先按优先级
      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      
      // 再按截止时间
      if (a.deadline && b.deadline) {
        return a.deadline.getTime() - b.deadline.getTime();
      }
      
      return 0;
    });
    
    return {
      strategy: ResolutionStrategy.SEQUENTIAL,
      action: `按优先级和截止时间顺序执行: ${sorted.map(t => t.title).join(' → ')}`,
      resolved_at: new Date()
    };
  }
  
  /**
   * 解决截止时间冲突
   */
  private resolveDeadlineConflict(
    conflict: Conflict,
    tasks: Task[],
    agents: AgentProfile[]
  ): ConflictResolution {
    const conflictingTasks = tasks.filter(t => 
      conflict.involved_tasks.includes(t.id)
    );
    
    // 策略1：拆分任务
    if (conflictingTasks.length === 2) {
      return {
        strategy: ResolutionStrategy.SPLIT_TASK,
        action: `将任务拆分为更小的子任务，或延长截止时间`,
        assigned_to: conflict.involved_agents[0]
      };
    }
    
    // 策略2：协商（需要人工决策）
    return {
      strategy: ResolutionStrategy.NEGOTIATION,
      action: `需要协商调整截止时间或任务分配`
    };
  }
  
  /**
   * 升级冲突
   */
  private escalate(conflict: Conflict): ConflictResolution {
    return {
      strategy: ResolutionStrategy.ESCALATION,
      action: `冲突严重程度 ${conflict.severity}，需要人工介入`,
      assigned_to: 'ceo', // 升级到CEO
      deadline: new Date(Date.now() + 2 * 60 * 60 * 1000) // 2小时内处理
    };
  }
  
  /**
   * 评估解决方案效果
   */
  assessResolution(
    conflict: Conflict,
    resolution: ConflictResolution
  ): boolean {
    // 根据策略评估成功的可能性
    const successRates: Record<ResolutionStrategy, number> = {
      [ResolutionStrategy.PRIORITY_BASED]: 0.85,
      [ResolutionStrategy.SKILL_BASED]: 0.80,
      [ResolutionStrategy.ROUND_ROBIN]: 0.70,
      [ResolutionStrategy.ESCALATION]: 0.95,
      [ResolutionStrategy.NEGOTIATION]: 0.75,
      [ResolutionStrategy.SPLIT_TASK]: 0.80,
      [ResolutionStrategy.SEQUENTIAL]: 0.85
    };
    
    const baseRate = successRates[resolution.strategy] || 0.5;
    
    // 根据冲突严重程度调整
    const severityModifiers = {
      [ConflictSeverity.LOW]: 1.1,
      [ConflictSeverity.MEDIUM]: 1.0,
      [ConflictSeverity.HIGH]: 0.9,
      [ConflictSeverity.CRITICAL]: 0.75
    };
    
    return baseRate * severityModifiers[conflict.severity] > 0.7;
  }
}

// ============================================================================
// 导出
// ============================================================================

export const conflictDetector = new ConflictDetector();
export const conflictResolver = new ConflictResolver();

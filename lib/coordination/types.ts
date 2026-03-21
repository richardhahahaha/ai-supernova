/**
 * 协调机制类型定义
 * 
 * 参考 CrewAI Hierarchical Process 设计
 */

import { Agent } from '@/types/database';

// ============================================================================
// 任务类型
// ============================================================================

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  required_skills: string[];
  required_role?: AgentRole;
  dependencies: string[]; // 依赖的任务ID
  estimated_hours?: number;
  assigned_to?: string; // 智能体ID
  created_at: Date;
  updated_at: Date;
  deadline?: Date;
}

export enum TaskPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export enum TaskStatus {
  PENDING = 'pending',
  ASSIGNED = 'assigned',
  IN_PROGRESS = 'in_progress',
  REVIEW = 'review',
  COMPLETED = 'completed',
  FAILED = 'failed',
  BLOCKED = 'blocked'
}

// ============================================================================
// 智能体角色
// ============================================================================

export enum AgentRole {
  // 管理层
  CEO = 'ceo',
  CTO = 'cto',
  CPO = 'cpo',
  
  // 产品团队
  PM = 'pm',
  UX = 'ux',
  UI = 'ui',
  
  // 技术团队
  TECH_LEAD = 'tech_lead',
  BACKEND = 'backend',
  FRONTEND = 'frontend',
  DEVOPS = 'devops',
  QA = 'qa',
  
  // 运营团队
  ANALYST = 'analyst',
  SUPPORT = 'support'
}

export enum AgentLevel {
  MANAGEMENT = 'management',
  TEAM_LEAD = 'team_lead',
  EXECUTOR = 'executor'
}

export interface AgentProfile {
  id: string;
  role: AgentRole;
  level: AgentLevel;
  skills: string[];
  current_load: number; // 0-1 之间
  max_concurrent_tasks: number;
  performance_score: number; // 0-1 之间
  specializations: string[];
}

// ============================================================================
// 任务分配
// ============================================================================

export interface AssignmentResult {
  task_id: string;
  assigned_to: string;
  confidence: number; // 0-1 之间
  reason: string;
  alternatives?: Array<{
    agent_id: string;
    score: number;
  }>;
}

export interface AssignmentScore {
  agent_id: string;
  total_score: number;
  skill_match: number;
  load_factor: number;
  performance_factor: number;
  specialization_bonus: number;
  role_match: number;
}

// ============================================================================
// 结果验证
// ============================================================================

export interface ValidationResult {
  task_id: string;
  passed: boolean;
  score: number; // 0-1 之间
  checks: ValidationCheck[];
  feedback: string[];
  requires_revision: boolean;
}

export interface ValidationCheck {
  name: string;
  passed: boolean;
  score: number;
  details: string;
}

export enum ValidationType {
  FUNCTIONAL = 'functional',
  CODE_QUALITY = 'code_quality',
  PERFORMANCE = 'performance',
  SECURITY = 'security',
  COMPLETENESS = 'completeness',
  USER_ACCEPTANCE = 'user_acceptance'
}

// ============================================================================
// 冲突处理
// ============================================================================

export enum ConflictType {
  RESOURCE_CONTENTION = 'resource_contention', // 资源竞争
  DEPENDENCY_CYCLE = 'dependency_cycle', // 依赖循环
  PRIORITY_CONFLICT = 'priority_conflict', // 优先级冲突
  SKILL_OVERLAP = 'skill_overlap', // 技能重叠
  DEADLINE_CONFLICT = 'deadline_conflict', // 截止时间冲突
  OPINION_DIFFERENCE = 'opinion_difference' // 意见分歧
}

export enum ConflictSeverity {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface Conflict {
  id: string;
  type: ConflictType;
  severity: ConflictSeverity;
  description: string;
  involved_agents: string[];
  involved_tasks: string[];
  detected_at: Date;
  resolution?: ConflictResolution;
}

export interface ConflictResolution {
  strategy: ResolutionStrategy;
  action: string;
  assigned_to?: string;
  deadline?: Date;
  resolved_at?: Date;
}

export enum ResolutionStrategy {
  PRIORITY_BASED = 'priority_based', // 按优先级
  ROUND_ROBIN = 'round_robin', // 轮流
  SKILL_BASED = 'skill_based', // 按技能
  ESCALATION = 'escalation', // 升级
  NEGOTIATION = 'negotiation', // 协商
  SPLIT_TASK = 'split_task', // 拆分任务
  SEQUENTIAL = 'sequential' // 顺序执行
}

// ============================================================================
// 管理器状态
// ============================================================================

export interface ManagerState {
  is_active: boolean;
  current_tasks: Map<string, Task>;
  agent_pool: Map<string, AgentProfile>;
  active_assignments: Map<string, AssignmentResult>;
  pending_validations: Map<string, ValidationResult>;
  active_conflicts: Map<string, Conflict>;
  last_coordinated: Date;
  coordination_count: number;
}

export interface CoordinationMetrics {
  tasks_completed: number;
  tasks_failed: number;
  avg_completion_time: number;
  agent_utilization: Map<string, number>;
  conflict_count: number;
  conflict_resolution_rate: number;
}

// ============================================================================
// 协调事件
// ============================================================================

export enum CoordinationEvent {
  TASK_CREATED = 'task_created',
  TASK_ASSIGNED = 'task_assigned',
  TASK_COMPLETED = 'task_completed',
  TASK_FAILED = 'task_failed',
  CONFLICT_DETECTED = 'conflict_detected',
  CONFLICT_RESOLVED = 'conflict_resolved',
  AGENT_AVAILABLE = 'agent_available',
  AGENT_OVERLOADED = 'agent_overloaded',
  VALIDATION_PASSED = 'validation_passed',
  VALIDATION_FAILED = 'validation_failed'
}

export interface CoordinationLog {
  timestamp: Date;
  event: CoordinationEvent;
  task_id?: string;
  agent_id?: string;
  conflict_id?: string;
  details: Record<string, any>;
}

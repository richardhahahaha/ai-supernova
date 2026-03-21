/**
 * 数据库类型定义
 * 为协调机制和自愈机制提供类型支持
 */

export interface DatabaseTask {
  id: string;
  title: string;
  description?: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  assigned_to?: string;
  created_at: string;
  updated_at: string;
  dependencies?: string[];
  metadata?: Record<string, any>;
}

export interface DatabaseAgent {
  id: string;
  name: string;
  role: string;
  status: 'online' | 'offline' | 'busy';
  current_tasks: number;
  max_tasks: number;
  performance_score: number;
  skills?: string[];
  last_heartbeat?: string;
}

export interface DatabaseWorkflow {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  current_step: number;
  total_steps: number;
  created_at: string;
  updated_at: string;
}

export interface DatabaseLog {
  id: string;
  agent_id?: string;
  level: 'info' | 'warning' | 'error' | 'debug';
  message: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

/**
 * 工作流类型定义
 * 参考 CrewAI Flows 设计
 */

export type FlowStatus = 'pending' | 'running' | 'paused' | 'completed' | 'failed';

export type FlowStep = {
  id: string;
  name: string;
  type: 'start' | 'listen' | 'router' | 'action';
  status: FlowStatus;
  handler: string; // 智能体ID或处理函数
  dependencies?: string[]; // 依赖的步骤
  condition?: (result: any) => boolean | string; // 条件函数或分支
  timeout?: number; // 超时时间（秒）
  retryCount?: number;
  maxRetries?: number;
};

export type FlowContext = {
  id: string;
  workflowId: string;
  currentStep: number;
  status: FlowStatus;
  data: Record<string, any>;
  startTime: Date;
  lastUpdate: Date;
  metadata?: Record<string, any>;
};

export interface FlowDefinition {
  id: string;
  name: string;
  description?: string;
  steps: FlowStep[];
  initialState?: Record<string, any>;
  persistence?: boolean;
}

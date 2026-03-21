// 工作流引擎核心实现
// 参考 CrewAI Flows 设计

import { 
  FlowState, 
  StepDefinition, 
  StepExecutor, 
  FlowDefinition,
  WorkflowInstance,
  StepExecution,
  FlowEvent,
  FlowEventHandler,
  FlowEngineConfig,
  StepContext,
  RouterDefinition,
  ListenerDefinition,
  WorkflowStatus,
  StepStatus
} from './types';
import { getSupabaseServer } from '../supabase/client';

// 默认配置
const DEFAULT_CONFIG: FlowEngineConfig = {
  persistToDatabase: true,
  emitEvents: true,
  maxConcurrentSteps: 1,
  defaultTimeout: 300, // 5分钟
  defaultRetryPolicy: {
    maxRetries: 3,
    backoff: 'exponential',
    initialDelay: 1000,
    maxDelay: 30000
  }
};

/**
 * 工作流引擎
 */
export class FlowEngine {
  private definition: FlowDefinition;
  private config: FlowEngineConfig;
  private eventHandlers: Map<string, FlowEventHandler[]>;
  private supabase: any;

  constructor(definition: FlowDefinition, config?: Partial<FlowEngineConfig>) {
    this.definition = definition;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.eventHandlers = new Map();
    
    if (this.config.persistToDatabase) {
      this.supabase = getSupabaseServer();
    }
  }

  /**
   * 启动工作流
   */
  async start(initialState?: FlowState): Promise<WorkflowInstance> {
    const instanceId = `flow-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const state: FlowState = {
      ...initialState,
      _metadata: {
        instanceId,
        workflowId: this.definition.id,
        startTime: new Date(),
        currentStep: 0
      }
    };

    // 创建实例记录
    const instance: WorkflowInstance = {
      id: '',
      instance_id: instanceId,
      workflow_id: this.definition.id,
      workflow_name: this.definition.name,
      status: 'running',
      current_step: 0,
      total_steps: this.definition.steps.size,
      progress: 0,
      steps: [],
      state,
      metadata: {},
      errors: [],
      start_time: new Date(),
      created_at: new Date(),
      updated_at: new Date()
    };

    // 持久化
    if (this.config.persistToDatabase) {
      await this.persistInstance(instance);
    }

    // 触发开始事件
    await this.emitEvent({
      type: 'flow:start',
      instanceId,
      workflowId: this.definition.id,
      timestamp: new Date(),
      payload: { state }
    });

    // 执行工作流
    try {
      await this.execute(instance);
      instance.status = 'completed';
      instance.end_time = new Date();
    } catch (error: any) {
      instance.status = 'failed';
      instance.end_time = new Date();
      instance.errors.push({
        message: error.message,
        stack: error.stack,
        timestamp: new Date(),
        recoverable: false
      });
      
      await this.emitEvent({
        type: 'flow:error',
        instanceId,
        workflowId: this.definition.id,
        timestamp: new Date(),
        payload: { error, state: instance.state }
      });
    }

    // 持久化最终状态
    if (this.config.persistToDatabase) {
      await this.persistInstance(instance);
    }

    await this.emitEvent({
      type: 'flow:complete',
      instanceId,
      workflowId: this.definition.id,
      timestamp: new Date(),
      payload: { state: instance.state }
    });

    return instance;
  }

  /**
   * 执行工作流步骤
   */
  private async execute(instance: WorkflowInstance): Promise<void> {
    let currentStepId = this.definition.startStep;
    let stepCount = 0;
    const maxSteps = this.definition.steps.size * 10; // 防止无限循环

    while (currentStepId && stepCount < maxSteps) {
      const step = this.definition.steps.get(currentStepId);
      if (!step) {
        throw new Error(`Step not found: ${currentStepId}`);
      }

      // 检查条件
      if (step.condition && !step.condition(instance.state)) {
        await this.emitEvent({
          type: 'step:skip',
          instanceId: instance.instance_id,
          workflowId: this.definition.id,
          timestamp: new Date(),
          payload: { stepId: currentStepId, state: instance.state }
        });
        
        // 跳过此步骤，查找下一个
        currentStepId = this.findNextStep(currentStepId);
        stepCount++;
        continue;
      }

      // 执行步骤
      const execution = await this.executeStep(currentStepId, step, instance);
      instance.steps.push(execution);
      instance.current_step = stepCount;
      instance.progress = Math.round((stepCount / this.definition.steps.size) * 100);
      instance.updated_at = new Date();

      // 更新状态
      if (execution.result) {
        instance.state = { ...instance.state, ...execution.result };
      }

      // 持久化进度
      if (this.config.persistToDatabase) {
        await this.persistInstance(instance);
      }

      // 检查是否失败
      if (execution.status === 'failed') {
        instance.status = 'failed';
        instance.errors.push({
          stepId: currentStepId,
          message: execution.error || 'Unknown error',
          timestamp: new Date(),
          recoverable: true
        });
        throw new Error(`Step failed: ${currentStepId} - ${execution.error}`);
      }

      // 检查路由器
      const router = this.definition.routers.get(currentStepId);
      if (router) {
        const nextSteps = router.condition(instance.state);
        if (Array.isArray(nextSteps)) {
          // 并行执行（如果配置允许）
          if (this.config.maxConcurrentSteps > 1) {
            await Promise.all(nextSteps.map(s => this.executeStep(s, this.definition.steps.get(s)!, instance)));
          } else {
            // 串行执行
            for (const stepId of nextSteps) {
              const exec = await this.executeStep(stepId, this.definition.steps.get(stepId)!, instance);
              instance.steps.push(exec);
            }
          }
        }
        currentStepId = typeof nextSteps === 'string' ? nextSteps : null;
        
        await this.emitEvent({
          type: 'router:branch',
          instanceId: instance.instance_id,
          workflowId: this.definition.id,
          timestamp: new Date(),
          payload: { stepId: currentStepId, branch: String(nextSteps), state: instance.state }
        });
      } else {
        // 检查监听器
        const listener = this.findListener(currentStepId);
        if (listener) {
          await listener.executor({
            stepId: currentStepId,
            state: instance.state,
            input: instance.state,
            metadata: {
              instanceId: instance.instance_id,
              workflowId: this.definition.id,
              attemptNumber: 0
            }
          });
        }

        // 查找下一个步骤
        currentStepId = this.findNextStep(currentStepId);
      }

      stepCount++;
    }
  }

  /**
   * 执行单个步骤
   */
  private async executeStep(
    stepId: string, 
    step: StepDefinition, 
    instance: WorkflowInstance
  ): Promise<StepExecution> {
    const executor = this.definition.executors.get(stepId);
    if (!executor) {
      throw new Error(`No executor for step: ${stepId}`);
    }

    const execution: StepExecution = {
      stepId,
      stepName: step.name,
      agent: step.agent,
      action: step.action,
      status: 'running',
      startTime: new Date(),
      retryCount: 0
    };

    await this.emitEvent({
      type: 'step:start',
      instanceId: instance.instance_id,
      workflowId: this.definition.id,
      timestamp: new Date(),
      payload: { stepId, state: instance.state }
    });

    // 重试逻辑
    const retryPolicy = step.retryPolicy || this.config.defaultRetryPolicy;
    let lastError: any;

    for (let attempt = 0; attempt <= retryPolicy.maxRetries; attempt++) {
      try {
        execution.retryCount = attempt;
        
        const context: StepContext = {
          stepId,
          state: instance.state,
          input: instance.state,
          metadata: {
            instanceId: instance.instance_id,
            workflowId: this.definition.id,
            attemptNumber: attempt
          }
        };

        const result = await executor(context);
        
        execution.status = 'completed';
        execution.result = result;
        execution.endTime = new Date();
        execution.duration = execution.endTime.getTime() - execution.startTime.getTime();

        await this.emitEvent({
          type: 'step:complete',
          instanceId: instance.instance_id,
          workflowId: this.definition.id,
          timestamp: new Date(),
          payload: { stepId, state: instance.state, result }
        });

        return execution;
      } catch (error: any) {
        lastError = error;
        
        if (attempt < retryPolicy.maxRetries) {
          // 计算延迟
          const delay = this.calculateBackoff(retryPolicy, attempt);
          await this.sleep(delay);
        }
      }
    }

    // 所有重试失败
    execution.status = 'failed';
    execution.error = lastError?.message || 'Unknown error';
    execution.endTime = new Date();
    execution.duration = execution.endTime.getTime() - execution.startTime.getTime();

    await this.emitEvent({
      type: 'step:error',
      instanceId: instance.instance_id,
      workflowId: this.definition.id,
      timestamp: new Date(),
      payload: { stepId, state: instance.state, error: lastError }
    });

    return execution;
  }

  /**
   * 查找下一个步骤
   */
  private findNextStep(currentStepId: string): string | null {
    const stepIds = Array.from(this.definition.steps.keys());
    const currentIndex = stepIds.indexOf(currentStepId);
    
    if (currentIndex === -1 || currentIndex >= stepIds.length - 1) {
      return null;
    }
    
    return stepIds[currentIndex + 1];
  }

  /**
   * 查找监听器
   */
  private findListener(stepId: string): ListenerDefinition | null {
    const listeners = Array.from(this.definition.listeners.values());
    for (const listener of listeners) {
      if (listener.sourceSteps.includes(stepId)) {
        return listener;
      }
    }
    return null;
  }

  /**
   * 计算退避延迟
   */
  private calculateBackoff(policy: any, attempt: number): number {
    const baseDelay = policy.initialDelay || 1000;
    
    switch (policy.backoff) {
      case 'fixed':
        return baseDelay;
      case 'linear':
        return baseDelay * (attempt + 1);
      case 'exponential':
        const delay = baseDelay * Math.pow(2, attempt);
        return Math.min(delay, policy.maxDelay || 30000);
      default:
        return baseDelay;
    }
  }

  /**
   * 持久化实例到数据库
   */
  private async persistInstance(instance: WorkflowInstance): Promise<void> {
    if (!this.supabase) return;

    const data = {
      instance_id: instance.instance_id,
      workflow_id: instance.workflow_id,
      workflow_name: instance.workflow_name,
      status: instance.status,
      current_step: instance.current_step,
      total_steps: instance.total_steps,
      progress: instance.progress,
      steps: instance.steps,
      metadata: { state: instance.state, ...instance.metadata },
      errors: instance.errors,
      start_time: instance.start_time,
      end_time: instance.end_time
    };

    const { error } = await this.supabase
      .from('workflow_instances')
      .upsert(data, { onConflict: 'instance_id' });

    if (error) {
      console.error('Failed to persist workflow instance:', error);
    }
  }

  /**
   * 发送事件
   */
  private async emitEvent(event: FlowEvent): Promise<void> {
    if (!this.config.emitEvents) return;

    const handlers = this.eventHandlers.get(event.type) || [];
    for (const handler of handlers) {
      try {
        await handler(event);
      } catch (error) {
        console.error(`Event handler error for ${event.type}:`, error);
      }
    }

    // 调用全局事件处理器
    const globalHandlers = this.eventHandlers.get('*') || [];
    for (const handler of globalHandlers) {
      try {
        await handler(event);
      } catch (error) {
        console.error('Global event handler error:', error);
      }
    }
  }

  /**
   * 注册事件处理器
   */
  on(eventType: string | '*', handler: FlowEventHandler): void {
    const handlers = this.eventHandlers.get(eventType) || [];
    handlers.push(handler);
    this.eventHandlers.set(eventType, handlers);
  }

  /**
   * 休眠
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * 工作流构建器（流式 API）
 */
export class FlowBuilder {
  private definition: FlowDefinition;

  constructor(id: string, name: string) {
    this.definition = {
      id,
      name,
      steps: new Map(),
      executors: new Map(),
      routers: new Map(),
      listeners: new Map(),
      startStep: '',
      persist: true
    };
  }

  /**
   * 设置起始步骤
   */
  start(stepId: string, executor: StepExecutor): this {
    this.definition.startStep = stepId;
    return this.step(stepId, executor);
  }

  /**
   * 添加步骤
   */
  step(stepId: string, executor: StepExecutor, config?: Partial<StepDefinition>): this {
    this.definition.executors.set(stepId, executor);
    this.definition.steps.set(stepId, {
      id: stepId,
      name: config?.name || stepId,
      ...config
    });
    return this;
  }

  /**
   * 添加路由器
   */
  router(stepId: string, condition: (state: FlowState) => string | string[]): this {
    this.definition.routers.set(stepId, {
      id: `router-${stepId}`,
      condition
    });
    return this;
  }

  /**
   * 添加监听器
   */
  listen(sourceSteps: string[], executor: StepExecutor): this {
    const listenerId = `listener-${this.definition.listeners.size}`;
    this.definition.listeners.set(listenerId, {
      sourceSteps,
      combinator: 'and',
      executor
    });
    return this;
  }

  /**
   * 设置超时
   */
  timeout(minutes: number): this {
    this.definition.timeout = minutes;
    return this;
  }

  /**
   * 设置持久化
   */
  persist(enabled: boolean): this {
    this.definition.persist = enabled;
    return this;
  }

  /**
   * 构建工作流
   */
  build(): FlowDefinition {
    if (!this.definition.startStep) {
      throw new Error('Workflow must have a start step');
    }
    return this.definition;
  }
}

/**
 * 逻辑组合器
 */
export function or_(...stepIds: string[]): string[] {
  return stepIds;
}

export function and_(...stepIds: string[]): string[] {
  return stepIds;
}

/**
 * 快速创建工作流
 */
export function createFlow(id: string, name: string): FlowBuilder {
  return new FlowBuilder(id, name);
}

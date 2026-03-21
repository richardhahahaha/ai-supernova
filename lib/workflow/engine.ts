/**
 * 工作流引擎核心实现
 * 参考 CrewAI Flows
 */

import { FlowDefinition, FlowContext, FlowStatus } from './types';

export class WorkflowEngine {
  private workflows: Map<string, FlowDefinition> = new Map();
  private contexts: Map<string, FlowContext> = new Map();
  
  /**
   * 注册工作流
   */
  register(workflow: FlowDefinition): void {
    this.workflows.set(workflow.id, workflow);
  }
  
  /**
   * 启动工作流
   */
  async start(workflowId: string, initialData?: any): Promise<string> {
    const workflow = this.workflows.get(workflowId);
    if (!workflow) {
      throw new Error(`Workflow ${workflowId} not found`);
    }
    
    const contextId = `${workflowId}-${Date.now().getTime()}`;
    const context: FlowContext = {
      id: contextId,
      workflowId,
      currentStep: 0,
      status: 'running',
      data: initialData || {},
      startTime: new Date(),
      lastUpdate: new Date()
    };
    
    this.contexts.set(contextId, context);
    
    // 执行第一步
    await this.executeStep(contextId, 0);
    
    return contextId;
  }
  
  /**
   * 执行步骤
   */
  private async executeStep(contextId: string, stepIndex: number): Promise<void> {
    const context = this.contexts.get(contextId);
    const workflow = this.workflows.get(context.workflowId);
    
    if (!context || !workflow) {
      return;
    }
    
    const step = workflow.steps[stepIndex];
    if (!step) {
      // 工作流完成
      context.status = 'completed';
      return;
    }
    
    context.currentStep = stepIndex;
    context.lastUpdate = new Date();
    
    // 检查依赖
    if (step.dependencies?.length) {
      // 等待依赖完成（简化实现）
      console.log(`Step ${step.name} waiting for dependencies: ${step.dependencies.join(', ')}`);
    }
    
    // 执行步骤（调用智能体或处理函数）
    console.log(`Executing step: ${step.name} (type: ${step.type})`);
    
    // 根据类型处理
    switch (step.type) {
      case 'start':
        // 起始步骤，自动推进到下一步
        await this.executeStep(contextId, stepIndex + 1);
        break;
        
      case 'router':
        // 路由步骤，根据条件选择分支
        if (step.condition) {
          const result = await this.evaluateCondition(step.condition, context.data);
          console.log(`Router result: ${result}`);
          // 根据结果推进（简化实现）
          await this.executeStep(contextId, stepIndex + 1);
        }
        break;
        
      default:
        // 默认推进
        await this.executeStep(contextId, stepIndex + 1);
    }
  }
  
  /**
   * 评估条件
   */
  private async evaluateCondition(condition: any, data: any): Promise<any> {
    // 简化实现
    return typeof condition === 'function' ? condition(data) : condition;
  }
  
  /**
   * 获取上下文
   */
  getContext(contextId: string): FlowContext | undefined {
    return this.contexts.get(contextId);
  }
  
  /**
   * 暂停工作流
   */
  pause(contextId: string): void {
    const context = this.contexts.get(contextId);
    if (context) {
      context.status = 'paused';
    }
  }
  
  /**
   * 恢复工作流
   */
  resume(contextId: string): void {
    const context = this.contexts.get(contextId);
    if (context && context.status === 'paused') {
      context.status = 'running';
      this.executeStep(contextId, context.currentStep);
    }
  }
}

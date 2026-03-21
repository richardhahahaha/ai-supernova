// 工作流模板管理器
// 从数据库加载和管理预定义工作流模板

import { getSupabaseServer } from '../supabase/client';
import { WorkflowTemplate, StepDefinition, RetryPolicy } from './types';
import { FlowBuilder } from './workflow-engine';

export class TemplateManager {
  private supabase: any;
  private cache: Map<string, WorkflowTemplate>;

  constructor() {
    this.supabase = getSupabaseServer();
    this.cache = new Map();
  }

  /**
   * 获取工作流模板
   */
  async getTemplate(workflowId: string): Promise<WorkflowTemplate | null> {
    // 检查缓存
    if (this.cache.has(workflowId)) {
      return this.cache.get(workflowId)!;
    }

    // 从数据库加载
    const { data, error } = await this.supabase
      .from('workflow_templates')
      .select('*')
      .eq('workflow_id', workflowId)
      .eq('is_active', true)
      .single();

    if (error || !data) {
      return null;
    }

    const template = this.mapToTemplate(data);
    this.cache.set(workflowId, template);
    
    return template;
  }

  /**
   * 获取所有模板
   */
  async listTemplates(category?: string): Promise<WorkflowTemplate[]> {
    let query = this.supabase
      .from('workflow_templates')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to list templates: ${error.message}`);
    }

    return data.map((d: any) => this.mapToTemplate(d));
  }

  /**
   * 创建工作流模板
   */
  async createTemplate(template: WorkflowTemplate): Promise<void> {
    const { error } = await this.supabase
      .from('workflow_templates')
      .insert({
        workflow_id: template.workflow_id,
        name: template.name,
        description: template.description,
        steps: template.steps,
        triggers: template.triggers || [],
        timeout: template.timeout || 10080,
        retry_policy: template.retry_policy || { maxRetries: 3, backoff: 'exponential' },
        category: template.category,
        tags: template.tags || [],
        is_active: template.is_active
      });

    if (error) {
      throw new Error(`Failed to create template: ${error.message}`);
    }

    // 更新缓存
    this.cache.set(template.workflow_id, template);
  }

  /**
   * 更新工作流模板
   */
  async updateTemplate(workflowId: string, updates: Partial<WorkflowTemplate>): Promise<void> {
    const { error } = await this.supabase
      .from('workflow_templates')
      .update({
        ...updates,
        updated_at: new Date()
      })
      .eq('workflow_id', workflowId);

    if (error) {
      throw new Error(`Failed to update template: ${error.message}`);
    }

    // 清除缓存
    this.cache.delete(workflowId);
  }

  /**
   * 删除工作流模板
   */
  async deleteTemplate(workflowId: string): Promise<void> {
    const { error } = await this.supabase
      .from('workflow_templates')
      .update({ is_active: false })
      .eq('workflow_id', workflowId);

    if (error) {
      throw new Error(`Failed to delete template: ${error.message}`);
    }

    this.cache.delete(workflowId);
  }

  /**
   * 从模板创建工作流构建器
   */
  async createFlowFromTemplate(workflowId: string): Promise<FlowBuilder | null> {
    const template = await this.getTemplate(workflowId);
    if (!template) {
      return null;
    }

    const builder = new FlowBuilder(template.workflow_id, template.name);
    
    // 设置超时
    if (template.timeout) {
      builder.timeout(template.timeout);
    }

    // 添加步骤（需要外部提供执行器）
    // 这里只创建骨架，执行器由调用者注入
    for (const step of template.steps) {
      builder.step(step.id, async () => ({ stepId: step.id }), {
        name: step.name,
        agent: step.agent,
        action: step.action,
        timeout: step.timeout,
        retryPolicy: step.retryPolicy
      });
    }

    return builder;
  }

  /**
   * 获取工作流步骤定义
   */
  async getSteps(workflowId: string): Promise<StepDefinition[]> {
    const template = await this.getTemplate(workflowId);
    return template?.steps || [];
  }

  /**
   * 获取工作流触发器
   */
  async getTriggers(workflowId: string): Promise<string[]> {
    const template = await this.getTemplate(workflowId);
    return template?.triggers || [];
  }

  /**
   * 数据库记录映射到模板对象
   */
  private mapToTemplate(data: any): WorkflowTemplate {
    return {
      workflow_id: data.workflow_id,
      name: data.name,
      description: data.description,
      steps: data.steps,
      triggers: data.triggers,
      timeout: data.timeout,
      retry_policy: data.retry_policy,
      category: data.category,
      tags: data.tags,
      is_active: data.is_active
    };
  }
}

// 单例
export const templateManager = new TemplateManager();

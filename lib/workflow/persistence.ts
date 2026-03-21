// 工作流持久化管理器
// 负责保存、恢复、查询工作流实例

import { getSupabaseServer } from '../supabase/client';
import { WorkflowInstance, FlowState } from './types';

export class WorkflowPersistence {
  private supabase: any;

  constructor() {
    this.supabase = getSupabaseServer();
  }

  /**
   * 保存工作流实例
   */
  async saveInstance(instance: WorkflowInstance): Promise<void> {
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
      end_time: instance.end_time,
      updated_at: new Date()
    };

    const { error } = await this.supabase
      .from('workflow_instances')
      .upsert(data, { onConflict: 'instance_id' });

    if (error) {
      throw new Error(`Failed to save workflow instance: ${error.message}`);
    }
  }

  /**
   * 加载工作流实例
   */
  async loadInstance(instanceId: string): Promise<WorkflowInstance | null> {
    const { data, error } = await this.supabase
      .from('workflow_instances')
      .select('*')
      .eq('instance_id', instanceId)
      .single();

    if (error || !data) {
      return null;
    }

    return this.mapToInstance(data);
  }

  /**
   * 查询工作流实例
   */
  async listInstances(filters?: {
    workflowId?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<WorkflowInstance[]> {
    let query = this.supabase
      .from('workflow_instances')
      .select('*')
      .order('created_at', { ascending: false });

    if (filters?.workflowId) {
      query = query.eq('workflow_id', filters.workflowId);
    }

    if (filters?.status) {
      query = query.eq('status', filters.status);
    }

    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    if (filters?.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
    }

    const { data, error } = await query;

    if (error) {
      throw new Error(`Failed to list workflow instances: ${error.message}`);
    }

    return data.map((d: any) => this.mapToInstance(d));
  }

  /**
   * 查询正在运行的工作流
   */
  async getRunningInstances(): Promise<WorkflowInstance[]> {
    return this.listInstances({ status: 'running' });
  }

  /**
   * 查询失败的工作流
   */
  async getFailedInstances(): Promise<WorkflowInstance[]> {
    return this.listInstances({ status: 'failed' });
  }

  /**
   * 恢复工作流（从失败状态）
   */
  async resumeInstance(instanceId: string, fromStep?: number): Promise<void> {
    const instance = await this.loadInstance(instanceId);
    if (!instance) {
      throw new Error(`Workflow instance not found: ${instanceId}`);
    }

    if (instance.status !== 'failed' && instance.status !== 'paused') {
      throw new Error(`Cannot resume workflow with status: ${instance.status}`);
    }

    // 更新状态为运行中
    const { error } = await this.supabase
      .from('workflow_instances')
      .update({
        status: 'running',
        current_step: fromStep ?? instance.current_step,
        updated_at: new Date()
      })
      .eq('instance_id', instanceId);

    if (error) {
      throw new Error(`Failed to resume workflow instance: ${error.message}`);
    }
  }

  /**
   * 取消工作流
   */
  async cancelInstance(instanceId: string): Promise<void> {
    const { error } = await this.supabase
      .from('workflow_instances')
      .update({
        status: 'failed',
        end_time: new Date(),
        updated_at: new Date()
      })
      .eq('instance_id', instanceId);

    if (error) {
      throw new Error(`Failed to cancel workflow instance: ${error.message}`);
    }
  }

  /**
   * 删除工作流实例
   */
  async deleteInstance(instanceId: string): Promise<void> {
    const { error } = await this.supabase
      .from('workflow_instances')
      .delete()
      .eq('instance_id', instanceId);

    if (error) {
      throw new Error(`Failed to delete workflow instance: ${error.message}`);
    }
  }

  /**
   * 保存步骤日志
   */
  async saveStepLog(log: {
    instance_id: string;
    step_id: string;
    step_name?: string;
    agent?: string;
    action?: string;
    status: string;
    result?: any;
    error?: string;
    start_time: Date;
    end_time?: Date;
    duration?: number;
    retry_count?: number;
  }): Promise<void> {
    const { error } = await this.supabase
      .from('workflow_step_logs')
      .insert(log);

    if (error) {
      console.error('Failed to save step log:', error);
    }
  }

  /**
   * 查询步骤日志
   */
  async getStepLogs(instanceId: string): Promise<any[]> {
    const { data, error } = await this.supabase
      .from('workflow_step_logs')
      .select('*')
      .eq('instance_id', instanceId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new Error(`Failed to get step logs: ${error.message}`);
    }

    return data || [];
  }

  /**
   * 数据库记录映射到实例对象
   */
  private mapToInstance(data: any): WorkflowInstance {
    return {
      id: data.id,
      instance_id: data.instance_id,
      workflow_id: data.workflow_id,
      workflow_name: data.workflow_name,
      status: data.status,
      current_step: data.current_step,
      total_steps: data.total_steps,
      progress: data.progress,
      steps: data.steps || [],
      state: data.metadata?.state || {},
      metadata: data.metadata || {},
      errors: data.errors || [],
      start_time: new Date(data.start_time),
      end_time: data.end_time ? new Date(data.end_time) : undefined,
      created_at: new Date(data.created_at),
      updated_at: new Date(data.updated_at)
    };
  }
}

// 单例
export const workflowPersistence = new WorkflowPersistence();

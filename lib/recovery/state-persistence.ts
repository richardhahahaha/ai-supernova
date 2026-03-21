/**
 * 状态持久化系统
 * 
 * 参考 CrewAI @persist 机制
 * 保存执行状态，支持崩溃后恢复
 */

import type { SupabaseClient } from '@supabase/supabase-js';

// 系统状态快照
export interface SystemSnapshot {
  id: string;
  snapshot_type: 'heartbeat' | 'checkpoint' | 'shutdown' | 'crash';
  timestamp: string;
  
  // 业务状态
  metrics: {
    total_missions: number;
    pending_missions: number;
    running_missions: number;
    completed_missions_today: number;
    failed_missions_today: number;
    active_agents: number;
    pending_proposals: number;
    pending_reactions: number;
  };
  
  // 执行上下文
  context: {
    last_heartbeat_at: string | null;
    last_successful_task_at: string | null;
    consecutive_failures: number;
    zombie_detected: boolean;
  };
  
  // 恢复信息
  recovery?: {
    interrupted_mission_ids: string[];
    interrupted_step_ids: string[];
    pending_actions: PendingAction[];
  };
  
  metadata: Record<string, any>;
}

// 待执行操作
export interface PendingAction {
  id: string;
  action_type: string;
  action_name: string;
  payload: Record<string, any>;
  created_at: string;
  retry_count: number;
  max_retries: number;
}

// 持久化配置
export interface PersistenceConfig {
  snapshot_interval_ms: number;        // 快照间隔（默认 5 分钟）
  max_snapshots: number;                // 保留快照数（默认 20）
  checkpoint_on_heartbeat: boolean;     // 心跳时创建检查点
  checkpoint_on_task_complete: boolean; // 任务完成时创建检查点
}

const DEFAULT_CONFIG: PersistenceConfig = {
  snapshot_interval_ms: 5 * 60 * 1000,  // 5 分钟
  max_snapshots: 20,
  checkpoint_on_heartbeat: true,
  checkpoint_on_task_complete: true,
};

/**
 * 状态持久化管理器
 */
export class StatePersistence {
  private sb: SupabaseClient;
  private config: PersistenceConfig;
  private lastSnapshotAt: Date | null = null;

  constructor(sb: SupabaseClient, config: Partial<PersistenceConfig> = {}) {
    this.sb = sb;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * 创建系统快照
   */
  async createSnapshot(type: SystemSnapshot['snapshot_type']): Promise<SystemSnapshot> {
    const startTime = Date.now();
    
    try {
      // 收集系统指标
      const metrics = await this.collectMetrics();
      
      // 收集执行上下文
      const context = await this.collectContext();
      
      // 收集恢复信息
      const recovery = type === 'shutdown' || type === 'crash' 
        ? await this.collectRecoveryInfo()
        : undefined;
      
      const snapshot: SystemSnapshot = {
        id: crypto.randomUUID(),
        snapshot_type: type,
        timestamp: new Date().toISOString(),
        metrics,
        context,
        recovery,
        metadata: {
          duration_ms: Date.now() - startTime,
          version: '1.0',
        },
      };
      
      // 保存快照到数据库
      await this.saveSnapshot(snapshot);
      
      // 清理旧快照
      await this.cleanupOldSnapshots();
      
      this.lastSnapshotAt = new Date();
      
      console.log(`[StatePersistence] Snapshot created: ${type} (${snapshot.metrics.total_missions} missions, ${snapshot.context.zombie_detected ? 'ZOMBIE' : 'HEALTHY'})`);
      
      return snapshot;
    } catch (error) {
      console.error('[StatePersistence] Failed to create snapshot:', error);
      throw error;
    }
  }

  /**
   * 收集系统指标
   */
  private async collectMetrics(): Promise<SystemSnapshot['metrics']> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // 并行查询所有指标
    const [
      missionsCount,
      pendingMissions,
      runningMissions,
      completedToday,
      failedToday,
      activeAgents,
      pendingProposals,
      pendingReactions,
    ] = await Promise.all([
      // 总任务数
      this.sb.from('ops_missions').select('id', { count: 'exact', head: true }),
      
      // 待执行任务
      this.sb.from('ops_missions').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
      
      // 运行中任务
      this.sb.from('ops_missions').select('id', { count: 'exact', head: true }).eq('status', 'running'),
      
      // 今日完成任务
      this.sb.from('ops_missions').select('id', { count: 'exact', head: true }).eq('status', 'succeeded').gte('completed_at', today.toISOString()),
      
      // 今日失败任务
      this.sb.from('ops_missions').select('id', { count: 'exact', head: true }).eq('status', 'failed').gte('completed_at', today.toISOString()),
      
      // 活跃智能体
      this.sb.from('ops_agents').select('id', { count: 'exact', head: true }).eq('status', 'online'),
      
      // 待审查提案
      this.sb.from('ops_mission_proposals').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      
      // 待处理反应
      this.sb.from('ops_agent_reactions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    ]);
    
    return {
      total_missions: missionsCount.count || 0,
      pending_missions: pendingMissions.count || 0,
      running_missions: runningMissions.count || 0,
      completed_missions_today: completedToday.count || 0,
      failed_missions_today: failedToday.count || 0,
      active_agents: activeAgents.count || 0,
      pending_proposals: pendingProposals.count || 0,
      pending_reactions: pendingReactions.count || 0,
    };
  }

  /**
   * 收集执行上下文
   */
  private async collectContext(): Promise<SystemSnapshot['context']> {
    // 查询最近的心跳
    const { data: lastHeartbeat } = await this.sb
      .from('ops_action_runs')
      .select('started_at')
      .eq('action_type', 'heartbeat')
      .eq('status', 'succeeded')
      .order('started_at', { ascending: false })
      .limit(1)
      .single();
    
    // 查询最近成功的任务
    const { data: lastTask } = await this.sb
      .from('ops_missions')
      .select('completed_at')
      .eq('status', 'succeeded')
      .order('completed_at', { ascending: false })
      .limit(1)
      .single();
    
    // 查询连续失败次数（过去 24 小时）
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const { data: recentFailures } = await this.sb
      .from('ops_missions')
      .select('id')
      .eq('status', 'failed')
      .gte('completed_at', yesterday.toISOString());
    
    const consecutiveFailures = recentFailures?.length || 0;
    
    // 检测僵尸状态（心跳超过 30 分钟未执行）
    const zombieDetected = lastHeartbeat 
      ? (Date.now() - new Date(lastHeartbeat.started_at).getTime()) > 30 * 60 * 1000
      : true;
    
    return {
      last_heartbeat_at: lastHeartbeat?.started_at || null,
      last_successful_task_at: lastTask?.completed_at || null,
      consecutive_failures: consecutiveFailures,
      zombie_detected: zombieDetected,
    };
  }

  /**
   * 收集恢复信息
   */
  private async collectRecoveryInfo(): Promise<SystemSnapshot['recovery']> {
    // 查找被中断的任务
    const { data: interruptedMissions } = await this.sb
      .from('ops_missions')
      .select('id')
      .eq('status', 'running');
    
    // 查找被中断的步骤
    const { data: interruptedSteps } = await this.sb
      .from('ops_mission_steps')
      .select('id')
      .eq('status', 'running');
    
    // 查找待重试的操作
    const { data: pendingActions } = await this.sb
      .from('ops_action_runs')
      .select('id, action_type, action_name, metadata, created_at')
      .eq('status', 'failed')
      .lt('metadata->retry_count', 3)  // 重试次数 < 3
      .order('created_at', { ascending: true })
      .limit(10);
    
    return {
      interrupted_mission_ids: interruptedMissions?.map(m => m.id) || [],
      interrupted_step_ids: interruptedSteps?.map(s => s.id) || [],
      pending_actions: (pendingActions || []).map(action => ({
        id: action.id,
        action_type: action.action_type,
        action_name: action.action_name,
        payload: action.metadata || {},
        created_at: action.created_at,
        retry_count: (action.metadata as any)?.retry_count || 0,
        max_retries: 3,
      })),
    };
  }

  /**
   * 保存快照到数据库
   */
  private async saveSnapshot(snapshot: SystemSnapshot): Promise<void> {
    const { error } = await this.sb
      .from('ops_action_runs')
      .insert({
        action_type: 'snapshot',
        action_name: `snapshot_${snapshot.snapshot_type}`,
        status: 'succeeded',
        duration_ms: snapshot.metadata.duration_ms,
        result: snapshot as any,
        metadata: {
          snapshot_id: snapshot.id,
          snapshot_type: snapshot.snapshot_type,
          zombie_detected: snapshot.context.zombie_detected,
        },
      });
    
    if (error) {
      throw new Error(`Failed to save snapshot: ${error.message}`);
    }
  }

  /**
   * 清理旧快照
   */
  private async cleanupOldSnapshots(): Promise<void> {
    // 获取快照总数
    const { count } = await this.sb
      .from('ops_action_runs')
      .select('id', { count: 'exact', head: true })
      .eq('action_type', 'snapshot');
    
    if (!count || count <= this.config.max_snapshots) {
      return;
    }
    
    // 删除最旧的快照
    const { data: oldSnapshots } = await this.sb
      .from('ops_action_runs')
      .select('id')
      .eq('action_type', 'snapshot')
      .order('started_at', { ascending: true })
      .limit(count - this.config.max_snapshots);
    
    if (oldSnapshots && oldSnapshots.length > 0) {
      const ids = oldSnapshots.map(s => s.id);
      await this.sb
        .from('ops_action_runs')
        .delete()
        .in('id', ids);
      
      console.log(`[StatePersistence] Cleaned up ${ids.length} old snapshots`);
    }
  }

  /**
   * 获取最新快照
   */
  async getLatestSnapshot(): Promise<SystemSnapshot | null> {
    const { data } = await this.sb
      .from('ops_action_runs')
      .select('result')
      .eq('action_type', 'snapshot')
      .order('started_at', { ascending: false })
      .limit(1)
      .single();
    
    return data?.result as SystemSnapshot || null;
  }

  /**
   * 从快照恢复
   */
  async restoreFromSnapshot(snapshotId?: string): Promise<SystemSnapshot | null> {
    let snapshot: SystemSnapshot | null = null;
    
    if (snapshotId) {
      const { data } = await this.sb
        .from('ops_action_runs')
        .select('result')
        .eq('id', snapshotId)
        .eq('action_type', 'snapshot')
        .single();
      
      snapshot = data?.result as SystemSnapshot || null;
    } else {
      snapshot = await this.getLatestSnapshot();
    }
    
    if (!snapshot) {
      console.log('[StatePersistence] No snapshot found for recovery');
      return null;
    }
    
    console.log(`[StatePersistence] Restoring from snapshot: ${snapshot.snapshot_type} at ${snapshot.timestamp}`);
    console.log(`[StatePersistence] Metrics: ${snapshot.metrics.total_missions} missions, ${snapshot.metrics.pending_missions} pending`);
    
    return snapshot;
  }

  /**
   * 检查是否需要创建快照
   */
  shouldCreateSnapshot(): boolean {
    if (!this.lastSnapshotAt) {
      return true;
    }
    
    const elapsed = Date.now() - this.lastSnapshotAt.getTime();
    return elapsed >= this.config.snapshot_interval_ms;
  }
}

// 导出单例工厂
export function createStatePersistence(sb: SupabaseClient, config?: Partial<PersistenceConfig>): StatePersistence {
  return new StatePersistence(sb, config);
}

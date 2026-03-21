/**
 * 崩溃恢复系统
 * 
 * 参考 CrewAI replay 机制
 * 从崩溃或中断中恢复执行
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { SystemSnapshot } from './state-persistence';

// 恢复策略
export type RecoveryStrategy = 
  | 'resume'           // 恢复中断的任务
  | 'retry'            // 重试失败的操作
  | 'rollback'         // 回滚到上一个检查点
  | 'restart'          // 完全重启
  | 'manual_intervention';  // 需要人工干预

// 恢复结果
export interface RecoveryResult {
  success: boolean;
  strategy: RecoveryStrategy;
  recovered_missions: number;
  recovered_steps: number;
  retried_actions: number;
  errors: string[];
  duration_ms: number;
  snapshot_used: string | null;
}

// 恢复配置
export interface RecoveryConfig {
  auto_recover: boolean;              // 自动恢复
  max_retry_attempts: number;         // 最大重试次数
  mission_timeout_minutes: number;    // 任务超时时间（分钟）
  step_timeout_minutes: number;       // 步骤超时时间（分钟）
  zombie_threshold_minutes: number;   // 僵尸检测阈值（分钟）
}

const DEFAULT_CONFIG: RecoveryConfig = {
  auto_recover: true,
  max_retry_attempts: 3,
  mission_timeout_minutes: 60,
  step_timeout_minutes: 30,
  zombie_threshold_minutes: 30,
};

/**
 * 崩溃恢复管理器
 */
export class CrashRecovery {
  private sb: SupabaseClient;
  private config: RecoveryConfig;

  constructor(sb: SupabaseClient, config: Partial<RecoveryConfig> = {}) {
    this.sb = sb;
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * 执行恢复
   */
  async recover(snapshot?: SystemSnapshot): Promise<RecoveryResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    let recoveredMissions = 0;
    let recoveredSteps = 0;
    let retriedActions = 0;
    
    try {
      // 1. 确定恢复策略
      const strategy = await this.determineStrategy(snapshot);
      console.log(`[CrashRecovery] Recovery strategy: ${strategy}`);
      
      // 2. 根据策略执行恢复
      switch (strategy) {
        case 'resume':
          // 恢复中断的任务
          const resumeResult = await this.resumeInterruptedTasks();
          recoveredMissions = resumeResult.missions;
          recoveredSteps = resumeResult.steps;
          errors.push(...resumeResult.errors);
          break;
          
        case 'retry':
          // 重试失败的操作
          const retryResult = await this.retryFailedActions();
          retriedActions = retryResult.retried;
          errors.push(...retryResult.errors);
          break;
          
        case 'rollback':
          // 回滚到上一个检查点
          // TODO: 实现回滚逻辑
          errors.push('Rollback strategy not implemented yet');
          break;
          
        case 'restart':
          // 完全重启
          const restartResult = await this.restartSystem();
          recoveredMissions = restartResult.recovered_missions;
          errors.push(...restartResult.errors);
          break;
          
        case 'manual_intervention':
          // 需要人工干预
          errors.push('Manual intervention required');
          await this.alertHumanIntervention(snapshot);
          break;
      }
      
      const duration_ms = Date.now() - startTime;
      
      const result: RecoveryResult = {
        success: errors.length === 0,
        strategy,
        recovered_missions: recoveredMissions,
        recovered_steps: recoveredSteps,
        retried_actions: retriedActions,
        errors,
        duration_ms,
        snapshot_used: snapshot?.id || null,
      };
      
      // 记录恢复操作
      await this.logRecovery(result);
      
      console.log(`[CrashRecovery] Recovery completed in ${duration_ms}ms: ${recoveredMissions} missions, ${recoveredSteps} steps, ${retriedActions} actions`);
      
      return result;
    } catch (error) {
      errors.push(`Recovery failed: ${error instanceof Error ? error.message : String(error)}`);
      
      const result: RecoveryResult = {
        success: false,
        strategy: 'manual_intervention',
        recovered_missions: 0,
        recovered_steps: 0,
        retried_actions: 0,
        errors,
        duration_ms: Date.now() - startTime,
        snapshot_used: snapshot?.id || null,
      };
      
      await this.logRecovery(result);
      
      return result;
    }
  }

  /**
   * 确定恢复策略
   */
  private async determineStrategy(snapshot?: SystemSnapshot): Promise<RecoveryStrategy> {
    if (!snapshot) {
      // 没有快照，检查当前状态
      const { count: runningMissions } = await this.sb
        .from('ops_missions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'running');
      
      if (runningMissions && runningMissions > 0) {
        return 'resume';
      }
      
      return 'restart';
    }
    
    // 根据快照状态决定策略
    if (snapshot.context.zombie_detected) {
      // 僵尸状态 - 检查是否可以恢复
      if (snapshot.recovery?.interrupted_mission_ids.length && 
          snapshot.recovery.interrupted_mission_ids.length > 0) {
        return 'resume';
      }
      
      // 无法自动恢复
      return 'manual_intervention';
    }
    
    // 检查是否有中断的任务
    if (snapshot.recovery?.interrupted_mission_ids.length && 
        snapshot.recovery.interrupted_mission_ids.length > 0) {
      return 'resume';
    }
    
    // 检查是否有待重试的操作
    if (snapshot.recovery?.pending_actions.length && 
        snapshot.recovery.pending_actions.length > 0) {
      return 'retry';
    }
    
    // 默认：重启
    return 'restart';
  }

  /**
   * 恢复中断的任务
   */
  private async resumeInterruptedTasks(): Promise<{
    missions: number;
    steps: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let recoveredMissions = 0;
    let recoveredSteps = 0;
    
    try {
      // 1. 查找超时的任务（运行超过 60 分钟）
      const missionTimeout = new Date(Date.now() - this.config.mission_timeout_minutes * 60 * 1000);
      
      const { data: timeoutMissions, error: findError } = await this.sb
        .from('ops_missions')
        .select('id, title')
        .eq('status', 'running')
        .lt('started_at', missionTimeout.toISOString());
      
      if (findError) {
        errors.push(`Failed to find timeout missions: ${findError.message}`);
      } else if (timeoutMissions && timeoutMissions.length > 0) {
        // 标记为失败
        for (const mission of timeoutMissions) {
          const { error: updateError } = await this.sb
            .from('ops_missions')
            .update({
              status: 'failed',
              error_message: 'Mission timeout (crash recovery)',
              completed_at: new Date().toISOString(),
            })
            .eq('id', mission.id);
          
          if (updateError) {
            errors.push(`Failed to update mission ${mission.id}: ${updateError.message}`);
          } else {
            recoveredMissions++;
            console.log(`[CrashRecovery] Recovered timeout mission: ${mission.title}`);
          }
        }
      }
      
      // 2. 恢复中断的步骤（运行超过 30 分钟）
      const stepTimeout = new Date(Date.now() - this.config.step_timeout_minutes * 60 * 1000);
      
      const { data: timeoutSteps, error: stepError } = await this.sb
        .from('ops_mission_steps')
        .select('id, mission_id, kind')
        .eq('status', 'running')
        .lt('started_at', stepTimeout.toISOString());
      
      if (stepError) {
        errors.push(`Failed to find timeout steps: ${stepError.message}`);
      } else if (timeoutSteps && timeoutSteps.length > 0) {
        // 标记为待重试
        for (const step of timeoutSteps) {
          const { error: updateError } = await this.sb
            .from('ops_mission_steps')
            .update({
              status: 'queued',
              last_error: 'Step timeout (crash recovery)',
              retry_count: 0,  // 重置重试次数
            })
            .eq('id', step.id);
          
          if (updateError) {
            errors.push(`Failed to recover step ${step.id}: ${updateError.message}`);
          } else {
            recoveredSteps++;
            console.log(`[CrashRecovery] Recovered timeout step: ${step.kind}`);
          }
        }
      }
      
      // 3. 恢复 reserved_at 超过 10 分钟的步骤
      const reservedTimeout = new Date(Date.now() - 10 * 60 * 1000);
      
      const { data: reservedSteps, error: reservedError } = await this.sb
        .from('ops_mission_steps')
        .select('id')
        .eq('status', 'running')
        .lt('reserved_at', reservedTimeout.toISOString())
        .is('started_at', null);
      
      if (reservedError) {
        errors.push(`Failed to find reserved steps: ${reservedError.message}`);
      } else if (reservedSteps && reservedSteps.length > 0) {
        // 清除保留状态
        const stepIds = reservedSteps.map(s => s.id);
        const { error: clearError } = await this.sb
          .from('ops_mission_steps')
          .update({
            status: 'queued',
            reserved_at: null,
          })
          .in('id', stepIds);
        
        if (clearError) {
          errors.push(`Failed to clear reserved steps: ${clearError.message}`);
        } else {
          recoveredSteps += stepIds.length;
          console.log(`[CrashRecovery] Cleared ${stepIds.length} reserved steps`);
        }
      }
      
      return { missions: recoveredMissions, steps: recoveredSteps, errors };
    } catch (error) {
      errors.push(`Resume failed: ${error instanceof Error ? error.message : String(error)}`);
      return { missions: 0, steps: 0, errors };
    }
  }

  /**
   * 重试失败的操作
   */
  private async retryFailedActions(): Promise<{
    retried: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let retried = 0;
    
    try {
      // 查找失败但未超过最大重试次数的操作
      const { data: failedActions, error: findError } = await this.sb
        .from('ops_action_runs')
        .select('id, action_type, action_name, metadata')
        .eq('status', 'failed')
        .order('created_at', { ascending: true })
        .limit(10);
      
      if (findError) {
        errors.push(`Failed to find failed actions: ${findError.message}`);
        return { retried: 0, errors };
      }
      
      if (!failedActions || failedActions.length === 0) {
        return { retried: 0, errors };
      }
      
      // 重试操作
      for (const action of failedActions) {
        const retryCount = (action.metadata as any)?.retry_count || 0;
        
        if (retryCount >= this.config.max_retry_attempts) {
          console.log(`[CrashRecovery] Skipping action ${action.id}: max retries reached`);
          continue;
        }
        
        // 更新重试次数
        const { error: updateError } = await this.sb
          .from('ops_action_runs')
          .update({
            status: 'running',
            metadata: {
              ...action.metadata,
              retry_count: retryCount + 1,
              last_retry_at: new Date().toISOString(),
            },
          })
          .eq('id', action.id);
        
        if (updateError) {
          errors.push(`Failed to retry action ${action.id}: ${updateError.message}`);
        } else {
          retried++;
          console.log(`[CrashRecovery] Retried action: ${action.action_name} (attempt ${retryCount + 1})`);
          
          // TODO: 实际执行操作
          // 这里需要根据 action_type 调用对应的执行器
        }
      }
      
      return { retried, errors };
    } catch (error) {
      errors.push(`Retry failed: ${error instanceof Error ? error.message : String(error)}`);
      return { retried: 0, errors };
    }
  }

  /**
   * 重启系统
   */
  private async restartSystem(): Promise<{
    recovered_missions: number;
    errors: string[];
  }> {
    const errors: string[] = [];
    let recoveredMissions = 0;
    
    try {
      // 1. 清理所有运行中的任务
      const { data: runningMissions, error: findError } = await this.sb
        .from('ops_missions')
        .select('id')
        .eq('status', 'running');
      
      if (findError) {
        errors.push(`Failed to find running missions: ${findError.message}`);
      } else if (runningMissions && runningMissions.length > 0) {
        // 标记为需要重启
        for (const mission of runningMissions) {
          const { error: updateError } = await this.sb
            .from('ops_missions')
            .update({
              status: 'approved',  // 回到待执行状态
              error_message: 'System restart',
              started_at: null,
            })
            .eq('id', mission.id);
          
          if (updateError) {
            errors.push(`Failed to restart mission ${mission.id}: ${updateError.message}`);
          } else {
            recoveredMissions++;
          }
        }
      }
      
      // 2. 清理所有运行中的步骤
      const { error: stepsError } = await this.sb
        .from('ops_mission_steps')
        .update({
          status: 'queued',
          started_at: null,
          reserved_at: null,
          last_error: 'System restart',
        })
        .eq('status', 'running');
      
      if (stepsError) {
        errors.push(`Failed to clear running steps: ${stepsError.message}`);
      }
      
      console.log(`[CrashRecovery] System restarted: ${recoveredMissions} missions reset`);
      
      return { recovered_missions: recoveredMissions, errors };
    } catch (error) {
      errors.push(`Restart failed: ${error instanceof Error ? error.message : String(error)}`);
      return { recovered_missions: 0, errors };
    }
  }

  /**
   * 警告需要人工干预
   */
  private async alertHumanIntervention(snapshot?: SystemSnapshot): Promise<void> {
    console.error('[CrashRecovery] ❌ Manual intervention required!');
    console.error('[CrashRecovery] System is in a state that cannot be automatically recovered.');
    
    if (snapshot) {
      console.error(`[CrashRecovery] Snapshot: ${snapshot.snapshot_type} at ${snapshot.timestamp}`);
      console.error(`[CrashRecovery] Zombie detected: ${snapshot.context.zombie_detected}`);
      console.error(`[CrashRecovery] Consecutive failures: ${snapshot.context.consecutive_failures}`);
    }
    
    // TODO: 发送通知（邮件/Slack/Discord）
  }

  /**
   * 记录恢复操作
   */
  private async logRecovery(result: RecoveryResult): Promise<void> {
    try {
      await this.sb.from('ops_action_runs').insert({
        action_type: 'recovery',
        action_name: `recovery_${result.strategy}`,
        status: result.success ? 'succeeded' : 'failed',
        duration_ms: result.duration_ms,
        result: result as any,
        error: result.errors.join('\n') || null,
        metadata: {
          snapshot_used: result.snapshot_used,
          recovered_missions: result.recovered_missions,
          recovered_steps: result.recovered_steps,
          retried_actions: result.retried_actions,
        },
      });
    } catch (error) {
      console.error('[CrashRecovery] Failed to log recovery:', error);
    }
  }
}

// 导出单例工厂
export function createCrashRecovery(sb: SupabaseClient, config?: Partial<RecoveryConfig>): CrashRecovery {
  return new CrashRecovery(sb, config);
}

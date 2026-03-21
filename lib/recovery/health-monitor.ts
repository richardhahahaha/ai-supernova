/**
 * 健康监控系统
 * 
 * 检测僵尸状态，触发自动恢复
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import { StatePersistence, type SystemSnapshot } from './state-persistence';
import { CrashRecovery, type RecoveryResult } from './crash-recovery';

// 健康状态
export type HealthStatus = 
  | 'healthy'         // 正常运行
  | 'degraded'        // 降级运行（部分功能受限）
  | 'zombie'          // 僵尸状态（心跳正常，业务停滞）
  | 'critical'        // 严重故障
  | 'unknown';        // 未知状态

// 健康检查结果
export interface HealthCheckResult {
  status: HealthStatus;
  timestamp: string;
  
  // 系统指标
  metrics: {
    uptime_seconds: number;
    last_heartbeat_age_seconds: number;
    last_task_age_seconds: number;
    pending_tasks: number;
    running_tasks: number;
    failed_tasks_24h: number;
    active_agents: number;
  };
  
  // 僵尸检测
  zombie_analysis?: {
    is_zombie: boolean;
    zombie_duration_hours: number;
    zombie_score: number;  // 0-100，越高越像僵尸
    indicators: string[];
  };
  
  // 恢复建议
  recovery_recommendation?: {
    action: 'auto_recover' | 'manual_intervention' | 'none';
    reason: string;
    estimated_recovery_time_minutes: number;
  };
  
  // 执行的恢复（如果有）
  recovery_executed?: RecoveryResult;
  
  metadata: Record<string, any>;
}

// 监控配置
export interface HealthMonitorConfig {
  check_interval_ms: number;            // 检查间隔（毫秒）
  zombie_threshold_hours: number;       // 僵尸检测阈值（小时）
  heartbeat_timeout_minutes: number;    // 心跳超时（分钟）
  task_stagnation_hours: number;        // 任务停滞阈值（小时）
  auto_recovery_enabled: boolean;       // 自动恢复
  alert_on_zombie: boolean;             // 僵尸告警
  max_zombie_duration_hours: number;    // 最大僵尸持续时间（超过则强制告警）
}

const DEFAULT_CONFIG: HealthMonitorConfig = {
  check_interval_ms: 5 * 60 * 1000,     // 5 分钟
  zombie_threshold_hours: 1,            // 1 小时无进展视为僵尸
  heartbeat_timeout_minutes: 30,        // 30 分钟无心跳
  task_stagnation_hours: 2,             // 2 小时无任务完成
  auto_recovery_enabled: true,          // 默认启用自动恢复
  alert_on_zombie: true,                // 默认告警
  max_zombie_duration_hours: 6,         // 6 小时后强制告警
};

/**
 * 健康监控器
 */
export class HealthMonitor {
  private sb: SupabaseClient;
  private config: HealthMonitorConfig;
  private persistence: StatePersistence;
  private recovery: CrashRecovery;
  private startTime: Date;
  private lastCheckAt: Date | null = null;
  private consecutiveZombieChecks: number = 0;

  constructor(
    sb: SupabaseClient,
    config: Partial<HealthMonitorConfig> = {}
  ) {
    this.sb = sb;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.persistence = new StatePersistence(sb);
    this.recovery = new CrashRecovery(sb);
    this.startTime = new Date();
  }

  /**
   * 执行健康检查
   */
  async checkHealth(): Promise<HealthCheckResult> {
    const startTime = Date.now();
    const timestamp = new Date().toISOString();
    
    try {
      // 1. 收集系统指标
      const metrics = await this.collectMetrics();
      
      // 2. 分析僵尸状态
      const zombieAnalysis = await this.analyzeZombieState(metrics);
      
      // 3. 确定健康状态
      const status = this.determineHealthStatus(metrics, zombieAnalysis);
      
      // 4. 生成恢复建议
      const recoveryRecommendation = this.generateRecoveryRecommendation(status, zombieAnalysis);
      
      // 5. 执行恢复（如果需要）
      let recoveryExecuted: RecoveryResult | undefined;
      if (
        this.config.auto_recovery_enabled && 
        recoveryRecommendation?.action === 'auto_recover' &&
        (status === 'zombie' || status === 'critical')
      ) {
        console.log(`[HealthMonitor] 🔄 Triggering auto recovery (status: ${status})`);
        
        // 获取最新快照
        const snapshot = await this.persistence.getLatestSnapshot();
        
        // 执行恢复
        recoveryExecuted = await this.recovery.recover(snapshot || undefined);
        
        // 更新僵尸检测计数
        if (recoveryExecuted.success) {
          this.consecutiveZombieChecks = 0;
        }
      }
      
      // 6. 更新检查时间
      this.lastCheckAt = new Date();
      
      const result: HealthCheckResult = {
        status,
        timestamp,
        metrics,
        zombie_analysis: zombieAnalysis,
        recovery_recommendation: recoveryRecommendation,
        recovery_executed: recoveryExecuted,
        metadata: {
          check_duration_ms: Date.now() - startTime,
          consecutive_zombie_checks: this.consecutiveZombieChecks,
          config: this.config,
        },
      };
      
      // 7. 记录健康检查
      await this.logHealthCheck(result);
      
      // 8. 僵尸告警
      if (zombieAnalysis?.is_zombie && this.config.alert_on_zombie) {
        await this.alertZombieState(result);
      }
      
      console.log(`[HealthMonitor] Health check: ${status} (zombie: ${zombieAnalysis?.is_zombie || false}, tasks: ${metrics.pending_tasks + metrics.running_tasks})`);
      
      return result;
    } catch (error) {
      console.error('[HealthMonitor] Health check failed:', error);
      
      return {
        status: 'unknown',
        timestamp,
        metrics: {
          uptime_seconds: 0,
          last_heartbeat_age_seconds: 0,
          last_task_age_seconds: 0,
          pending_tasks: 0,
          running_tasks: 0,
          failed_tasks_24h: 0,
          active_agents: 0,
        },
        metadata: {
          check_duration_ms: Date.now() - startTime,
          error: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  /**
   * 收集系统指标
   */
  private async collectMetrics(): Promise<HealthCheckResult['metrics']> {
    const now = Date.now();
    const yesterday = new Date(now - 24 * 60 * 60 * 1000);
    
    // 并行查询所有指标
    const [
      lastHeartbeat,
      lastTask,
      pendingTasks,
      runningTasks,
      failedTasks24h,
      activeAgents,
    ] = await Promise.all([
      // 最后心跳时间
      this.sb
        .from('ops_action_runs')
        .select('started_at')
        .eq('action_type', 'heartbeat')
        .eq('status', 'succeeded')
        .order('started_at', { ascending: false })
        .limit(1)
        .single(),
      
      // 最后完成任务时间
      this.sb
        .from('ops_missions')
        .select('completed_at')
        .eq('status', 'succeeded')
        .order('completed_at', { ascending: false })
        .limit(1)
        .single(),
      
      // 待执行任务
      this.sb
        .from('ops_missions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'approved'),
      
      // 运行中任务
      this.sb
        .from('ops_missions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'running'),
      
      // 24小时内失败任务
      this.sb
        .from('ops_missions')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'failed')
        .gte('completed_at', yesterday.toISOString()),
      
      // 活跃智能体
      this.sb
        .from('ops_agents')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'online'),
    ]);
    
    const uptime_seconds = Math.floor((now - this.startTime.getTime()) / 1000);
    const last_heartbeat_age_seconds = lastHeartbeat.data
      ? Math.floor((now - new Date(lastHeartbeat.data.started_at).getTime()) / 1000)
      : 999999;
    const last_task_age_seconds = lastTask.data
      ? Math.floor((now - new Date(lastTask.data.completed_at).getTime()) / 1000)
      : 999999;
    
    return {
      uptime_seconds,
      last_heartbeat_age_seconds,
      last_task_age_seconds,
      pending_tasks: pendingTasks.count || 0,
      running_tasks: runningTasks.count || 0,
      failed_tasks_24h: failedTasks24h.count || 0,
      active_agents: activeAgents.count || 0,
    };
  }

  /**
   * 分析僵尸状态
   */
  private async analyzeZombieState(
    metrics: HealthCheckResult['metrics']
  ): Promise<HealthCheckResult['zombie_analysis']> {
    const indicators: string[] = [];
    let zombieScore = 0;
    const now = Date.now();
    
    // 指标 1: 心跳年龄（0-30 分）
    const heartbeatAgeMinutes = metrics.last_heartbeat_age_seconds / 60;
    if (heartbeatAgeMinutes > this.config.heartbeat_timeout_minutes) {
      indicators.push(`心跳超时: ${Math.floor(heartbeatAgeMinutes)} 分钟未响应`);
      zombieScore += 30;
    } else if (heartbeatAgeMinutes > 15) {
      indicators.push(`心跳延迟: ${Math.floor(heartbeatAgeMinutes)} 分钟`);
      zombieScore += 15;
    }
    
    // 指标 2: 任务停滞（0-40 分）
    const taskAgeHours = metrics.last_task_age_seconds / 3600;
    if (taskAgeHours > this.config.task_stagnation_hours) {
      indicators.push(`任务停滞: ${Math.floor(taskAgeHours)} 小时无完成任务`);
      zombieScore += 40;
    } else if (taskAgeHours > 1) {
      indicators.push(`任务缓慢: ${Math.floor(taskAgeHours)} 小时`);
      zombieScore += 20;
    }
    
    // 指标 3: 有任务但无进展（0-30 分）
    const totalTasks = metrics.pending_tasks + metrics.running_tasks;
    if (totalTasks > 0 && taskAgeHours > this.config.zombie_threshold_hours) {
      indicators.push(`僵尸特征: ${totalTasks} 个任务但 ${Math.floor(taskAgeHours)} 小时无进展`);
      zombieScore += 30;
    }
    
    // 计算僵尸持续时间
    const zombieDurationHours = taskAgeHours;
    
    // 判断是否为僵尸
    const isZombie = zombieScore >= 50 || zombieDurationHours >= this.config.zombie_threshold_hours;
    
    if (isZombie) {
      this.consecutiveZombieChecks++;
    } else {
      this.consecutiveZombieChecks = 0;
    }
    
    return {
      is_zombie: isZombie,
      zombie_duration_hours: zombieDurationHours,
      zombie_score: zombieScore,
      indicators,
    };
  }

  /**
   * 确定健康状态
   */
  private determineHealthStatus(
    metrics: HealthCheckResult['metrics'],
    zombieAnalysis?: HealthCheckResult['zombie_analysis']
  ): HealthStatus {
    // 如果心跳超时，严重故障
    if (metrics.last_heartbeat_age_seconds > this.config.heartbeat_timeout_minutes * 60) {
      return 'critical';
    }
    
    // 如果检测到僵尸
    if (zombieAnalysis?.is_zombie) {
      // 如果僵尸持续时间超过最大阈值，严重故障
      if (zombieAnalysis.zombie_duration_hours >= this.config.max_zombie_duration_hours) {
        return 'critical';
      }
      return 'zombie';
    }
    
    // 如果有失败任务，降级
    if (metrics.failed_tasks_24h > 5) {
      return 'degraded';
    }
    
    // 如果有待执行任务但无运行任务，可能需要关注
    if (metrics.pending_tasks > 0 && metrics.running_tasks === 0) {
      return 'degraded';
    }
    
    return 'healthy';
  }

  /**
   * 生成恢复建议
   */
  private generateRecoveryRecommendation(
    status: HealthStatus,
    zombieAnalysis?: HealthCheckResult['zombie_analysis']
  ): HealthCheckResult['recovery_recommendation'] | undefined {
    if (status === 'healthy') {
      return {
        action: 'none',
        reason: '系统运行正常',
        estimated_recovery_time_minutes: 0,
      };
    }
    
    if (status === 'critical') {
      return {
        action: this.config.auto_recovery_enabled ? 'auto_recover' : 'manual_intervention',
        reason: `严重故障: ${zombieAnalysis?.indicators.join(', ') || '心跳超时'}`,
        estimated_recovery_time_minutes: 5,
      };
    }
    
    if (status === 'zombie') {
      // 如果僵尸时间超过 6 小时，建议人工干预
      if (zombieAnalysis && zombieAnalysis.zombie_duration_hours >= 6) {
        return {
          action: 'manual_intervention',
          reason: `僵尸状态持续 ${Math.floor(zombieAnalysis.zombie_duration_hours)} 小时，需要人工检查`,
          estimated_recovery_time_minutes: 30,
        };
      }
      
      return {
        action: this.config.auto_recovery_enabled ? 'auto_recover' : 'manual_intervention',
        reason: `僵尸检测: ${zombieAnalysis?.indicators.join(', ')}`,
        estimated_recovery_time_minutes: 10,
      };
    }
    
    if (status === 'degraded') {
      return {
        action: 'none',
        reason: '系统降级运行，可继续观察',
        estimated_recovery_time_minutes: 0,
      };
    }
    
    return undefined;
  }

  /**
   * 僵尸告警
   */
  private async alertZombieState(result: HealthCheckResult): Promise<void> {
    const { zombie_analysis } = result;
    
    if (!zombie_analysis) return;
    
    console.error('\n');
    console.error('========================================');
    console.error('⚠️  僵尸状态告警 ⚠️');
    console.error('========================================');
    console.error(`状态: ${result.status}`);
    console.error(`僵尸评分: ${zombie_analysis.zombie_score}/100`);
    console.error(`持续时间: ${Math.floor(zombie_analysis.zombie_duration_hours)} 小时`);
    console.error(`连续检测次数: ${result.metadata.consecutive_zombie_checks}`);
    console.error('\n僵尸指标:');
    zombie_analysis.indicators.forEach(indicator => {
      console.error(`  - ${indicator}`);
    });
    console.error('\n系统指标:');
    console.error(`  - 待执行任务: ${result.metrics.pending_tasks}`);
    console.error(`  - 运行中任务: ${result.metrics.running_tasks}`);
    console.error(`  - 活跃智能体: ${result.metrics.active_agents}`);
    console.error(`  - 24h失败任务: ${result.metrics.failed_tasks_24h}`);
    
    if (result.recovery_recommendation) {
      console.error('\n恢复建议:');
      console.error(`  - 行动: ${result.recovery_recommendation.action}`);
      console.error(`  - 原因: ${result.recovery_recommendation.reason}`);
      console.error(`  - 预计时间: ${result.recovery_recommendation.estimated_recovery_time_minutes} 分钟`);
    }
    
    if (result.recovery_executed) {
      console.error('\n已执行恢复:');
      console.error(`  - 策略: ${result.recovery_executed.strategy}`);
      console.error(`  - 成功: ${result.recovery_executed.success}`);
      console.error(`  - 恢复任务: ${result.recovery_executed.recovered_missions}`);
      console.error(`  - 恢复步骤: ${result.recovery_executed.recovered_steps}`);
    }
    
    console.error('========================================\n');
    
    // TODO: 发送外部告警（邮件/Slack/Discord）
  }

  /**
   * 记录健康检查
   */
  private async logHealthCheck(result: HealthCheckResult): Promise<void> {
    try {
      await this.sb.from('ops_action_runs').insert({
        action_type: 'health_check',
        action_name: `health_check_${result.status}`,
        status: result.status === 'healthy' ? 'succeeded' : 'failed',
        duration_ms: result.metadata.check_duration_ms,
        result: result as any,
        error: result.zombie_analysis?.indicators.join('\n') || null,
        metadata: {
          status: result.status,
          zombie_score: result.zombie_analysis?.zombie_score || 0,
          recovery_action: result.recovery_recommendation?.action || 'none',
        },
      });
    } catch (error) {
      console.error('[HealthMonitor] Failed to log health check:', error);
    }
  }

  /**
   * 是否需要检查
   */
  shouldCheck(): boolean {
    if (!this.lastCheckAt) {
      return true;
    }
    
    const elapsed = Date.now() - this.lastCheckAt.getTime();
    return elapsed >= this.config.check_interval_ms;
  }
}

// 导出单例工厂
export function createHealthMonitor(
  sb: SupabaseClient,
  config?: Partial<HealthMonitorConfig>
): HealthMonitor {
  return new HealthMonitor(sb, config);
}

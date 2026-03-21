/**
 * 自愈系统 - 恢复模块
 * 
 * 参考 CrewAI 的 @persist 和 replay 机制
 * 提供状态持久化、崩溃恢复、健康监控功能
 */

export { 
  StatePersistence, 
  createStatePersistence,
  type SystemSnapshot,
  type PendingAction,
  type PersistenceConfig,
} from './state-persistence';

export { 
  CrashRecovery, 
  createCrashRecovery,
  type RecoveryStrategy,
  type RecoveryResult,
  type RecoveryConfig,
} from './crash-recovery';

export { 
  HealthMonitor, 
  createHealthMonitor,
  type HealthStatus,
  type HealthCheckResult,
  type HealthMonitorConfig,
} from './health-monitor';

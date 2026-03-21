// 心跳系统 - 系统的脉搏
// 每 5 分钟执行一次，保持系统运行

import type { SupabaseClient } from '@supabase/supabase-js';
import type { HeartbeatResult } from '@/types/ops';
import { evaluateTriggers } from './trigger-evaluator';
import { processReactionQueue } from './reaction-processor';
import { promoteInsights } from './insight-promoter';
import { learnFromOutcomes } from './outcome-learner';
import { recoverStaleSteps } from './step-recovery';
import { processAssignedTasks } from './task-executor';

/**
 * 执行心跳
 * 这是系统的核心循环，每 5 分钟执行一次
 */
export async function executeHeartbeat(sb: SupabaseClient): Promise<HeartbeatResult> {
  const startTime = Date.now();
  console.log('[Heartbeat] Starting heartbeat...');

  const result: HeartbeatResult = {
    triggers: {
      evaluated: 0,
      fired: 0,
      proposals_created: 0,
    },
    reactions: {
      processed: 0,
      proposals_created: 0,
    },
    insights: {
      promoted: 0,
    },
    learning: {
      lessons_created: 0,
    },
    recovery: {
      stale_steps: 0,
      stale_conversations: 0,
    },
    duration_ms: 0,
  };

  try {
    // 1. 评估触发器（4 秒预算）
    console.log('[Heartbeat] Evaluating triggers...');
    const triggerResult = await evaluateTriggers(sb, 4000);
    result.triggers = {
      evaluated: triggerResult.evaluated,
      fired: triggerResult.fired,
      proposals_created: triggerResult.proposals_created,
    };

    // 2. 处理反应队列（3 秒预算）
    console.log('[Heartbeat] Processing reaction queue...');
    const reactionResult = await processReactionQueue(sb, 3000);
    result.reactions = {
      processed: reactionResult.processed,
      proposals_created: reactionResult.proposals_created,
    };

    // 3. 提升洞察
    console.log('[Heartbeat] Promoting insights...');
    const insightResult = await promoteInsights(sb);
    result.insights = {
      promoted: insightResult.promoted,
    };

    // 4. 从结果中学习
    console.log('[Heartbeat] Learning from outcomes...');
    const learningResult = await learnFromOutcomes(sb);
    result.learning = {
      lessons_created: learningResult.lessons_created,
    };

    // 5. 恢复卡住的步骤
    console.log('[Heartbeat] Recovering stale steps...');
    const recoveryResult = await recoverStaleSteps(sb);
    result.recovery = {
      stale_steps: recoveryResult.recovered,
      stale_conversations: 0, // TODO: 实现对话恢复
    };

    // 6. 执行已分配的任务（核心新增功能）
    console.log('[Heartbeat] Processing assigned tasks...');
    const taskResult = await processAssignedTasks(sb, 5);
    (result as any).task_execution = {
      processed: taskResult.processed,
      succeeded: taskResult.succeeded,
      failed: taskResult.failed,
    };

    result.duration_ms = Date.now() - startTime;
    console.log(`[Heartbeat] Completed in ${result.duration_ms}ms`);

    // 记录心跳执行
    await logHeartbeat(sb, result);

    return result;
  } catch (error) {
    console.error('[Heartbeat] Error:', error);
    result.duration_ms = Date.now() - startTime;
    
    // 即使出错也记录
    await logHeartbeat(sb, result, error);
    
    return result;
  }
}

/**
 * 记录心跳执行
 */
async function logHeartbeat(
  sb: SupabaseClient,
  result: HeartbeatResult,
  error?: any
): Promise<void> {
  try {
    await sb.from('ops_action_runs').insert({
      action_type: 'heartbeat',
      action_name: 'system_heartbeat',
      status: error ? 'failed' : 'succeeded',
      duration_ms: result.duration_ms,
      result: result as any,
      error: error?.message || null,
      metadata: {
        timestamp: new Date().toISOString(),
      },
    });
  } catch (logError) {
    console.error('[Heartbeat] Failed to log heartbeat:', logError);
  }
}

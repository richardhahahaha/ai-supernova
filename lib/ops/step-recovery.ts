// 步骤恢复器
// 恢复卡住的步骤

import type { SupabaseClient } from '@supabase/supabase-js';

interface RecoverStepsResult {
  recovered: number;
}

/**
 * 恢复卡住的步骤
 */
export async function recoverStaleSteps(sb: SupabaseClient): Promise<RecoverStepsResult> {
  const result: RecoverStepsResult = {
    recovered: 0,
  };

  try {
    // 查找卡住的步骤（运行超过 30 分钟）
    const staleThreshold = new Date(Date.now() - 30 * 60 * 1000);

    const { data: staleSteps, error } = await sb
      .from('ops_mission_steps')
      .select('*')
      .eq('status', 'running')
      .lt('started_at', staleThreshold.toISOString());

    if (error || !staleSteps) {
      return result;
    }

    for (const step of staleSteps) {
      // 将卡住的步骤标记为失败
      const { error: updateError } = await sb
        .from('ops_mission_steps')
        .update({
          status: 'failed',
          last_error: 'Step timeout (stale recovery)',
          completed_at: new Date().toISOString(),
        })
        .eq('id', step.id);

      if (!updateError) {
        result.recovered++;
        console.log(`[StepRecovery] Recovered stale step: ${step.id}`);

        // 更新任务状态
        await sb
          .from('ops_missions')
          .update({
            status: 'failed',
            error_message: 'Step timeout (stale recovery)',
            completed_at: new Date().toISOString(),
          })
          .eq('id', step.mission_id);
      }
    }

    return result;
  } catch (error) {
    console.error('[StepRecovery] Error:', error);
    return result;
  }
}

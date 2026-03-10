// 结果学习器
// 从任务结果中学习

import type { SupabaseClient } from '@supabase/supabase-js';

interface LearnOutcomesResult {
  lessons_created: number;
}

/**
 * 从任务结果中学习
 */
export async function learnFromOutcomes(sb: SupabaseClient): Promise<LearnOutcomesResult> {
  const result: LearnOutcomesResult = {
    lessons_created: 0,
  };

  try {
    // 查找最近失败的任务（可能需要学习）
    const { data: failedMissions, error } = await sb
      .from('ops_missions')
      .select('*')
      .eq('status', 'failed')
      .order('completed_at', { ascending: false })
      .limit(3);

    if (error || !failedMissions) {
      return result;
    }

    for (const mission of failedMissions) {
      // 检查是否已经有相关记忆
      const { count } = await sb
        .from('ops_agent_memories')
        .select('id', { count: 'exact', head: true })
        .eq('agent_id', mission.created_by)
        .eq('source', `mission:${mission.id}`);

      if ((count || 0) > 0) {
        continue; // 已经学过了
      }

      // 创建学习记忆
      const { error: insertError } = await sb.from('ops_agent_memories').insert({
        agent_id: mission.created_by,
        memory_type: 'short_term',
        content: `Lesson from failed mission "${mission.title}": ${mission.error_message}`,
        importance: 6,
        tags: ['lesson', 'failure', 'learning'],
        source: `mission:${mission.id}`,
      });

      if (!insertError) {
        result.lessons_created++;
        console.log(`[OutcomeLearner] Created lesson from mission: ${mission.title}`);
      }
    }

    return result;
  } catch (error) {
    console.error('[OutcomeLearner] Error:', error);
    return result;
  }
}

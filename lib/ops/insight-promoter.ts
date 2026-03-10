// 洞察提升器
// 将短期记忆提升为长期记忆

import type { SupabaseClient } from '@supabase/supabase-js';

interface PromoteInsightsResult {
  promoted: number;
}

/**
 * 提升洞察到长期记忆
 */
export async function promoteInsights(sb: SupabaseClient): Promise<PromoteInsightsResult> {
  const result: PromoteInsightsResult = {
    promoted: 0,
  };

  try {
    // 查找被多次点赞的短期记忆（importance >= 7）
    const { data: memories, error } = await sb
      .from('ops_agent_memories')
      .select('*')
      .eq('memory_type', 'short_term')
      .gte('importance', 7)
      .order('importance', { ascending: false })
      .limit(5);

    if (error || !memories) {
      return result;
    }

    for (const memory of memories) {
      // 提升为长期记忆
      const { error: updateError } = await sb
        .from('ops_agent_memories')
        .update({
          memory_type: 'long_term',
        })
        .eq('id', memory.id);

      if (!updateError) {
        result.promoted++;
        console.log(`[InsightPromoter] Promoted memory: ${memory.content.substring(0, 50)}...`);
      }
    }

    return result;
  } catch (error) {
    console.error('[InsightPromoter] Error:', error);
    return result;
  }
}

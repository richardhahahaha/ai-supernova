// 反应处理器
// 处理 Agent 之间的自发反应

import type { SupabaseClient } from '@supabase/supabase-js';
import type { ReactionPattern } from '@/types/ops';
import { createProposalAndMaybeAutoApprove } from './proposal-service';
import { getPolicy } from './policy-checker';

interface ProcessReactionsResult {
  processed: number;
  proposals_created: number;
}

/**
 * 处理反应队列
 */
export async function processReactionQueue(
  sb: SupabaseClient,
  timeoutMs: number = 3000
): Promise<ProcessReactionsResult> {
  const startTime = Date.now();
  const result: ProcessReactionsResult = {
    processed: 0,
    proposals_created: 0,
  };

  try {
    // 获取待处理的反应
    const { data: reactions, error } = await sb
      .from('ops_agent_reactions')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: true })
      .limit(10);

    if (error || !reactions) {
      return result;
    }

    // 处理每个反应
    for (const reaction of reactions) {
      // 检查超时
      if (Date.now() - startTime > timeoutMs) {
        break;
      }

      try {
        // 标记为处理中
        await sb
          .from('ops_agent_reactions')
          .update({ status: 'processing' })
          .eq('id', reaction.id);

        // 创建提案
        const proposalResult = await createProposalAndMaybeAutoApprove(sb, {
          agent_id: reaction.target_agent,
          title: `Reaction: ${reaction.reaction_type}`,
          description: `Reacting to ${reaction.source_agent}`,
          proposed_steps: [
            {
              kind: 'analyze', // 默认使用 analyze
              payload: reaction.payload,
            },
          ],
          source: 'reaction',
        });

        // 标记为完成
        await sb
          .from('ops_agent_reactions')
          .update({
            status: proposalResult.success ? 'completed' : 'failed',
            processed_at: new Date().toISOString(),
          })
          .eq('id', reaction.id);

        result.processed++;
        if (proposalResult.success) {
          result.proposals_created++;
        }
      } catch (error) {
        console.error('[ReactionProcessor] Error processing reaction:', error);
      }
    }

    return result;
  } catch (error) {
    console.error('[ReactionProcessor] Error:', error);
    return result;
  }
}

/**
 * 检查并创建反应
 * 从事件中检查是否应该创建反应
 */
export async function checkAndCreateReactions(
  sb: SupabaseClient,
  event: {
    agent_id: string;
    kind: string;
    tags: string[];
    metadata: Record<string, any>;
  }
): Promise<void> {
  try {
    // 获取反应矩阵
    const reactionMatrix = await getPolicy(sb, 'reaction_matrix', { patterns: [] });
    const patterns: ReactionPattern[] = reactionMatrix.patterns || [];

    for (const pattern of patterns) {
      // 检查源是否匹配
      if (pattern.source !== '*' && pattern.source !== event.agent_id) {
        continue;
      }

      // 检查标签是否匹配
      const hasMatchingTag = pattern.tags.some((tag) => event.tags.includes(tag));
      if (!hasMatchingTag) {
        continue;
      }

      // 概率检查
      if (Math.random() > pattern.probability) {
        continue;
      }

      // 冷却检查
      const cooldownEnd = new Date(Date.now() - pattern.cooldown * 60 * 1000);
      const { count } = await sb
        .from('ops_agent_reactions')
        .select('id', { count: 'exact', head: true })
        .eq('source_agent', event.agent_id)
        .eq('target_agent', pattern.target)
        .eq('reaction_type', pattern.type)
        .gte('created_at', cooldownEnd.toISOString());

      if ((count || 0) > 0) {
        continue; // 还在冷却中
      }

      // 创建反应
      await sb.from('ops_agent_reactions').insert({
        source_agent: event.agent_id,
        target_agent: pattern.target,
        reaction_type: pattern.type,
        payload: event.metadata,
        status: 'pending',
      });

      console.log(`[ReactionProcessor] Created reaction: ${event.agent_id} -> ${pattern.target} (${pattern.type})`);
    }
  } catch (error) {
    console.error('[ReactionProcessor] Error checking reactions:', error);
  }
}

// 触发器评估器
// 评估触发规则并创建提案

import type { SupabaseClient } from '@supabase/supabase-js';
import type { TriggerRule, TriggerEvaluationResult } from '@/types/ops';
import { createProposalAndMaybeAutoApprove } from './proposal-service';

interface EvaluateTriggersResult {
  evaluated: number;
  fired: number;
  proposals_created: number;
}

/**
 * 评估所有启用的触发器
 */
export async function evaluateTriggers(
  sb: SupabaseClient,
  timeoutMs: number = 5000
): Promise<EvaluateTriggersResult> {
  const startTime = Date.now();
  const result: EvaluateTriggersResult = {
    evaluated: 0,
    fired: 0,
    proposals_created: 0,
  };

  try {
    // 获取所有启用的触发器
    const { data: triggers, error } = await sb
      .from('ops_trigger_rules')
      .select('*')
      .eq('enabled', true);

    if (error || !triggers) {
      console.error('[TriggerEvaluator] Failed to fetch triggers:', error);
      return result;
    }

    result.evaluated = triggers.length;

    // 评估每个触发器
    for (const trigger of triggers) {
      // 检查超时
      if (Date.now() - startTime > timeoutMs) {
        console.log('[TriggerEvaluator] Timeout reached, stopping');
        break;
      }

      try {
        const evaluation = await evaluateTrigger(sb, trigger);

        if (evaluation.fired) {
          result.fired++;

          // 创建提案
          if (evaluation.proposal) {
            const proposalResult = await createProposalAndMaybeAutoApprove(sb, evaluation.proposal);

            if (proposalResult.success) {
              result.proposals_created++;
              console.log(`[TriggerEvaluator] Trigger ${trigger.name} fired, proposal created`);
            } else {
              console.error(`[TriggerEvaluator] Failed to create proposal for trigger ${trigger.name}:`, proposalResult.error);
            }
          }

          // 更新触发器统计
          await sb
            .from('ops_trigger_rules')
            .update({
              fire_count: trigger.fire_count + 1,
              last_fired_at: new Date().toISOString(),
            })
            .eq('id', trigger.id);
        }
      } catch (error) {
        console.error(`[TriggerEvaluator] Error evaluating trigger ${trigger.name}:`, error);
      }
    }

    return result;
  } catch (error) {
    console.error('[TriggerEvaluator] Error:', error);
    return result;
  }
}

/**
 * 评估单个触发器
 */
async function evaluateTrigger(
  sb: SupabaseClient,
  trigger: TriggerRule
): Promise<TriggerEvaluationResult> {
  // 检查冷却时间
  if (trigger.last_fired_at) {
    const lastFired = new Date(trigger.last_fired_at);
    const cooldownEnd = new Date(lastFired.getTime() + trigger.cooldown_minutes * 60 * 1000);
    
    if (new Date() < cooldownEnd) {
      // 还在冷却中
      return { fired: false };
    }
  }

  // 根据触发器类型评估
  switch (trigger.trigger_event) {
    case 'tweet_high_engagement':
      return await evaluateTweetEngagement(sb, trigger);
    
    case 'mission_failed':
      return await evaluateMissionFailed(sb, trigger);
    
    case 'content_published':
      return await evaluateContentPublished(sb, trigger);
    
    case 'insight_promoted':
      return await evaluateInsightPromoted(sb, trigger);
    
    case 'proactive_scan_signals':
      return await evaluateProactiveScan(sb, trigger);
    
    case 'proactive_draft_tweet':
      return await evaluateProactiveDraftTweet(sb, trigger);
    
    case 'proactive_research':
      return await evaluateProactiveResearch(sb, trigger);
    
    case 'proactive_analyze_ops':
      return await evaluateProactiveAnalyzeOps(sb, trigger);
    
    default:
      console.log(`[TriggerEvaluator] Unknown trigger event: ${trigger.trigger_event}`);
      return { fired: false };
  }
}

/**
 * 评估推文高互动率
 */
async function evaluateTweetEngagement(
  sb: SupabaseClient,
  trigger: TriggerRule
): Promise<TriggerEvaluationResult> {
  const conditions = trigger.conditions;
  const minEngagementRate = conditions.engagement_rate_min || 0.05;
  const lookbackMinutes = conditions.lookback_minutes || 60;

  const lookbackTime = new Date(Date.now() - lookbackMinutes * 60 * 1000);

  // 查找高互动率推文
  const { data: tweets, error } = await sb
    .from('ops_tweet_drafts')
    .select('*')
    .eq('status', 'posted')
    .gte('posted_at', lookbackTime.toISOString())
    .not('engagement_metrics', 'is', null);

  if (error || !tweets) {
    return { fired: false };
  }

  for (const tweet of tweets) {
    const metrics = tweet.engagement_metrics || {};
    const engagementRate = metrics.engagement_rate || 0;

    if (engagementRate >= minEngagementRate) {
      return {
        fired: true,
        rule_name: trigger.name,
        proposal: {
          agent_id: trigger.action_config.target_agent,
          title: `Analyze viral tweet`,
          description: `Tweet "${tweet.content.substring(0, 50)}..." has ${engagementRate} engagement rate`,
          proposed_steps: [
            {
              kind: trigger.action_config.step_kind,
              payload: {
                tweet_id: tweet.id,
                tweet_content: tweet.content,
                engagement_rate: engagementRate,
                ...trigger.action_config.step_payload,
              },
            },
          ],
          source: 'trigger',
        },
      };
    }
  }

  return { fired: false };
}

/**
 * 评估任务失败
 */
async function evaluateMissionFailed(
  sb: SupabaseClient,
  trigger: TriggerRule
): Promise<TriggerEvaluationResult> {
  const conditions = trigger.conditions;
  const lookbackMinutes = conditions.lookback_minutes || 30;

  const lookbackTime = new Date(Date.now() - lookbackMinutes * 60 * 1000);

  const { data: missions, error } = await sb
    .from('ops_missions')
    .select('*')
    .eq('status', 'failed')
    .gte('completed_at', lookbackTime.toISOString())
    .order('completed_at', { ascending: false })
    .limit(1);

  if (error || !missions || missions.length === 0) {
    return { fired: false };
  }

  const mission = missions[0];

  return {
    fired: true,
    rule_name: trigger.name,
    proposal: {
      agent_id: trigger.action_config.target_agent,
      title: `Diagnose failed mission`,
      description: `Mission "${mission.title}" failed: ${mission.error_message}`,
      proposed_steps: [
        {
          kind: trigger.action_config.step_kind,
          payload: {
            mission_id: mission.id,
            mission_title: mission.title,
            error_message: mission.error_message,
            ...trigger.action_config.step_payload,
          },
        },
      ],
      source: 'trigger',
    },
  };
}

/**
 * 评估内容发布
 */
async function evaluateContentPublished(
  sb: SupabaseClient,
  trigger: TriggerRule
): Promise<TriggerEvaluationResult> {
  const conditions = trigger.conditions;
  const lookbackMinutes = conditions.lookback_minutes || 120;

  const lookbackTime = new Date(Date.now() - lookbackMinutes * 60 * 1000);

  const { data: contents, error } = await sb
    .from('ops_content')
    .select('*')
    .eq('status', 'published')
    .gte('published_at', lookbackTime.toISOString())
    .order('published_at', { ascending: false })
    .limit(1);

  if (error || !contents || contents.length === 0) {
    return { fired: false };
  }

  const content = contents[0];

  return {
    fired: true,
    rule_name: trigger.name,
    proposal: {
      agent_id: trigger.action_config.target_agent,
      title: `Review published content`,
      description: `Content "${content.title}" was published`,
      proposed_steps: [
        {
          kind: trigger.action_config.step_kind,
          payload: {
            content_id: content.id,
            content_title: content.title,
            content_url: content.url,
            ...trigger.action_config.step_payload,
          },
        },
      ],
      source: 'trigger',
    },
  };
}

/**
 * 评估洞察提升
 */
async function evaluateInsightPromoted(
  sb: SupabaseClient,
  trigger: TriggerRule
): Promise<TriggerEvaluationResult> {
  // TODO: 实现洞察提升逻辑
  return { fired: false };
}

/**
 * 评估主动扫描信号
 */
async function evaluateProactiveScan(
  sb: SupabaseClient,
  trigger: TriggerRule
): Promise<TriggerEvaluationResult> {
  const conditions = trigger.conditions;
  const skipProbability = conditions.skip_probability || 0.15;

  // 随机跳过
  if (Math.random() < skipProbability) {
    return { fired: false };
  }

  return {
    fired: true,
    rule_name: trigger.name,
    proposal: {
      agent_id: trigger.action_config.target_agent,
      title: `Scan for signals`,
      description: 'Periodic scan for emerging trends and signals',
      proposed_steps: [
        {
          kind: trigger.action_config.step_kind,
          payload: trigger.action_config.step_payload || {},
        },
      ],
      source: 'trigger',
    },
  };
}

/**
 * 评估主动起草推文
 */
async function evaluateProactiveDraftTweet(
  sb: SupabaseClient,
  trigger: TriggerRule
): Promise<TriggerEvaluationResult> {
  const conditions = trigger.conditions;
  const skipProbability = conditions.skip_probability || 0.1;

  if (Math.random() < skipProbability) {
    return { fired: false };
  }

  return {
    fired: true,
    rule_name: trigger.name,
    proposal: {
      agent_id: trigger.action_config.target_agent,
      title: `Draft a tweet`,
      description: 'Periodic tweet drafting',
      proposed_steps: [
        {
          kind: trigger.action_config.step_kind,
          payload: trigger.action_config.step_payload || {},
        },
      ],
      source: 'trigger',
    },
  };
}

/**
 * 评估主动研究
 */
async function evaluateProactiveResearch(
  sb: SupabaseClient,
  trigger: TriggerRule
): Promise<TriggerEvaluationResult> {
  const conditions = trigger.conditions;
  const skipProbability = conditions.skip_probability || 0.2;

  if (Math.random() < skipProbability) {
    return { fired: false };
  }

  return {
    fired: true,
    rule_name: trigger.name,
    proposal: {
      agent_id: trigger.action_config.target_agent,
      title: `Deep research`,
      description: 'Periodic deep research on emerging topics',
      proposed_steps: [
        {
          kind: trigger.action_config.step_kind,
          payload: trigger.action_config.step_payload || {},
        },
      ],
      source: 'trigger',
    },
  };
}

/**
 * 评估主动系统分析
 */
async function evaluateProactiveAnalyzeOps(
  sb: SupabaseClient,
  trigger: TriggerRule
): Promise<TriggerEvaluationResult> {
  const conditions = trigger.conditions;
  const skipProbability = conditions.skip_probability || 0.1;

  if (Math.random() < skipProbability) {
    return { fired: false };
  }

  return {
    fired: true,
    rule_name: trigger.name,
    proposal: {
      agent_id: trigger.action_config.target_agent,
      title: `Analyze system health`,
      description: 'Periodic system health check',
      proposed_steps: [
        {
          kind: trigger.action_config.step_kind,
          payload: trigger.action_config.step_payload || {},
        },
      ],
      source: 'trigger',
    },
  };
}

// 容量门控 (Capacity Gates)
// 在提案入口处检查，避免队列堆积

import type { SupabaseClient } from '@supabase/supabase-js';
import type { GateCheckResult, StepKindGate } from '@/types/ops';
import { getPolicy } from './policy-checker';

/**
 * 步骤类型门控映射
 */
const STEP_KIND_GATES: Record<string, StepKindGate> = {
  write_content: checkWriteContentGate,
  post_tweet: checkPostTweetGate,
  publish_content: checkPublishContentGate,
  crawl: checkCrawlGate,
  analyze: checkAnalyzeGate,
  research: checkResearchGate,
  draft_tweet: checkDraftTweetGate,
  review: checkReviewGate,
  diagnose: checkDiagnoseGate,
};

/**
 * 检查步骤类型的门控
 */
export async function checkStepKindGate(
  sb: SupabaseClient,
  stepKind: string
): Promise<GateCheckResult> {
  const gateFunction = STEP_KIND_GATES[stepKind];

  if (!gateFunction) {
    // 没有定义门控的步骤类型，默认允许
    return { ok: true };
  }

  return await gateFunction(sb);
}

/**
 * 推文发布门控
 * 检查：每日推文配额、自动发布策略
 */
async function checkPostTweetGate(sb: SupabaseClient): Promise<GateCheckResult> {
  // 检查自动发布策略
  const autopost = await getPolicy(sb, 'x_autopost', { enabled: false });
  
  if (autopost.enabled === false) {
    return {
      ok: false,
      reason: 'X autopost disabled in policy',
    };
  }

  // 检查每日配额
  const quota = await getPolicy(sb, 'x_daily_quota', { limit: 8, enabled: true });

  if (!quota.enabled) {
    return { ok: true };
  }

  const limit = Number(quota.limit) || 8;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { count, error } = await sb
    .from('ops_tweet_drafts')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'posted')
    .gte('posted_at', today.toISOString());

  if (error) {
    console.error('[CapGate] Failed to check tweet quota:', error);
    return { ok: true }; // 出错时允许通过
  }

  if ((count || 0) >= limit) {
    return {
      ok: false,
      reason: `Daily tweet quota reached (${count}/${limit})`,
    };
  }

  return { ok: true };
}

/**
 * 内容撰写门控
 * 检查：每日内容配额
 */
async function checkWriteContentGate(sb: SupabaseClient): Promise<GateCheckResult> {
  const quota = await getPolicy(sb, 'content_daily_quota', { limit: 3, enabled: true });

  if (!quota.enabled) {
    return { ok: true };
  }

  const limit = Number(quota.limit) || 3;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { count, error } = await sb
    .from('ops_content')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'published')
    .gte('published_at', today.toISOString());

  if (error) {
    console.error('[CapGate] Failed to check content quota:', error);
    return { ok: true };
  }

  if ((count || 0) >= limit) {
    return {
      ok: false,
      reason: `Daily content quota reached (${count}/${limit})`,
    };
  }

  return { ok: true };
}

/**
 * 内容发布门控
 */
async function checkPublishContentGate(sb: SupabaseClient): Promise<GateCheckResult> {
  return checkWriteContentGate(sb);
}

/**
 * 爬取数据门控
 * 检查：并发限制
 */
async function checkCrawlGate(sb: SupabaseClient): Promise<GateCheckResult> {
  const policy = await getPolicy(sb, 'crawl_policy', { max_concurrent: 3, enabled: true });

  if (!policy.enabled) {
    return { ok: true };
  }

  const maxConcurrent = Number(policy.max_concurrent) || 3;

  const { count, error } = await sb
    .from('ops_mission_steps')
    .select('id', { count: 'exact', head: true })
    .eq('kind', 'crawl')
    .eq('status', 'running');

  if (error) {
    console.error('[CapGate] Failed to check crawl concurrent:', error);
    return { ok: true };
  }

  if ((count || 0) >= maxConcurrent) {
    return {
      ok: false,
      reason: `Too many concurrent crawl tasks (${count}/${maxConcurrent})`,
    };
  }

  return { ok: true };
}

/**
 * 分析任务门控
 */
async function checkAnalyzeGate(sb: SupabaseClient): Promise<GateCheckResult> {
  const policy = await getPolicy(sb, 'analyze_policy', { max_daily: 20, enabled: true });

  if (!policy.enabled) {
    return { ok: true };
  }

  const limit = Number(policy.max_daily) || 20;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { count, error } = await sb
    .from('ops_mission_steps')
    .select('id', { count: 'exact', head: true })
    .eq('kind', 'analyze')
    .gte('created_at', today.toISOString());

  if (error) {
    console.error('[CapGate] Failed to check analyze quota:', error);
    return { ok: true };
  }

  if ((count || 0) >= limit) {
    return {
      ok: false,
      reason: `Daily analyze quota reached (${count}/${limit})`,
    };
  }

  return { ok: true };
}

/**
 * 研究任务门控
 */
async function checkResearchGate(sb: SupabaseClient): Promise<GateCheckResult> {
  const policy = await getPolicy(sb, 'research_policy', { max_daily: 5, enabled: true });

  if (!policy.enabled) {
    return { ok: true };
  }

  const limit = Number(policy.max_daily) || 5;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { count, error } = await sb
    .from('ops_mission_steps')
    .select('id', { count: 'exact', head: true })
    .eq('kind', 'research')
    .gte('created_at', today.toISOString());

  if (error) {
    console.error('[CapGate] Failed to check research quota:', error);
    return { ok: true };
  }

  if ((count || 0) >= limit) {
    return {
      ok: false,
      reason: `Daily research quota reached (${count}/${limit})`,
    };
  }

  return { ok: true };
}

/**
 * 起草推文门控
 */
async function checkDraftTweetGate(sb: SupabaseClient): Promise<GateCheckResult> {
  const policy = await getPolicy(sb, 'draft_tweet_policy', { max_daily: 10, enabled: true });

  if (!policy.enabled) {
    return { ok: true };
  }

  const limit = Number(policy.max_daily) || 10;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { count, error } = await sb
    .from('ops_tweet_drafts')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', today.toISOString());

  if (error) {
    console.error('[CapGate] Failed to check draft tweet quota:', error);
    return { ok: true };
  }

  if ((count || 0) >= limit) {
    return {
      ok: false,
      reason: `Daily draft tweet quota reached (${count}/${limit})`,
    };
  }

  return { ok: true };
}

/**
 * 审查任务门控
 */
async function checkReviewGate(sb: SupabaseClient): Promise<GateCheckResult> {
  return { ok: true }; // 审查任务无限制
}

/**
 * 诊断任务门控
 */
async function checkDiagnoseGate(sb: SupabaseClient): Promise<GateCheckResult> {
  return { ok: true }; // 诊断任务无限制
}

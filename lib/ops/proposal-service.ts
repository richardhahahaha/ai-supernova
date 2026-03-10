// 提案服务 - 整个系统的单一入口点
// 所有提案（API、触发器、反应）都通过这个函数处理

import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  ProposalInput,
  ProposalServiceResult,
  MissionProposal,
  Mission,
  MissionStep,
  GateCheckResult,
  AgentEvent,
} from '@/types/ops';
import { checkStepKindGate } from './capacity-gates';
import { getPolicy } from './policy-checker';

/**
 * 创建提案并可能自动批准
 * 这是整个系统的核心函数，所有提案创建都必须通过这里
 */
export async function createProposalAndMaybeAutoApprove(
  sb: SupabaseClient,
  input: ProposalInput
): Promise<ProposalServiceResult> {
  try {
    // 步骤 1：检查 Agent 的每日限制
    const dailyLimitCheck = await checkAgentDailyLimit(sb, input.agent_id);
    if (!dailyLimitCheck.ok) {
      return {
        success: false,
        error: `Daily limit reached for agent ${input.agent_id}`,
        gate_rejection: dailyLimitCheck.reason,
      };
    }

    // 步骤 2：检查容量门控（Cap Gates）
    for (const step of input.proposed_steps) {
      const gateResult = await checkStepKindGate(sb, step.kind);
      if (!gateResult.ok) {
        // 门控拒绝 - 立即拒绝提案，不创建排队步骤
        console.log(`[ProposalService] Gate rejected for step kind ${step.kind}: ${gateResult.reason}`);
        
        // 创建被拒绝的提案记录（用于审计）
        const { data: rejectedProposal, error: insertError } = await sb
          .from('ops_mission_proposals')
          .insert({
            agent_id: input.agent_id,
            title: input.title,
            description: input.description || null,
            status: 'rejected',
            proposed_steps: input.proposed_steps,
            source: input.source,
            rejection_reason: gateResult.reason,
            created_by: input.created_by || input.agent_id,
          })
          .select()
          .single();

        if (insertError) {
          console.error('[ProposalService] Failed to insert rejected proposal:', insertError);
        }

        // 发出警告事件
        await emitEvent(sb, {
          agent_id: input.agent_id,
          kind: 'proposal_rejected',
          title: `Proposal rejected: ${input.title}`,
          summary: gateResult.reason,
          tags: ['proposal', 'rejected', 'gate', step.kind],
          metadata: {
            proposal_input: input,
            gate_reason: gateResult.reason,
          },
        });

        return {
          success: false,
          error: gateResult.reason,
          gate_rejection: gateResult.reason,
          proposal: rejectedProposal,
        };
      }
    }

    // 步骤 3：插入提案
    const { data: proposal, error: proposalError } = await sb
      .from('ops_mission_proposals')
      .insert({
        agent_id: input.agent_id,
        title: input.title,
        description: input.description || null,
        status: 'pending',
        proposed_steps: input.proposed_steps,
        source: input.source,
        created_by: input.created_by || input.agent_id,
      })
      .select()
      .single();

    if (proposalError || !proposal) {
      console.error('[ProposalService] Failed to insert proposal:', proposalError);
      return {
        success: false,
        error: `Failed to create proposal: ${proposalError?.message}`,
      };
    }

    // 步骤 4：发出提案创建事件
    await emitEvent(sb, {
      agent_id: input.agent_id,
      kind: 'proposal_created',
      title: `Proposal created: ${input.title}`,
      summary: input.description,
      tags: ['proposal', 'created', input.source],
      metadata: {
        proposal_id: proposal.id,
        source: input.source,
        step_count: input.proposed_steps.length,
      },
    });

    // 步骤 5：评估自动审批
    const autoApproveResult = await evaluateAutoApprove(sb, proposal);

    if (autoApproveResult.approved) {
      // 步骤 6：如果获批 → 创建任务 + 步骤
      const missionResult = await createMissionAndSteps(sb, proposal);

      if (missionResult.success) {
        // 更新提案状态为已接受
        await sb
          .from('ops_mission_proposals')
          .update({
            status: 'accepted',
            reviewed_at: new Date().toISOString(),
          })
          .eq('id', proposal.id);

        // 发出任务创建事件
        await emitEvent(sb, {
          agent_id: input.agent_id,
          kind: 'mission_created',
          title: `Mission created: ${missionResult.mission!.title}`,
          summary: `Auto-approved from ${input.source}`,
          tags: ['mission', 'created', 'auto-approved'],
          metadata: {
            proposal_id: proposal.id,
            mission_id: missionResult.mission!.id,
            step_count: missionResult.steps!.length,
          },
        });

        return {
          success: true,
          proposal: { ...proposal, status: 'accepted' },
          mission: missionResult.mission,
          steps: missionResult.steps,
        };
      } else {
        console.error('[ProposalService] Failed to create mission:', missionResult.error);
        return {
          success: false,
          error: missionResult.error || 'Failed to create mission',
          proposal,
        };
      }
    } else {
      // 未自动批准，保持 pending 状态
      console.log(`[ProposalService] Proposal ${proposal.id} not auto-approved: ${autoApproveResult.reason}`);
      
      return {
        success: true,
        proposal,
      };
    }
  } catch (error) {
    console.error('[ProposalService] Unexpected error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * 检查 Agent 的每日限制
 */
async function checkAgentDailyLimit(
  sb: SupabaseClient,
  agentId: string
): Promise<GateCheckResult> {
  const dailyLimitPolicy = await getPolicy(sb, 'agent_daily_limit', { enabled: false, limit: 50 });

  if (!dailyLimitPolicy.enabled) {
    return { ok: true };
  }

  const limit = (dailyLimitPolicy as any).limit || 50;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const { count, error } = await sb
    .from('ops_mission_proposals')
    .select('id', { count: 'exact', head: true })
    .eq('agent_id', agentId)
    .gte('created_at', today.toISOString());

  if (error) {
    console.error('[ProposalService] Failed to check daily limit:', error);
    return { ok: true }; // 出错时允许通过
  }

  if ((count || 0) >= limit) {
    return {
      ok: false,
      reason: `Agent ${agentId} daily proposal limit reached (${count}/${limit})`,
    };
  }

  return { ok: true };
}

/**
 * 评估是否自动批准提案
 */
async function evaluateAutoApprove(
  sb: SupabaseClient,
  proposal: MissionProposal
): Promise<{ approved: boolean; reason?: string }> {
  const autoApprovePolicy = await getPolicy(sb, 'auto_approve', { enabled: false, allowed_step_kinds: [] });

  if (!autoApprovePolicy.enabled) {
    return {
      approved: false,
      reason: 'Auto-approve disabled',
    };
  }

  const allowedStepKinds = (autoApprovePolicy as any).allowed_step_kinds || [];

  // 检查所有步骤类型是否都在允许列表中
  for (const step of proposal.proposed_steps) {
    if (!allowedStepKinds.includes(step.kind)) {
      return {
        approved: false,
        reason: `Step kind ${step.kind} not in auto-approve list`,
      };
    }
  }

  return { approved: true };
}

/**
 * 创建任务和步骤
 */
async function createMissionAndSteps(
  sb: SupabaseClient,
  proposal: MissionProposal
): Promise<{
  success: boolean;
  mission?: Mission;
  steps?: MissionStep[];
  error?: string;
}> {
  try {
    // 创建任务
    const { data: mission, error: missionError } = await sb
      .from('ops_missions')
      .insert({
        title: proposal.title,
        description: proposal.description,
        status: 'approved',
        proposal_id: proposal.id,
        created_by: proposal.created_by || proposal.agent_id,
      })
      .select()
      .single();

    if (missionError || !mission) {
      return {
        success: false,
        error: `Failed to create mission: ${missionError?.message}`,
      };
    }

    // 创建步骤
    const stepsData = proposal.proposed_steps.map((step, index) => ({
      mission_id: mission.id,
      kind: step.kind,
      payload: step.payload || {},
      status: 'queued',
      priority: step.priority || index,
    }));

    const { data: steps, error: stepsError } = await sb
      .from('ops_mission_steps')
      .insert(stepsData)
      .select();

    if (stepsError) {
      console.error('[ProposalService] Failed to create steps:', stepsError);
      // 回滚任务
      await sb.from('ops_missions').delete().eq('id', mission.id);
      return {
        success: false,
        error: `Failed to create steps: ${stepsError.message}`,
      };
    }

    return {
      success: true,
      mission,
      steps,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * 发出事件
 */
async function emitEvent(
  sb: SupabaseClient,
  event: {
    agent_id: string;
    kind: string;
    title: string;
    summary?: string;
    tags: string[];
    metadata: Record<string, any>;
  }
): Promise<void> {
  try {
    await sb.from('ops_agent_events').insert({
      agent_id: event.agent_id,
      kind: event.kind,
      title: event.title,
      summary: event.summary || null,
      tags: event.tags,
      metadata: event.metadata,
    });
  } catch (error) {
    console.error('[ProposalService] Failed to emit event:', error);
  }
}

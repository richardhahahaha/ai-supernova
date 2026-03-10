// AI超新星 - 核心类型定义

// ========================================
// Agent 相关类型
// ========================================
export type AgentId = 'minion' | 'sage' | 'scout' | 'quill' | 'xalt' | 'observer';

export interface Agent {
  id: AgentId;
  name: string;
  role: string;
  capabilities: string[];
  personality: string;
  voice_style?: string;
}

// ========================================
// 提案 (Proposal) 类型
// ========================================
export type ProposalStatus = 'pending' | 'accepted' | 'rejected';
export type ProposalSource = 'api' | 'trigger' | 'reaction' | 'agent';

export interface MissionProposal {
  id: string;
  agent_id: AgentId;
  title: string;
  description?: string;
  status: ProposalStatus;
  proposed_steps: ProposedStep[];
  source: ProposalSource;
  rejection_reason?: string;
  created_at: string;
  reviewed_at?: string;
  created_by?: string;
}

export interface ProposedStep {
  kind: StepKind;
  payload: Record<string, any>;
  priority?: number;
}

// ========================================
// 任务 (Mission) 类型
// ========================================
export type MissionStatus = 'approved' | 'running' | 'succeeded' | 'failed' | 'cancelled';

export interface Mission {
  id: string;
  title: string;
  description?: string;
  status: MissionStatus;
  proposal_id?: string;
  created_by: AgentId;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  result?: string;
  error_message?: string;
}

// ========================================
// 步骤 (Step) 类型
// ========================================
export type StepStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'skipped';

export type StepKind =
  | 'draft_tweet'
  | 'crawl'
  | 'analyze'
  | 'write_content'
  | 'post_tweet'
  | 'research'
  | 'review'
  | 'diagnose'
  | 'publish_content';

export interface MissionStep {
  id: string;
  mission_id: string;
  kind: StepKind;
  payload: Record<string, any>;
  status: StepStatus;
  priority: number;
  reserved_at?: string;
  started_at?: string;
  completed_at?: string;
  result?: Record<string, any>;
  last_error?: string;
  retry_count: number;
  created_at: string;
}

// ========================================
// 事件 (Event) 类型
// ========================================
export interface AgentEvent {
  id: string;
  agent_id: AgentId;
  kind: string;
  title: string;
  summary?: string;
  tags: string[];
  metadata: Record<string, any>;
  created_at: string;
}

// ========================================
// 触发器 (Trigger) 类型
// ========================================
export interface TriggerRule {
  id: string;
  name: string;
  trigger_event: string;
  conditions: Record<string, any>;
  action_config: {
    target_agent: AgentId;
    step_kind: StepKind;
    step_payload?: Record<string, any>;
  };
  cooldown_minutes: number;
  enabled: boolean;
  fire_count: number;
  last_fired_at?: string;
  created_at: string;
}

export interface TriggerEvaluationResult {
  fired: boolean;
  rule_name?: string;
  proposal?: ProposalInput;
}

// ========================================
// 反应 (Reaction) 类型
// ========================================
export type ReactionStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface AgentReaction {
  id: string;
  source_agent: AgentId;
  target_agent: AgentId;
  reaction_type: string;
  payload: Record<string, any>;
  status: ReactionStatus;
  created_at: string;
  processed_at?: string;
}

export interface ReactionPattern {
  source: AgentId | '*';
  tags: string[];
  target: AgentId;
  type: string;
  probability: number;
  cooldown: number;
}

// ========================================
// 策略 (Policy) 类型
// ========================================
export interface Policy {
  key: string;
  value: Record<string, any>;
  description?: string;
  updated_at: string;
}

// ========================================
// 容量门控 (Capacity Gate) 类型
// ========================================
export interface GateCheckResult {
  ok: boolean;
  reason?: string;
}

export type StepKindGate = (sb: any) => Promise<GateCheckResult>;

// ========================================
// 提案服务输入类型
// ========================================
export interface ProposalInput {
  agent_id: AgentId;
  title: string;
  description?: string;
  proposed_steps: ProposedStep[];
  source: ProposalSource;
  created_by?: string;
}

export interface ProposalServiceResult {
  success: boolean;
  proposal?: MissionProposal;
  mission?: Mission;
  steps?: MissionStep[];
  error?: string;
  gate_rejection?: string;
}

// ========================================
// 推文类型
// ========================================
export type TweetStatus = 'draft' | 'approved' | 'posted' | 'rejected';

export interface TweetDraft {
  id: string;
  content: string;
  status: TweetStatus;
  author_agent: AgentId;
  posted_at?: string;
  tweet_id?: string;
  engagement_metrics: {
    likes?: number;
    retweets?: number;
    replies?: number;
    views?: number;
    engagement_rate?: number;
  };
  created_at: string;
}

// ========================================
// 内容类型
// ========================================
export type ContentStatus = 'draft' | 'published' | 'archived';

export interface Content {
  id: string;
  title: string;
  content: string;
  content_type: string;
  status: ContentStatus;
  author_agent: AgentId;
  published_at?: string;
  url?: string;
  metadata: Record<string, any>;
  created_at: string;
}

// ========================================
// Agent 关系类型
// ========================================
export interface AgentRelationship {
  id: string;
  agent_a: AgentId;
  agent_b: AgentId;
  relationship_type: string;
  intimacy_score: number;
  interaction_count: number;
  last_interaction_at?: string;
  created_at: string;
  updated_at: string;
}

// ========================================
// Agent 记忆类型
// ========================================
export type MemoryType = 'short_term' | 'long_term' | 'working';

export interface AgentMemory {
  id: string;
  agent_id: AgentId;
  memory_type: MemoryType;
  content: string;
  importance: number;
  tags: string[];
  source?: string;
  created_at: string;
  last_accessed_at: string;
  access_count: number;
}

// ========================================
// 执行日志类型
// ========================================
export type ActionRunStatus = 'running' | 'succeeded' | 'failed';

export interface ActionRun {
  id: string;
  action_type: string;
  action_name: string;
  status: ActionRunStatus;
  started_at: string;
  completed_at?: string;
  duration_ms?: number;
  result?: Record<string, any>;
  error?: string;
  metadata: Record<string, any>;
}

// ========================================
// 心跳结果类型
// ========================================
export interface HeartbeatResult {
  triggers: {
    evaluated: number;
    fired: number;
    proposals_created: number;
  };
  reactions: {
    processed: number;
    proposals_created: number;
  };
  insights: {
    promoted: number;
  };
  learning: {
    lessons_created: number;
  };
  recovery: {
    stale_steps: number;
    stale_conversations: number;
  };
  duration_ms: number;
}

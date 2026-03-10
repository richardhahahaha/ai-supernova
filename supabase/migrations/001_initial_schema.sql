-- AI超新星 - 数据库迁移脚本
-- 在 Supabase SQL Editor 中运行此脚本
-- 版本：1.0
-- 日期：2026-03-10

-- ========================================
-- 1. 提案表 (ops_mission_proposals)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_mission_proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  proposed_steps JSONB NOT NULL DEFAULT '[]',
  source TEXT NOT NULL DEFAULT 'api' CHECK (source IN ('api', 'trigger', 'reaction', 'agent')),
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  created_by TEXT
);

CREATE INDEX idx_proposals_status ON ops_mission_proposals(status);
CREATE INDEX idx_proposals_agent ON ops_mission_proposals(agent_id);
CREATE INDEX idx_proposals_created ON ops_mission_proposals(created_at DESC);

-- ========================================
-- 2. 任务表 (ops_missions)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_missions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('approved', 'running', 'succeeded', 'failed', 'cancelled')),
  proposal_id UUID REFERENCES ops_mission_proposals(id),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  result TEXT,
  error_message TEXT
);

CREATE INDEX idx_missions_status ON ops_missions(status);
CREATE INDEX idx_missions_created ON ops_missions(created_at DESC);

-- ========================================
-- 3. 任务步骤表 (ops_mission_steps)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_mission_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mission_id UUID NOT NULL REFERENCES ops_missions(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  payload JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'succeeded', 'failed', 'skipped')),
  priority INTEGER DEFAULT 0,
  reserved_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  result JSONB,
  last_error TEXT,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_steps_status ON ops_mission_steps(status);
CREATE INDEX idx_steps_mission ON ops_mission_steps(mission_id);
CREATE INDEX idx_steps_reserved ON ops_mission_steps(reserved_at) WHERE status = 'running';

-- ========================================
-- 4. Agent 事件表 (ops_agent_events)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_agent_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  tags TEXT[] DEFAULT '{}',
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_events_agent ON ops_agent_events(agent_id);
CREATE INDEX idx_events_kind ON ops_agent_events(kind);
CREATE INDEX idx_events_created ON ops_agent_events(created_at DESC);
CREATE INDEX idx_events_tags ON ops_agent_events USING GIN(tags);

-- ========================================
-- 5. 策略配置表 (ops_policy)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_policy (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}',
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ========================================
-- 6. 触发规则表 (ops_trigger_rules)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_trigger_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  trigger_event TEXT NOT NULL,
  conditions JSONB DEFAULT '{}',
  action_config JSONB DEFAULT '{}',
  cooldown_minutes INTEGER DEFAULT 60,
  enabled BOOLEAN DEFAULT true,
  fire_count INTEGER DEFAULT 0,
  last_fired_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_triggers_enabled ON ops_trigger_rules(enabled);
CREATE INDEX idx_triggers_event ON ops_trigger_rules(trigger_event);

-- ========================================
-- 7. Agent 反应队列表 (ops_agent_reactions)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_agent_reactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_agent TEXT NOT NULL,
  target_agent TEXT NOT NULL,
  reaction_type TEXT NOT NULL,
  payload JSONB DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT now(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX idx_reactions_status ON ops_agent_reactions(status);
CREATE INDEX idx_reactions_created ON ops_agent_reactions(created_at DESC);

-- ========================================
-- 8. 推文草稿表 (ops_tweet_drafts)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_tweet_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'posted', 'rejected')),
  author_agent TEXT NOT NULL,
  posted_at TIMESTAMPTZ,
  tweet_id TEXT,
  engagement_metrics JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_tweet_drafts_status ON ops_tweet_drafts(status);
CREATE INDEX idx_tweet_drafts_created ON ops_tweet_drafts(created_at DESC);

-- ========================================
-- 9. 内容表 (ops_content)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'article',
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
  author_agent TEXT NOT NULL,
  published_at TIMESTAMPTZ,
  url TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_content_status ON ops_content(status);
CREATE INDEX idx_content_created ON ops_content(created_at DESC);

-- ========================================
-- 10. 执行日志表 (ops_action_runs)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_action_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  action_type TEXT NOT NULL,
  action_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'succeeded', 'failed')),
  started_at TIMESTAMPTZ DEFAULT now(),
  completed_at TIMESTAMPTZ,
  duration_ms INTEGER,
  result JSONB,
  error TEXT,
  metadata JSONB DEFAULT '{}'
);

CREATE INDEX idx_action_runs_type ON ops_action_runs(action_type);
CREATE INDEX idx_action_runs_created ON ops_action_runs(started_at DESC);

-- ========================================
-- 11. Agent 记忆表 (ops_agent_memories)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_agent_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id TEXT NOT NULL,
  memory_type TEXT NOT NULL DEFAULT 'short_term' CHECK (memory_type IN ('short_term', 'long_term', 'working')),
  content TEXT NOT NULL,
  importance INTEGER DEFAULT 5 CHECK (importance >= 1 AND importance <= 10),
  tags TEXT[] DEFAULT '{}',
  source TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  last_accessed_at TIMESTAMPTZ DEFAULT now(),
  access_count INTEGER DEFAULT 0
);

CREATE INDEX idx_memories_agent ON ops_agent_memories(agent_id);
CREATE INDEX idx_memories_type ON ops_agent_memories(memory_type);
CREATE INDEX idx_memories_importance ON ops_agent_memories(importance DESC);

-- ========================================
-- 12. Agent 关系表 (ops_agent_relationships)
-- ========================================
CREATE TABLE IF NOT EXISTS ops_agent_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_a TEXT NOT NULL,
  agent_b TEXT NOT NULL,
  relationship_type TEXT NOT NULL DEFAULT 'colleague',
  intimacy_score INTEGER DEFAULT 50 CHECK (intimacy_score >= 0 AND intimacy_score <= 100),
  interaction_count INTEGER DEFAULT 0,
  last_interaction_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(agent_a, agent_b)
);

CREATE INDEX idx_relationships_agents ON ops_agent_relationships(agent_a, agent_b);

-- ========================================
-- 插入初始策略配置
-- ========================================
INSERT INTO ops_policy (key, value, description) VALUES
-- 自动审批策略
('auto_approve', '{
  "enabled": true,
  "allowed_step_kinds": ["draft_tweet", "crawl", "analyze", "write_content", "research"]
}', '自动审批配置'),

-- 推文每日配额
('x_daily_quota', '{
  "limit": 8,
  "enabled": true
}', '每日推文配额'),

-- 内容每日配额
('content_daily_quota', '{
  "limit": 3,
  "enabled": true
}', '每日内容配额'),

-- Worker 策略
('worker_policy', '{
  "enabled": false,
  "max_concurrent_steps": 3,
  "step_timeout_minutes": 30
}', 'Worker 执行策略'),

-- 反应矩阵
('reaction_matrix', '{
  "patterns": [
    {
      "source": "xalt",
      "tags": ["tweet", "posted"],
      "target": "growth",
      "type": "analyze",
      "probability": 0.3,
      "cooldown": 120
    },
    {
      "source": "*",
      "tags": ["mission", "failed"],
      "target": "sage",
      "type": "diagnose",
      "probability": 1.0,
      "cooldown": 60
    },
    {
      "source": "*",
      "tags": ["content", "published"],
      "target": "observer",
      "type": "review",
      "probability": 0.5,
      "cooldown": 120
    }
  ]
}', 'Agent 反应矩阵'),

-- X 自动发布策略
('x_autopost', '{
  "enabled": false,
  "require_approval": true
}', 'Twitter 自动发布策略');

-- ========================================
-- 插入初始触发规则
-- ========================================
INSERT INTO ops_trigger_rules (name, trigger_event, conditions, action_config, cooldown_minutes, enabled) VALUES
-- 反应式触发器
('推文高互动率', 'tweet_high_engagement', 
 '{"engagement_rate_min": 0.05, "lookback_minutes": 60}',
 '{"target_agent": "growth", "step_kind": "analyze", "step_payload": {"topic": "tweet_performance"}}',
 120, true),

('任务失败诊断', 'mission_failed',
 '{"lookback_minutes": 30}',
 '{"target_agent": "sage", "step_kind": "diagnose"}',
 60, true),

('内容发布审查', 'content_published',
 '{"lookback_minutes": 120}',
 '{"target_agent": "observer", "step_kind": "review", "step_payload": {"review_type": "quality"}}',
 120, true),

('洞察提升', 'insight_promoted',
 '{"min_likes": 3, "lookback_hours": 24}',
 '{"target_agent": "sage", "step_kind": "promote_to_memory"}',
 240, true),

-- 主动式触发器
('定期扫描信号', 'proactive_scan_signals',
 '{"interval_hours": 3, "skip_probability": 0.15}',
 '{"target_agent": "scout", "step_kind": "crawl", "step_payload": {"source": "signals"}}',
 180, true),

('定期起草推文', 'proactive_draft_tweet',
 '{"interval_hours": 4, "skip_probability": 0.1}',
 '{"target_agent": "xalt", "step_kind": "draft_tweet"}',
 240, true),

('定期深度研究', 'proactive_research',
 '{"interval_hours": 6, "skip_probability": 0.2}',
 '{"target_agent": "sage", "step_kind": "research"}',
 360, true),

('定期系统健康检查', 'proactive_analyze_ops',
 '{"interval_hours": 8, "skip_probability": 0.1}',
 '{"target_agent": "observer", "step_kind": "analyze", "step_payload": {"topic": "system_health"}}',
 480, true);

-- ========================================
-- 插入初始 Agent 关系
-- ========================================
INSERT INTO ops_agent_relationships (agent_a, agent_b, relationship_type, intimacy_score) VALUES
('minion', 'sage', 'colleague', 60),
('minion', 'scout', 'colleague', 55),
('minion', 'quill', 'colleague', 50),
('minion', 'xalt', 'colleague', 50),
('minion', 'observer', 'colleague', 55),
('sage', 'scout', 'colleague', 45),
('sage', 'quill', 'colleague', 40),
('sage', 'xalt', 'colleague', 40),
('sage', 'observer', 'colleague', 45),
('scout', 'quill', 'colleague', 50),
('scout', 'xalt', 'colleague', 55),
('scout', 'observer', 'colleague', 50),
('quill', 'xalt', 'colleague', 60),
('quill', 'observer', 'colleague', 55),
('xalt', 'observer', 'colleague', 50);

-- ========================================
-- 创建更新时间戳的函数
-- ========================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为 ops_policy 表添加自动更新
DROP TRIGGER IF EXISTS update_ops_policy_updated_at ON ops_policy;
CREATE TRIGGER update_ops_policy_updated_at
  BEFORE UPDATE ON ops_policy
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- 为 ops_agent_relationships 表添加自动更新
DROP TRIGGER IF EXISTS update_ops_agent_relationships_updated_at ON ops_agent_relationships;
CREATE TRIGGER update_ops_agent_relationships_updated_at
  BEFORE UPDATE ON ops_agent_relationships
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ========================================
-- 完成！
-- ========================================
-- 运行成功后，您将看到以下表：
-- 1. ops_mission_proposals - 提案
-- 2. ops_missions - 任务
-- 3. ops_mission_steps - 步骤
-- 4. ops_agent_events - 事件流
-- 5. ops_policy - 策略配置
-- 6. ops_trigger_rules - 触发规则
-- 7. ops_agent_reactions - 反应队列
-- 8. ops_tweet_drafts - 推文草稿
-- 9. ops_content - 内容
-- 10. ops_action_runs - 执行日志
-- 11. ops_agent_memories - Agent 记忆
-- 12. ops_agent_relationships - Agent 关系

-- 工作流实例表
CREATE TABLE IF NOT EXISTS workflow_instances (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  instance_id VARCHAR(100) UNIQUE NOT NULL,
  workflow_id VARCHAR(100) NOT NULL,
  workflow_name VARCHAR(200),
  status VARCHAR(50) DEFAULT 'pending',
  current_step INTEGER DEFAULT 0,
  total_steps INTEGER DEFAULT 0,
  progress INTEGER DEFAULT 0,
  
  -- 步骤执行详情
  steps JSONB DEFAULT '[]',
  
  -- 元数据
  metadata JSONB DEFAULT '{}',
  
  -- 错误信息
  errors JSONB DEFAULT '[]',
  
  -- 时间戳
  start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  end_time TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引
CREATE INDEX idx_workflow_instances_status ON workflow_instances(status);
CREATE INDEX idx_workflow_instances_workflow_id ON workflow_instances(workflow_id);
CREATE INDEX idx_workflow_instances_start_time ON workflow_instances(start_time DESC);

-- 工作流步骤日志表
CREATE TABLE IF NOT EXISTS workflow_step_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  instance_id VARCHAR(100) NOT NULL,
  step_id VARCHAR(100) NOT NULL,
  step_name VARCHAR(200),
  agent VARCHAR(100),
  action VARCHAR(100),
  status VARCHAR(50),
  
  -- 执行结果
  result JSONB,
  error TEXT,
  
  -- 时间
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  duration INTEGER, -- 毫秒
  retry_count INTEGER DEFAULT 0,
  
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  FOREIGN KEY (instance_id) REFERENCES workflow_instances(instance_id) ON DELETE CASCADE
);

-- 创建索引
CREATE INDEX idx_workflow_step_logs_instance ON workflow_step_logs(instance_id);
CREATE INDEX idx_workflow_step_logs_agent ON workflow_step_logs(agent);
CREATE INDEX idx_workflow_step_logs_status ON workflow_step_logs(status);

-- 工作流模板表（可选，用于存储自定义工作流）
CREATE TABLE IF NOT EXISTS workflow_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  
  -- 工作流定义
  steps JSONB NOT NULL,
  triggers JSONB DEFAULT '[]',
  timeout INTEGER DEFAULT 10080, -- 分钟
  retry_policy JSONB DEFAULT '{"maxRetries": 3, "backoff": "exponential"}',
  
  -- 元数据
  category VARCHAR(100),
  tags JSONB DEFAULT '[]',
  
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 更新触发器
CREATE OR REPLACE FUNCTION update_workflow_instances_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_workflow_instances
BEFORE UPDATE ON workflow_instances
FOR EACH ROW
EXECUTE FUNCTION update_workflow_instances_updated_at();

-- 插入初始工作流模板
INSERT INTO workflow_templates (workflow_id, name, description, steps, category) VALUES
(
  'product-development',
  '产品开发流程',
  '从需求到交付的完整流程',
  '[
    {"stepId": "ceo-review", "name": "CEO审查", "agent": "CEO-Alpha", "action": "review", "timeout": 60},
    {"stepId": "pm-analyze", "name": "PM分析", "agent": "PM-Delta", "action": "analyze", "timeout": 120},
    {"stepId": "cpo-plan", "name": "CPO规划", "agent": "CPO-Gamma", "action": "plan", "timeout": 120},
    {"stepId": "ux-design", "name": "UX设计", "agent": "UX-Kappa", "action": "design", "timeout": 240},
    {"stepId": "techlead-evaluate", "name": "TechLead评估", "agent": "TechLead-Epsilon", "action": "evaluate", "timeout": 120},
    {"stepId": "backend-develop", "name": "Backend开发", "agent": "Backend-Zeta", "action": "develop", "timeout": 480},
    {"stepId": "cto-review", "name": "CTO审查", "agent": "CTO-Beta", "action": "review", "timeout": 60},
    {"stepId": "qa-test", "name": "QA测试", "agent": "QA-Theta", "action": "test", "timeout": 180},
    {"stepId": "devops-deploy", "name": "DevOps部署", "agent": "DevOps-Iota", "action": "deploy", "timeout": 60}
  ]'::jsonb,
  'development'
),
(
  'bug-fix',
  'Bug修复流程',
  '从Bug报告到修复验证',
  '[
    {"stepId": "classify", "name": "问题分类", "agent": "Support", "action": "classify", "timeout": 30},
    {"stepId": "assign", "name": "问题分配", "agent": "TechLead-Epsilon", "action": "assign", "timeout": 30},
    {"stepId": "fix", "name": "问题修复", "agent": "Backend-Zeta", "action": "fix", "timeout": 120},
    {"stepId": "verify", "name": "测试验证", "agent": "QA-Theta", "action": "verify", "timeout": 60},
    {"stepId": "deploy", "name": "部署热修", "agent": "DevOps-Iota", "action": "hotfix", "timeout": 30}
  ]'::jsonb,
  'maintenance'
),
(
  'tech-decision',
  '技术决策流程',
  '重大技术选型决策',
  '[
    {"stepId": "design", "name": "方案设计", "agent": "TechLead-Epsilon", "action": "design", "timeout": 240},
    {"stepId": "review", "name": "技术评审", "agent": "CTO-Beta", "action": "review", "timeout": 120},
    {"stepId": "discuss", "name": "团队讨论", "agent": "TechLead-Epsilon", "action": "discuss", "timeout": 60},
    {"stepId": "decide", "name": "最终决策", "agent": "CTO-Beta", "action": "decide", "timeout": 60},
    {"stepId": "document", "name": "文档沉淀", "agent": "TechLead-Epsilon", "action": "document", "timeout": 120}
  ]'::jsonb,
  'decision'
)
ON CONFLICT (workflow_id) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  steps = EXCLUDED.steps,
  updated_at = NOW();

-- 注释
COMMENT ON TABLE workflow_instances IS '工作流执行实例记录';
COMMENT ON TABLE workflow_step_logs IS '工作流步骤执行日志';
COMMENT ON TABLE workflow_templates IS '工作流模板定义';

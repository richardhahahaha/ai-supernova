-- 🔧 工作流持久化表 - 完整版
-- 请在Supabase SQL编辑器中执行此脚本
-- 访问: https://supabase.com/dashboard/project/uoylqilgbwoufdmwmsar/sql

-- 1. 删除旧表（如果存在）
DROP TABLE IF EXISTS workflow_step_logs CASCADE;
DROP TABLE IF EXISTS workflow_instances CASCADE;
DROP TABLE IF EXISTS workflow_templates CASCADE;

-- 2. 创建工作流实例表
CREATE TABLE workflow_instances (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  instance_id VARCHAR(100) UNIQUE NOT NULL,
  workflow_id VARCHAR(100) NOT NULL,
  workflow_name VARCHAR(200),
  status VARCHAR(50) DEFAULT 'pending',
  current_step INTEGER DEFAULT 0,
  total_steps INTEGER DEFAULT 0,
  progress INTEGER DEFAULT 0,
  steps JSONB DEFAULT '[]'::jsonb,
  metadata JSONB DEFAULT '{}'::jsonb,
  errors JSONB DEFAULT '[]'::jsonb,
  start_time TIMESTAMPTZ DEFAULT NOW(),
  end_time TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 创建步骤日志表
CREATE TABLE workflow_step_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  instance_id VARCHAR(100) NOT NULL,
  step_id VARCHAR(100) NOT NULL,
  step_name VARCHAR(200),
  agent VARCHAR(100),
  action VARCHAR(100),
  status VARCHAR(50),
  result JSONB,
  error TEXT,
  start_time TIMESTAMPTZ,
  end_time TIMESTAMPTZ,
  duration INTEGER,
  retry_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. 创建工作流模板表
CREATE TABLE workflow_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id VARCHAR(100) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  steps JSONB NOT NULL,
  triggers JSONB DEFAULT '[]'::jsonb,
  timeout INTEGER DEFAULT 10080,
  retry_policy JSONB DEFAULT '{"maxRetries": 3, "backoff": "exponential"}'::jsonb,
  category VARCHAR(100),
  tags JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. 创建索引
CREATE INDEX idx_workflow_instances_status ON workflow_instances(status);
CREATE INDEX idx_workflow_instances_workflow_id ON workflow_instances(workflow_id);
CREATE INDEX idx_workflow_step_logs_instance ON workflow_step_logs(instance_id);

-- 6. 插入默认模板
INSERT INTO workflow_templates (workflow_id, name, description, steps, category) VALUES
('product-development', '产品开发流程', '从需求到交付的完整流程', 
 '[{"stepId":"ceo-review","name":"CEO审查","agent":"CEO-Alpha","action":"review","timeout":60},
   {"stepId":"pm-analyze","name":"PM分析","agent":"PM-Delta","action":"analyze","timeout":120},
   {"stepId":"cpo-plan","name":"CPO规划","agent":"CPO-Gamma","action":"plan","timeout":120},
   {"stepId":"ux-design","name":"UX设计","agent":"UX-Kappa","action":"design","timeout":240},
   {"stepId":"techlead-evaluate","name":"TechLead评估","agent":"TechLead-Epsilon","action":"evaluate","timeout":120},
   {"stepId":"backend-develop","name":"Backend开发","agent":"Backend-Zeta","action":"develop","timeout":480},
   {"stepId":"cto-review","name":"CTO审查","agent":"CTO-Beta","action":"review","timeout":60},
   {"stepId":"qa-test","name":"QA测试","agent":"QA-Theta","action":"test","timeout":180},
   {"stepId":"devops-deploy","name":"DevOps部署","agent":"DevOps-Iota","action":"deploy","timeout":60}]'::jsonb, 
 'development'),
('bug-fix', 'Bug修复流程', '从Bug报告到修复验证',
 '[{"stepId":"classify","name":"问题分类","agent":"Support","action":"classify","timeout":30},
   {"stepId":"assign","name":"问题分配","agent":"TechLead-Epsilon","action":"assign","timeout":30},
   {"stepId":"fix","name":"问题修复","agent":"Backend-Zeta","action":"fix","timeout":120},
   {"stepId":"verify","name":"测试验证","agent":"QA-Theta","action":"verify","timeout":60},
   {"stepId":"deploy","name":"部署热修","agent":"DevOps-Iota","action":"hotfix","timeout":30}]'::jsonb, 
 'maintenance'),
('tech-decision', '技术决策流程', '重大技术选型决策',
 '[{"stepId":"design","name":"方案设计","agent":"TechLead-Epsilon","action":"design","timeout":240},
   {"stepId":"review","name":"技术评审","agent":"CTO-Beta","action":"review","timeout":120},
   {"stepId":"discuss","name":"团队讨论","agent":"TechLead-Epsilon","action":"discuss","timeout":60},
   {"stepId":"decide","name":"最终决策","agent":"CTO-Beta","action":"decide","timeout":60},
   {"stepId":"document","name":"文档沉淀","agent":"TechLead-Epsilon","action":"document","timeout":120}]'::jsonb, 
 'decision');

-- 7. 添加外键约束（在表创建后添加）
ALTER TABLE workflow_step_logs 
ADD CONSTRAINT fk_workflow_step_logs_instance 
FOREIGN KEY (instance_id) REFERENCES workflow_instances(instance_id) ON DELETE CASCADE;

-- ✅ 完成！现在刷新Schema Cache:
-- 访问: https://supabase.com/dashboard/project/uoylqilgbwoufdmwmsar/settings/api
-- 点击 "Reload Schema" 按钮

-- 或者等待5-10分钟自动刷新

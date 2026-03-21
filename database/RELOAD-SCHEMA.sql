-- Supabase Schema Cache 刷新和表重建
-- 请在 SQL Editor 中执行：https://supabase.com/dashboard/project/uoylqilgbwoufdmwmsar/sql/new

-- 步骤1：刷新 Schema Cache（如果支持）
NOTIFY pgrst, 'reload schema';

-- 步骤2：如果上面报错，执行下面的完整重建
-- 删除旧表
DROP TABLE IF EXISTS workflow_step_logs CASCADE;
DROP TABLE IF EXISTS workflow_instances CASCADE;
DROP TABLE IF EXISTS workflow_templates CASCADE;

-- 重新创建表（完整版本）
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

-- 创建索引
CREATE INDEX idx_workflow_instances_status ON workflow_instances(status);
CREATE INDEX idx_workflow_instances_workflow_id ON workflow_instances(workflow_id);
CREATE INDEX idx_workflow_step_logs_instance ON workflow_step_logs(instance_id);

-- 插入模板
INSERT INTO workflow_templates (workflow_id, name, description, steps, category) VALUES
('product-development', '产品开发流程', '从需求到交付', '[]'::jsonb, 'development'),
('bug-fix', 'Bug修复流程', '从Bug到修复', '[]'::jsonb, 'maintenance'),
('tech-decision', '技术决策流程', '技术选型', '[]'::jsonb, 'decision');

-- 验证
SELECT 'Tables created successfully!' as status;
SELECT COUNT(*) as template_count FROM workflow_templates;

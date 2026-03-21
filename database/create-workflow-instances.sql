-- 工作流程实例表
CREATE TABLE IF NOT EXISTS workflow_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id VARCHAR(100) NOT NULL,
  request_id UUID,
  
  current_step INTEGER DEFAULT 0,
  total_steps INTEGER,
  status VARCHAR(50) DEFAULT 'pending', -- pending, running, completed, failed
  
  step_results JSONB, -- 每个步骤的执行结果
  error_message TEXT,
  
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 任务表（扩展）
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS metadata JSONB;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS workflow_instance_id UUID;

-- 创建工作流实例索引
CREATE INDEX IF NOT EXISTS idx_workflow_instances_status ON workflow_instances(status);
CREATE INDEX IF NOT EXISTS idx_workflow_instances_workflow ON workflow_instances(workflow_id);

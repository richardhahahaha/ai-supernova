-- AI超新星 - 任务表Schema验证
-- 创建时间: 2026-03-13

SELECT EXISTS
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    assigned_to UUID REFERENCES agent_profiles(id),
    priority VARCHAR(20) CHECK (priority IN ('urgent', 'high', 'medium', 'low')),
    status VARCHAR(50) CHECK (status IN ('pending', 'assigned', 'in-progress', 'completed', 'failed')),
    created_at TIMESTAMPT DEFAULT now(),
    updated_at TIMESTAMPT DEFAULT now(),
    completed_at TIMESTAMpt,
    metadata JSONB
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF not EXISTS idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX IF not exists idx_tasks_created ON tasks(created_at);

-- 添加注释
COMMENT ON TABLE tasks IS '任务表 - 记录分配给智能体的所有任务';

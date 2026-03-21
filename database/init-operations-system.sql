-- AI超新星 - 公司运营系统数据库初始化脚本
-- 在 Supabase SQL Editor 中运行此脚本
-- 版本：2.0 (运营系统)
-- 日期：2026-03-11

-- ========================================
-- 1. 任务表 (tasks) - 如果不存在则创建
-- ========================================
CREATE TABLE IF NOT EXISTS tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID,
  priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('urgent', 'high', 'medium', 'low')),
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'in-progress', 'completed', 'failed', 'waiting')),
  due_date TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  metadata JSONB,
  workflow_instance_id UUID
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_assigned ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_created ON tasks(created_at DESC);

-- 添加注释
COMMENT ON TABLE tasks IS '任务表 - 记录分配给智能体的所有任务';
COMMENT ON COLUMN tasks.status IS '任务状态: pending-待分配, assigned-已分配, in-progress-进行中, completed-已完成, failed-失败, waiting-等待前置任务';
COMMENT ON COLUMN tasks.metadata IS '任务元数据，包含类型、工作流信息等';

-- ========================================
-- 2. 客户需求表 (customer_requests)
-- ========================================
CREATE TABLE IF NOT EXISTS customer_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  
  -- 客户信息
  client_name VARCHAR(100) DEFAULT '匿名客户',
  client_email VARCHAR(255),
  client_phone VARCHAR(50),
  company_name VARCHAR(255),
  
  -- 需求分类
  category VARCHAR(50) DEFAULT 'web-application' CHECK (category IN ('web-application', 'mobile-app', 'api', 'automation', 'consulting')),
  priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('urgent', 'high', 'medium', 'low')),
  
  -- 商务信息
  budget DECIMAL(10, 2) DEFAULT 0,
  deadline TIMESTAMPTZ,
  
  -- 状态管理
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'approved', 'in-progress', 'completed', 'rejected')),
  
  -- 评估信息
  estimated_hours DECIMAL(10, 2),
  estimated_cost DECIMAL(10, 2),
  complexity_score INTEGER CHECK (complexity_score >= 1 AND complexity_score <= 10),
  
  -- 执行信息
  assigned_team JSONB,
  project_id UUID,
  
  -- 备注
  notes TEXT,
  internal_notes TEXT,
  
  -- 时间戳
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  reviewed_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_requests_status ON customer_requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_priority ON customer_requests(priority);
CREATE INDEX IF NOT EXISTS idx_requests_created ON customer_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_requests_category ON customer_requests(category);

-- 添加注释
COMMENT ON TABLE customer_requests IS '客户需求表 - 记录所有客户提交的软件开发需求';
COMMENT ON COLUMN customer_requests.status IS '需求状态: pending-待审查, reviewing-审查中, approved-已批准, in-progress-进行中, completed-已完成, rejected-已拒绝';
COMMENT ON COLUMN customer_requests.category IS '需求分类: web-application-Web应用, mobile-app-移动应用, api-API开发, automation-自动化工具, consulting-技术咨询';
COMMENT ON COLUMN customer_requests.complexity_score IS '复杂度评分：1-10分，1最简单，10最复杂';

-- ========================================
-- 3. 工作流实例表 (workflow_instances)
-- ========================================
CREATE TABLE IF NOT EXISTS workflow_instances (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_id VARCHAR(100) NOT NULL,
  request_id UUID REFERENCES customer_requests(id) ON DELETE CASCADE,
  
  current_step INTEGER DEFAULT 0,
  total_steps INTEGER,
  status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed', 'paused')),
  
  step_results JSONB,
  error_message TEXT,
  
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_workflow_instances_status ON workflow_instances(status);
CREATE INDEX IF NOT EXISTS idx_workflow_instances_workflow ON workflow_instances(workflow_id);
CREATE INDEX IF NOT EXISTS idx_workflow_instances_request ON workflow_instances(request_id);

-- 添加注释
COMMENT ON TABLE workflow_instances IS '工作流实例表 - 记录工作流的执行实例';
COMMENT ON COLUMN workflow_instances.step_results IS '每个步骤的执行结果，格式为 [{step_index, status, result, completed_at}]';

-- ========================================
-- 4. 插入示例数据
-- ========================================

-- 示例客户需求
INSERT INTO customer_requests (title, description, client_name, client_email, category, priority, budget, deadline, status) VALUES
('电商平台开发', 
 '开发一个类似淘宝的电商平台，支持商品展示、购物车、在线支付、订单管理等功能。需要PC端和移动端。技术栈偏好：React + Node.js + PostgreSQL', 
 '张总', 
 'zhang@company.com', 
 'web-application', 
 'high', 
 50000, 
 '2026-04-30',
 'pending'),

('企业管理系统', 
 '开发一个包含人事管理、财务管理、项目管理的企业内部管理系统。需要权限管理和数据报表。', 
 '李经理', 
 'li@enterprise.cn', 
 'web-application', 
 'medium', 
 30000, 
 '2026-05-15',
 'pending'),

('微信小程序', 
 '开发一个餐饮点餐小程序，支持菜单展示、在线点餐、支付、订单跟踪等功能。', 
 '王老板', 
 'wang@restaurant.com', 
 'mobile-app', 
 'medium', 
 15000, 
 '2026-04-20',
 'pending');

-- 示例任务（分配给CEO审查需求）
INSERT INTO tasks (title, description, assigned_to, priority, status, metadata)
SELECT 
  '审查新需求：电商平台开发',
  '客户提交了新需求，请进行初步评估。

需求ID: (自动生成)
客户: 张总
预算: ¥50,000
截止日期: 2026-04-30

描述:
开发一个类似淘宝的电商平台，支持商品展示、购物车、在线支付、订单管理等功能。需要PC端和移动端。技术栈偏好：React + Node.js + PostgreSQL',
  id,
  'high',
  'pending',
  '{"type": "request_review", "request_id": "' || (SELECT id FROM customer_requests WHERE title = '电商平台开发') || '"}'::jsonb
FROM agent_profiles
WHERE role_id = 'ceo' AND status = 'online'
LIMIT 1;

-- ========================================
-- 5. 验证创建结果
-- ========================================

-- 查看表结构
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name IN ('tasks', 'customer_requests', 'workflow_instances')
ORDER BY table_name, ordinal_position;

-- 查看示例数据
SELECT title, client_name, status, budget FROM customer_requests;
SELECT title, status, assigned_to FROM tasks;

-- ========================================
-- 完成！
-- ========================================

-- 提示信息
DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE '数据库初始化完成！';
  RAISE NOTICE '========================================';
  RAISE NOTICE '创建的表:';
  RAISE NOTICE '  - tasks (任务表)';
  RAISE NOTICE '  - customer_requests (客户需求表)';
  RAISE NOTICE '  - workflow_instances (工作流实例表)';
  RAISE NOTICE '';
  RAISE NOTICE '示例数据:';
  RAISE NOTICE '  - 3个客户需求';
  RAISE NOTICE '  - 1个审查任务（分配给CEO）';
  RAISE NOTICE '';
  RAISE NOTICE '访问: http://8.152.99.22:3101/company/submit';
  RAISE NOTICE '========================================';
END $$;

-- AI超新星 - 客户需求表
CREATE TABLE IF NOT EXISTS customer_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  client_name VARCHAR(100) DEFAULT '匿名客户',
  client_email VARCHAR(255),
  client_phone VARCHAR(50),
  company_name VARCHAR(255),
  
  -- 需求分类
  category VARCHAR(50) DEFAULT 'web-application', -- web-application, mobile-app, api, automation, consulting
  priority VARCHAR(20) DEFAULT 'medium', -- urgent, high, medium, low
  
  -- 商务信息
  budget DECIMAL(10, 2) DEFAULT 0,
  deadline TIMESTAMP WITH TIME ZONE,
  
  -- 状态管理
  status VARCHAR(50) DEFAULT 'pending', -- pending, reviewing, approved, in-progress, completed, rejected
  
  -- 评估信息
  estimated_hours DECIMAL(10, 2),
  estimated_cost DECIMAL(10, 2),
  complexity_score INTEGER, -- 1-10
  
  -- 执行信息
  assigned_team JSONB, -- 分配的团队成员
  project_id UUID,
  
  -- 备注
  notes TEXT,
  internal_notes TEXT,
  
  -- 时间戳
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  reviewed_at TIMESTAMP WITH TIME ZONE,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_requests_status ON customer_requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_priority ON customer_requests(priority);
CREATE INDEX IF NOT EXISTS idx_requests_created ON customer_requests(created_at DESC);

-- 注释
COMMENT ON TABLE customer_requests IS '客户需求表 - 记录所有客户提交的软件开发需求';
COMMENT ON COLUMN customer_requests.status IS '需求状态: pending-待审查, reviewing-审查中, approved-已批准, in-progress-进行中, completed-已完成, rejected-已拒绝';
COMMENT ON COLUMN customer_requests.category IS '需求分类: web-application, mobile-app, api, automation, consulting';

-- 插入示例数据
INSERT INTO customer_requests (title, description, client_name, client_email, category, priority, budget, deadline) VALUES
('电商平台开发', '开发一个类似淘宝的电商平台，支持商品展示、购物车、在线支付、订单管理等功能。需要PC端和移动端。', '张总', 'zhang@company.com', 'web-application', 'high', 50000, '2026-04-30'),
('企业管理系统', '开发一个包含人事管理、财务管理、项目管理的企业内部管理系统。需要权限管理和数据报表。', '李经理', 'li@enterprise.cn', 'web-application', 'medium', 30000, '2026-05-15'),
('微信小程序', '开发一个餐饮点餐小程序，支持菜单展示、在线点餐、支付、订单跟踪等功能。', '王老板', 'wang@restaurant.com', 'mobile-app', 'medium', 15000, '2026-04-20');

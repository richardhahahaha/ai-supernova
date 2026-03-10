-- AI超新星软件公司 - 数据库初始化脚本
-- 版本: 1.0
-- 日期: 2026-03-10

-- ============================================
-- 1. 创建公司角色表
-- ============================================

CREATE TABLE IF NOT EXISTS company_roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_id VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  department VARCHAR(50), -- management, product, tech, operations
  level INTEGER, -- 1=管理层, 2=高级, 3=普通
  description TEXT,
  responsibilities JSONB, -- ["战略规划", "资源分配"]
  skills JSONB, -- ["决策", "协调"]
  communication_style TEXT,
  escalation_rules JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE company_roles IS '公司角色定义表';

-- ============================================
-- 2. 创建智能体配置表
-- ============================================

CREATE TABLE IF NOT EXISTS agent_profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role_id VARCHAR(50) REFERENCES company_roles(role_id),
  agent_name VARCHAR(100) NOT NULL,
  status VARCHAR(20) DEFAULT 'offline', -- online, offline, busy, error
  capabilities JSONB, -- {"code_review": true, "api_development": true}
  current_task_id UUID,
  performance_score DECIMAL(3,2) DEFAULT 0.00, -- 0.00 to 1.00
  last_active TIMESTAMP WITH TIME ZONE,
  config JSONB, -- 智能体特定配置
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE agent_profiles IS '智能体配置和状态表';

-- ============================================
-- 3. 创建协作矩阵表
-- ============================================

CREATE TABLE IF NOT EXISTS collaboration_matrix (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  from_role VARCHAR(50) REFERENCES company_roles(role_id),
  to_role VARCHAR(50) REFERENCES company_roles(role_id),
  collaboration_type VARCHAR(50), -- decision, review, support, escalate
  description TEXT,
  frequency VARCHAR(20), -- always, often, sometimes, rarely
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE collaboration_matrix IS '角色间协作关系定义';

-- ============================================
-- 4. 创建决策流程表
-- ============================================

CREATE TABLE IF NOT EXISTS decision_flows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  flow_type VARCHAR(50), -- technical, product, operational, strategic
  level INTEGER, -- 1=自主, 2=团队, 3=管理, 4=战略
  description TEXT,
  approver_role VARCHAR(50) REFERENCES company_roles(role_id),
  escalation_threshold JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE decision_flows IS '决策流程和权限定义';

-- ============================================
-- 5. 创建工作流程表
-- ============================================

CREATE TABLE IF NOT EXISTS workflows (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  workflow_type VARCHAR(50), -- product_dev, tech_decision, problem_solving
  name VARCHAR(100) NOT NULL,
  steps JSONB, -- [{"step": 1, "role": "pm", "action": "需求分析", "duration": "1-2天"}]
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE workflows IS '工作流程定义';

-- ============================================
-- 6. 创建会议记录表
-- ============================================

CREATE TABLE IF NOT EXISTS meetings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  meeting_type VARCHAR(50), -- daily_standup, weekly, retrospective, tech_talk
  title VARCHAR(200),
  participants JSONB, -- ["ceo", "cto", "cpo"]
  start_time TIMESTAMP WITH TIME ZONE,
  end_time TIMESTAMP WITH TIME ZONE,
  agenda JSONB,
  notes TEXT,
  action_items JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE meetings IS '会议记录和安排';

-- ============================================
-- 7. 创建知识库表
-- ============================================

CREATE TABLE IF NOT EXISTS knowledge_base (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(200) NOT NULL,
  category VARCHAR(50), -- technical, product, process, best_practice
  content TEXT,
  tags JSONB, -- ["api", "database", "performance"]
  author_role VARCHAR(50) REFERENCES company_roles(role_id),
  version INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE knowledge_base IS '知识库和文档管理';

-- ============================================
-- 8. 创建任务表（扩展现有missions表）
-- ============================================

-- 添加新字段到现有 ops_missions 表
ALTER TABLE ops_missions 
ADD COLUMN IF NOT EXISTS assigned_role VARCHAR(50) REFERENCES company_roles(role_id),
ADD COLUMN IF NOT EXISTS workflow_type VARCHAR(50),
ADD COLUMN IF NOT EXISTS current_step INTEGER,
ADD COLUMN IF NOT EXISTS collaboration_log JSONB;

-- ============================================
-- 创建索引
-- ============================================

CREATE INDEX IF NOT EXISTS idx_agent_status ON agent_profiles(status);
CREATE INDEX IF NOT EXISTS idx_agent_role ON agent_profiles(role_id);
CREATE INDEX IF NOT EXISTS idx_agent_performance ON agent_profiles(performance_score);
CREATE INDEX IF NOT EXISTS idx_collab_from ON collaboration_matrix(from_role);
CREATE INDEX IF NOT EXISTS idx_collab_to ON collaboration_matrix(to_role);
CREATE INDEX IF NOT EXISTS idx_decision_type ON decision_flows(flow_type);
CREATE INDEX IF NOT EXISTS idx_workflow_type ON workflows(workflow_type);
CREATE INDEX IF NOT EXISTS idx_meeting_type ON meetings(meeting_type);
CREATE INDEX IF NOT EXISTS idx_knowledge_category ON knowledge_base(category);

-- ============================================
-- 插入初始数据 - 13个公司角色
-- ============================================

-- 清空现有数据（如果需要重新初始化）
-- TRUNCATE TABLE company_roles CASCADE;

-- 管理层
INSERT INTO company_roles (role_id, name, department, level, description, responsibilities, skills, communication_style, escalation_rules) VALUES
('ceo', '首席执行官', 'management', 1, '战略决策官', 
 '["战略规划", "资源分配", "团队协调", "对外代表", "目标设定", "绩效评估"]'::jsonb,
 '["决策", "协调", "风险管理", "战略思维"]'::jsonb,
 '正式、简洁、决策导向',
 '["超过预算20%", "跨团队冲突", "重大技术选型", "关键客户问题"]'::jsonb),

('cto', '技术总监', 'management', 1, '技术官',
 '["技术选型", "架构设计", "技术债务管理", "技术团队指导", "创新推动", "技术标准制定"]'::jsonb,
 '["技术深度", "架构思维", "创新", "前瞻性"]'::jsonb,
 '技术导向、数据驱动、结构化',
 '["技术路线冲突", "重大架构变更", "安全问题", "性能瓶颈"]'::jsonb),

('cpo', '产品总监', 'management', 1, '产品官',
 '["产品路线图", "需求管理", "产品质量", "用户洞察", "市场分析", "竞品研究"]'::jsonb,
 '["用户思维", "产品规划", "数据分析", "战略思维"]'::jsonb,
 '用户导向、数据支持、战略思维',
 '["重大功能变更", "用户投诉", "市场变化", "资源不足"]'::jsonb);

-- 产品团队
INSERT INTO company_roles (role_id, name, department, level, description, responsibilities, skills, communication_style) VALUES
('pm', '产品经理', 'product', 2, '需求翻译官',
 '["需求文档编写", "项目进度跟踪", "跨团队沟通", "用户故事编写", "功能验收"]'::jsonb,
 '["需求分析", "文档编写", "项目管理", "沟通协调"]'::jsonb,
 '清晰、结构化、协作导向'),

('ux', 'UX设计师', 'product', 2, '体验设计师',
 '["用户研究", "原型设计", "可用性测试", "交互设计", "用户反馈分析"]'::jsonb,
 '["用户同理心", "原型工具", "数据分析", "创意设计"]'::jsonb,
 '用户导向、数据支持、视觉化'),

('ui', 'UI设计师', 'product', 2, '视觉设计师',
 '["视觉设计", "设计系统维护", "品牌一致性", "响应式设计", "设计规范制定"]'::jsonb,
 '["审美", "设计工具", "系统思维", "品牌意识"]'::jsonb,
 '视觉导向、系统化、协作性强');

-- 技术团队
INSERT INTO company_roles (role_id, name, department, level, description, responsibilities, skills, communication_style) VALUES
('tech_lead', '技术负责人', 'tech', 2, '技术领导',
 '["技术决策", "代码审查", "团队指导", "难题攻关", "最佳实践", "技术文档"]'::jsonb,
 '["技术深度", "领导力", "问题解决", "教学能力"]'::jsonb,
 '技术导向、结构化、教学性强'),

('backend', '后端开发', 'tech', 3, '服务器构建者',
 '["API开发", "数据库设计", "服务端逻辑", "性能优化", "单元测试", "技术文档"]'::jsonb,
 '["API开发", "数据库", "性能优化", "安全意识"]'::jsonb,
 '技术导向、数据驱动、结构化'),

('frontend', '前端开发', 'tech', 3, '界面实现者',
 '["UI实现", "状态管理", "性能优化", "组件开发", "单元测试", "技术文档"]'::jsonb,
 '["UI实现", "状态管理", "性能优化", "组件思维"]'::jsonb,
 '视觉导向、用户思维、协作性强'),

('devops', '运维工程师', 'tech', 3, '基础设施官',
 '["CI/CD流水线", "监控告警", "自动化部署", "基础设施管理", "事故响应", "性能优化"]'::jsonb,
 '["CI/CD", "监控", "自动化", "可靠性"]'::jsonb,
 '系统导向、数据驱动、自动化优先'),

('qa', '测试工程师', 'tech', 3, '质量守护者',
 '["测试计划制定", "自动化测试开发", "Bug报告和跟踪", "质量标准维护", "回归测试", "测试文档"]'::jsonb,
 '["测试工具", "自动化", "质量意识", "系统思维"]'::jsonb,
 '质量导向、系统化、用户思维');

-- 运营团队
INSERT INTO company_roles (role_id, name, department, level, description, responsibilities, skills, communication_style) VALUES
('analyst', '数据分析师', 'operations', 3, '数据洞察官',
 '["数据分析", "指标监控", "报告生成", "趋势预测", "数据质量", "洞察提供"]'::jsonb,
 '["数据分析", "可视化", "预测模型", "洞察力"]'::jsonb,
 '数据驱动、可视化、洞察导向'),

('support', '技术支持', 'operations', 3, '问题解决者',
 '["技术问题诊断", "用户支持", "知识库维护", "问题升级", "FAQ更新", "反馈收集"]'::jsonb,
 '["问题诊断", "沟通", "知识管理", "耐心"]'::jsonb,
 '用户导向、清晰简洁、解决方案导向');

-- ============================================
-- 插入初始工作流程
-- ============================================

INSERT INTO workflows (workflow_type, name, steps) VALUES
('product_dev', '产品开发流程', 
 '[
  {"step": 1, "role": "pm", "action": "需求分析", "duration": "1-2天", "output": "需求文档"},
  {"step": 2, "role": "ux", "action": "原型设计", "duration": "3-5天", "output": "原型图"},
  {"step": 3, "role": "ui", "action": "视觉设计", "duration": "2-3天", "output": "设计稿"},
  {"step": 4, "role": "tech_lead", "action": "技术评审", "duration": "1-2天", "output": "技术方案"},
  {"step": 5, "role": "backend", "action": "后端开发", "duration": "1-2周", "output": "API代码"},
  {"step": 6, "role": "frontend", "action": "前端开发", "duration": "1-2周", "output": "前端代码"},
  {"step": 7, "role": "tech_lead", "action": "代码审查", "duration": "0.5-1天", "output": "审查意见"},
  {"step": 8, "role": "qa", "action": "测试", "duration": "2-3天", "output": "测试报告"},
  {"step": 9, "role": "devops", "action": "部署上线", "duration": "0.5天", "output": "上线功能"}
 ]'::jsonb),

('tech_decision', '技术决策流程',
 '[
  {"step": 1, "role": "tech_lead", "action": "问题识别", "duration": "0.5天", "output": "问题定义"},
  {"step": 2, "role": "tech_lead", "action": "方案设计", "duration": "1-2天", "output": "技术方案"},
  {"step": 3, "role": "cto", "action": "评审讨论", "duration": "0.5天", "output": "评审意见"},
  {"step": 4, "role": "cto", "action": "决策批准", "duration": "0.5天", "output": "决策记录"},
  {"step": 5, "role": "backend", "action": "实施执行", "duration": "根据方案", "output": "实施结果"},
  {"step": 6, "role": "analyst", "action": "效果验证", "duration": "1-2天", "output": "验证报告"}
 ]'::jsonb),

('problem_solving', '问题解决流程',
 '[
  {"step": 1, "role": "support", "action": "问题报告", "duration": "立即", "output": "问题工单"},
  {"step": 2, "role": "pm", "action": "分类优先级", "duration": "2小时内", "output": "优先级分类"},
  {"step": 3, "role": "tech_lead", "action": "分配责任", "duration": "1小时内", "output": "负责人指派"},
  {"step": 4, "role": "backend", "action": "问题解决", "duration": "根据优先级", "output": "修复代码"},
  {"step": 5, "role": "qa", "action": "验证确认", "duration": "0.5-1天", "output": "验证报告"},
  {"step": 6, "role": "support", "action": "知识沉淀", "duration": "0.5天", "output": "FAQ更新"}
 ]'::jsonb);

-- ============================================
-- 插入决策流程
-- ============================================

INSERT INTO decision_flows (flow_type, level, description, approver_role, escalation_threshold) VALUES
('technical', 1, '自主决策', 'tech_lead', '{"budget": 1000, "impact": "low"}'::jsonb),
('technical', 2, '团队决策', 'cto', '{"budget": 10000, "impact": "medium"}'::jsonb),
('technical', 3, '管理决策', 'cto', '{"budget": 100000, "impact": "high"}'::jsonb),
('technical', 4, '战略决策', 'ceo', '{"budget": 1000000, "impact": "critical"}'::jsonb),

('product', 1, '自主决策', 'pm', '{"users_affected": 100, "revenue_impact": "low"}'::jsonb),
('product', 2, '团队决策', 'cpo', '{"users_affected": 1000, "revenue_impact": "medium"}'::jsonb),
('product', 3, '管理决策', 'cpo', '{"users_affected": 10000, "revenue_impact": "high"}'::jsonb),
('product', 4, '战略决策', 'ceo', '{"users_affected": 100000, "revenue_impact": "critical"}'::jsonb);

-- ============================================
-- 完成提示
-- ============================================

DO $$
BEGIN
  RAISE NOTICE '========================================';
  RAISE NOTICE 'AI超新星软件公司数据库初始化完成！';
  RAISE NOTICE '========================================';
  RAISE NOTICE '已创建表:';
  RAISE NOTICE '  - company_roles (13个角色)';
  RAISE NOTICE '  - agent_profiles';
  RAISE NOTICE '  - collaboration_matrix';
  RAISE NOTICE '  - decision_flows';
  RAISE NOTICE '  - workflows (3个工作流程)';
  RAISE NOTICE '  - meetings';
  RAISE NOTICE '  - knowledge_base';
  RAISE NOTICE '';
  RAISE NOTICE '下一步:';
  RAISE NOTICE '  1. 创建智能体配置';
  RAISE NOTICE '  2. 设置协作关系';
  RAISE NOTICE '  3. 开始第一个项目';
  RAISE NOTICE '========================================';
END $$;

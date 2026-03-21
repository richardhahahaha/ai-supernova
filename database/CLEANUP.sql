-- AI超新星 - 清理测试数据
-- 执行前：包含测试任务、需求、工作流实例
-- 执行后：全新干净的AI超新星系统

-- 1. 清理任务表
DELETE FROM tasks WHERE id IS NOT NULL;

-- 2. 清理客户需求表
DELETE FROM customer_requests WHERE id IS NOT NULL;

-- 3. 清理工作流实例表
DELETE FROM workflow_instances WHERE id IS NOT NULL;

-- 4. 清理工作流步骤日志
DELETE FROM workflow_step_logs WHERE id IS NOT NULL;

-- 5. 验证清理结果
SELECT 'tasks' as table_name, COUNT(*) as count FROM tasks
UNION ALL
SELECT 'customer_requests', COUNT(*) FROM customer_requests
UNION ALL
SELECT 'workflow_instances', COUNT(*) FROM workflow_instances
UNION ALL
SELECT 'workflow_step_logs', COUNT(*) FROM workflow_step_logs;

-- ✅ 清理完成！
-- 保留的表：agents, company_roles, workflow_templates（核心配置）

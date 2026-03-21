-- AI超新星 - 清理SQL
-- 获取所有表名并清理测试数据

-- 清理任务
DELETE FROM tasks;
DELETE FROM customer_requests;
DELETE FROM workflow_instances;
DELETE FROM workflow_step_logs;

-- 验证
SELECT '清理完成！' as status;

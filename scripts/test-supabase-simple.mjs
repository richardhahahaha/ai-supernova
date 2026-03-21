// 简单测试 Supabase 连接
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || 'https://uoylqilgbwoufdmwmsar.supabase.co';
const key = process.env.SUPABASE_SERVICE_KEY;

const sb = createClient(url, key);

console.log('🔍 测试 Supabase 连接...\n');

try {
  // 测试1: 查询智能体
  const { data: agents, error: agentError } = await sb
    .from('agents')
    .select('id, name, status')
    .limit(3);

  if (agentError) throw agentError;
  console.log('✅ 智能体查询成功:', agents.length, '个');

  // 测试2: 查询任务
  const { data: tasks, error: taskError } = await sb
    .from('tasks')
    .select('id, title, status, assigned_to')
    .eq('status', 'assigned')
    .limit(3);

  if (taskError) throw taskError;
  console.log('✅ 任务查询成功:', tasks.length, '个assigned任务');

  // 测试3: 查询触发器
  const { data: triggers, error: triggerError } = await sb
    .from('ops_triggers')
    .select('id, name, is_active')
    .limit(3);

  if (triggerError) throw triggerError;
  console.log('✅ 触发器查询成功:', triggers.length, '个');

  console.log('\n✅ Supabase 连接正常');

} catch (error) {
  console.error('❌ 错误:', error.message);
  process.exit(1);
}

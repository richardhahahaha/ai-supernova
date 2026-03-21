// 检查 Supabase 中的所有表
import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL || 'https://uoylqilgbwoufdmwmsar.supabase.co';
const key = process.env.SUPABASE_SERVICE_KEY;

const sb = createClient(url, key);

console.log('🔍 检查数据库表...\n');

// 尝试查询各个可能的表
const tables = [
  'agent_profiles',
  'customer_requests',
  'tasks',
  'workflow_instances',
  'ops_trigger_rules',
  'ops_action_runs',
];

for (const table of tables) {
  const { data, error } = await sb
    .from(table)
    .select('*')
    .limit(1);

  if (error) {
    console.log(`❌ ${table}: ${error.message}`);
  } else {
    console.log(`✅ ${table}: 存在 (${data?.length || 0} 条记录)`);
  }
}

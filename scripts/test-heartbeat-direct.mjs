// 直接测试心跳执行器
import { createClient } from '@supabase/supabase-js';
import { executeHeartbeat } from '../lib/ops/heartbeat.ts';
import 'dotenv/config';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SECRET_KEY;

console.log('Supabase URL:', url ? '✅ 已设置' : '❌ 未设置');
console.log('Secret Key:', key ? '✅ 已设置' : '❌ 未设置');

if (!url || !key) {
  console.error('❌ 环境变量缺失');
  process.exit(1);
}

const sb = createClient(url, key);

console.log('\n🔍 开始测试心跳...');

try {
  const result = await executeHeartbeat(sb);
  console.log('✅ 心跳成功:');
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error('❌ 心跳失败:');
  console.error('错误:', error.message);
  console.error('堆栈:', error.stack);
  process.exit(1);
}

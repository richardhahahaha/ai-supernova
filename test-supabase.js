// 测试 Supabase 连接和密钥
// 使用环境变量中的密钥

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.SUPABASE_SECRET_KEY;

if (!supabaseUrl || !publishableKey || !secretKey) {
  console.error('❌ Missing environment variables');
  console.error('Please ensure .env.local contains:');
  console.error('  - NEXT_PUBLIC_SUPABASE_URL');
  console.error('  - NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY');
  console.error('  - SUPABASE_SECRET_KEY');
  process.exit(1);
}

async function test() {
  console.log('🔍 测试 Supabase 新版 API 密钥...\n');

  // 测试 Publishable Key
  console.log('1️⃣ 测试 Publishable Key...');
  const sb1 = createClient(supabaseUrl, publishableKey);
  const { data: d1, error: e1 } = await sb1.from('ops_policy').select('key').limit(1);

  if (e1) {
    console.log('❌ Publishable Key 失败:', e1.message);
  } else {
    console.log('✅ Publishable Key 成功! 找到', d1?.length, '行数据');
  }

  // 测试 Secret Key
  console.log('\n2️⃣ 测试 Secret Key...');
  const sb2 = createClient(supabaseUrl, secretKey);
  const { data: d2, error: e2 } = await sb2.from('ops_policy').select('key').limit(5);

  if (e2) {
    console.log('❌ Secret Key 失败:', e2.message);
  } else {
    console.log('✅ Secret Key 成功! 找到', d2?.length, '行数据');
    console.log('📋 策略列表:', d2?.map(p => p.key).join(', '));
  }

  // 测试数据库表
  console.log('\n3️⃣ 测试数据库表...');
  const tables = [
    'ops_mission_proposals',
    'ops_missions',
    'ops_mission_steps',
    'ops_agent_events',
    'ops_policy',
    'ops_trigger_rules',
    'ops_agent_reactions',
  ];

  for (const table of tables) {
    const { count, error } = await sb2.from(table).select('*', { count: 'exact', head: true });
    if (error) {
      console.log(`❌ ${table}: ${error.message}`);
    } else {
      console.log(`✅ ${table}: ${count} 行`);
    }
  }

  console.log('\n🎉 测试完成!');
}

test().catch(console.error);

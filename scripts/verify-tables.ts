import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://uoylqilgbwoufdmwmsar.supabase.co',
  'process.env.SUPABASE_SERVICE_KEY',
  { auth: { autoRefreshToken: false, persistSession: false } }
);

async function checkTables() {
  console.log('=== 检查工作流表 ===\n');
  
  // 检查表是否存在
  const { data: tables, error } = await supabase
    .from('information_schema.tables')
    .select('table_name')
    .eq('table_schema', 'public')
    .in('table_name', ['workflow_instances', 'workflow_step_logs', 'workflow_templates']);

  if (error) {
    console.log('查询表列表失败:', error.message);
  } else {
    console.log('找到的表:', tables);
  }

  // 查询workflow_instances
  const { data: instances, count } = await supabase
    .from('workflow_instances')
    .select('*')
    .limit(5);

  console.log(`\n工作流实例数: ${count}`);
  if (instances && instances.length > 0) {
    instances.forEach((instance, idx) => {
      console.log(`\n${idx + 1}. ${instance.workflow_name}`);
      console.log(`   状态: ${instance.status}`);
      console.log(`   进度: ${instance.progress}%`);
    });
  } else {
    console.log('  （无记录）');
  }

  // 查询workflow_step_logs
  const { data: logs, count: logCount } = await supabase
    .from('workflow_step_logs')
    .select('*')
    .limit(5);

  console.log(`\n步骤日志数: ${logCount}`);

  // 查询workflow_templates
  const { data: templates, count: templateCount } = await supabase
    .from('workflow_templates')
    .select('*');

  console.log(`\n工作流模板数: ${templateCount}`);
  if (templates && templates.length > 0) {
    templates.forEach((t, idx) => {
      console.log(`  ${idx + 1}. ${t.name} (${t.category})`);
    });
  }
}

checkTables().catch(console.error);

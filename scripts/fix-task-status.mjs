// 修复任务状态：pending -> assigned
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://uoylqilgbwoufdmwmsar.supabase.co';
const supabaseKey = 'process.env.SUPABASE_SERVICE_KEY';  // 使用 secret key

const supabase = createClient(supabaseUrl, supabaseKey);

async function fixTaskStatus() {
  console.log('🔍 查找所有任务...\n');
  
  // 先列出所有任务
  const { data: allTasks } = await supabase
    .from('tasks')
    .select('id, title, status, assigned_to, created_at')
    .order('created_at', { ascending: false })
    .limit(20);
  
  console.log(`数据库中共有 ${allTasks?.length || 0} 个任务\n`);
  allTasks?.forEach((t, i) => {
    console.log(`${i+1}. [${t.status.padEnd(10)}] ${t.title.substring(0, 40)}`);
  });
  console.log('\n');
  
  // 查找所有 pending 状态的任务
  const { data: pendingTasks, error } = await supabase
    .from('tasks')
    .select('id, title, status, assigned_to, created_at')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });
  
  if (error) {
    console.error('❌ 查询失败:', error);
    return;
  }
  
  console.log(`找到 ${pendingTasks?.length || 0} 个 pending 任务\n`);
  
  if (!pendingTasks || pendingTasks.length === 0) {
    console.log('✅ 没有需要修复的任务');
    return;
  }
  
  // 显示任务列表
  pendingTasks.forEach((task, i) => {
    const hasAgent = task.assigned_to ? '✓' : '✗';
    console.log(`${i + 1}. [${hasAgent}] ${task.title}`);
    console.log(`   Status: ${task.status} | Assigned: ${task.assigned_to?.substring(0, 8) || 'NULL'}`);
  });
  
  console.log('\n🔧 开始修复...\n');
  
  // 批量更新状态为 assigned
  let fixed = 0;
  for (const task of pendingTasks) {
    // 如果已经有 assigned_to，直接改状态
    if (task.assigned_to) {
      const { error: updateError } = await supabase
        .from('tasks')
        .update({
          status: 'assigned',
          updated_at: new Date().toISOString()
        })
        .eq('id', task.id);
      
      if (updateError) {
        console.error(`❌ 失败: ${task.title}`, updateError);
      } else {
        console.log(`✅ 已修复: ${task.title}`);
        fixed++;
      }
    } else {
      console.log(`⚠️  跳过（无assigned_to）: ${task.title}`);
    }
  }
  
  console.log(`\n🎉 完成！修复了 ${fixed}/${pendingTasks.length} 个任务`);
}

fixTaskStatus().catch(console.error);

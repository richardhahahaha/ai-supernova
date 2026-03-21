// 修复卡在 pending 状态的任务
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://uoylqilgbwoufdmwmsar.supabase.co',
  'sb_publishable_ItNHO7gkEqHBXqzaBrqnig_bbvdqlsQ'
);

async function fixPendingTasks() {
  console.log('🔍 检查卡住的任务...\n');
  
  // 1. 找到所有 pending 但有 assigned_to 的任务
  const { data: tasks, error: fetchError } = await supabase
    .from('tasks')
    .select('id, title, status, assigned_to, created_at')
    .eq('status', 'pending')
    .not('assigned_to', 'is', null);  // 有 assigned_to 但状态还是 pending
  
  if (fetchError) {
    console.error('❌ 获取任务失败:', fetchError);
    return;
  }
  
  console.log(`找到 ${tasks?.length || 0} 个已分配但未执行的任务\n`);
  
  if (!tasks || tasks.length === 0) {
    console.log('✅ 没有需要修复的任务');
    return;
  }
  
  // 2. 找到 CEO 智能体（第一步是需求审查）
  const { data: ceo, error: ceoError } = await supabase
    .from('agent_profiles')
    .select('id, agent_name')
    .eq('role_id', 'ceo')
    .single();
  
  if (ceoError || !ceo) {
    console.error('❌ 未找到 CEO 智能体:', ceoError);
    return;
  }
  
  console.log(`找到 CEO: ${ceo.agent_name}\n`);
  
  // 3. 更新任务状态为 assigned
  let fixed = 0;
  for (const task of tasks) {
    const { error: updateError } = await supabase
      .from('tasks')
      .update({
        status: 'assigned',
        assigned_to: ceo.id,
        updated_at: new Date().toISOString(),
        metadata: {
          type: 'request_review',
          step_index: 0,
          fixed_at: new Date().toISOString(),
          original_status: 'pending'
        }
      })
      .eq('id', task.id);
    
    if (updateError) {
      console.error(`❌ 更新失败 ${task.title}:`, updateError);
    } else {
      console.log(`✅ 已修复: ${task.title}`);
      fixed++;
    }
  }
  
  console.log(`\n🎉 修复完成！成功修复 ${fixed}/${tasks.length} 个任务`);
  console.log('💡 下次心跳将自动开始处理这些任务');
}

fixPendingTasks().catch(console.error);

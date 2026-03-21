// AI超新星 - 完整的8步工作流推进系统
// 修复时间: 2026-03-13 15:12

/**
 * 产品开发工作流定义（8步）
 */
const PRODUCT_DEV_WORKFLOW = {
  workflow_id: 'product_dev',
  name: '产品开发流程',
  steps: [
    { step: 0, role: 'ceo', action: 'request_review', output: '需求审查' },
    { step: 1, role: 'pm', action: 'requirement_analysis', output: '需求分析' },
    { step: 2, role: 'cpo', action: 'product_planning', output: '产品规划' },
    { step: 3, role: 'ux', action: 'ux_design', output: 'UX设计' },
    { step: 4, role: 'tech_lead', action: 'tech_evaluation', output: '技术评估' },
    { step: 5, role: 'backend', action: 'backend_development', output: '后端开发' },
    { step: 6, role: 'qa', action: 'qa_testing', output: '质量测试' },
    { step: 7, role: 'devops', action: 'deployment', output: '部署上线' }
  ]
};

/**
 * 角色到智能体ID的映射
 */
const ROLE_TO_AGENT: Record<string, string> = {
  'ceo': '06f71eab-7504-441e-8558-d4d33ddf18b0',  // CEO-Alpha
  'pm': 'pm-delta-id',      // PM-Delta (需要查询)
  'cpo': 'cpo-gamma-id',    // CPO-Gamma
  'ux': 'ux-kappa-id',      // UX-Kappa
  'tech_lead': 'techlead-epsilon-id',  // TechLead-Epsilon
  'backend': 'backend-zeta-id',  // Backend-Zeta
  'qa': 'qa-theta-id',      // QA-Theta
  'devops': 'devops-iota-id'  // DevOps-Iota
};

/**
 * 增强版的triggerNextStep - 不依赖数据库
 */
async function triggerNextStepEnhanced(
  sb: any,
  task: any,
  executionResult: any
): Promise<void> {
  try {
    console.log('[triggerNextStep] 开始推进工作流...');
    
    // 检查任务是否已批准
    if (!executionResult.success || !executionResult.approved) {
      console.log('[triggerNextStep] 任务未批准，不推进工作流');
      return;
    }
    
    // 获取当前步骤
    const currentStep = task.metadata?.step_index ?? 0;
    console.log(`[triggerNextStep] 当前步骤: ${currentStep}`);
    
    // 获取工作流定义
    const workflow = PRODUCT_DEV_WORKFLOW;
    const nextStepIndex = currentStep + 1;
    
    // 检查是否完成
    if (nextStepIndex >= workflow.steps.length) {
      console.log(`[triggerNextStep] 🎉 工作流已完成！`);
      return;
    }
    
    const nextStep = workflow.steps[nextStepIndex];
    console.log(`[triggerNextStep] 下一步: ${nextStep.output} (步骤${nextStepIndex + 1}/${workflow.steps.length})`);
    
    // 查找对应的智能体
    const roleId = nextStep.role;
    let agentId = ROLE_TO_AGENT[roleId];
    
    // 如果没有硬编码的ID，查询数据库
    if (!agentId || agentId.includes('-id')) {
      const { data: agent } = await sb
        .from('agent_profiles')
        .select('id, agent_name')
        .eq('role_id', roleId)
        .eq('status', 'online')
        .single();
      
      if (!agent) {
        console.error(`[triggerNextStep] ❌ 未找到角色 ${roleId} 的在线智能体`);
        return;
      }
      
      agentId = agent.id;
      console.log(`[triggerNextStep] 找到智能体: ${agent.agent_name} (${agentId})`);
    }
    
    // 创建下一步任务
    const nextTask = {
      title: `${nextStep.output}：${task.title.replace('审查新需求：', '')}`,
      description: `CEO已批准项目启动，现在是第${nextStepIndex + 1}步：${nextStep.output}\n\n基于前面步骤的成果继续推进。`,
      assigned_to: agentId,
      priority: 'high',
      status: 'assigned',
      metadata: {
        type: nextStep.action,
        workflow: 'product_dev',
        step_index: nextStepIndex,
        request_id: task.metadata?.request_id,
        previous_task_id: task.id
      }
    };
    
    const { data: newTask, error } = await sb
      .from('tasks')
      .insert(nextTask)
      .select()
      .single();
    
    if (error) {
      console.error('[triggerNextStep] ❌ 创建任务失败:', error);
      return;
    }
    
    console.log(`[triggerNextStep] ✅ 成功创建下一步任务: ${newTask.title}`);
    console.log(`[triggerNextStep] 任务ID: ${newTask.id}`);
    console.log(`[triggerNextStep] 分配给: ${roleId}`);
    
    // 尝试更新工作流实例（如果存在）
    if (task.metadata?.workflow_instance_id) {
      await sb
        .from('workflow_instances')
        .update({
          current_step: nextStepIndex,
          updated_at: new Date().toISOString()
        })
        .eq('id', task.metadata.workflow_instance_id);
    }
    
  } catch (error: any) {
    console.error('[triggerNextStep] ❌ 推进失败:', error);
  }
}

export { triggerNextStepEnhanced, PRODUCT_DEV_WORKFLOW };

/**
 * 任务分配算法
 * 
 * 核心功能：
 * 1. 基于技能匹配的任务分配
 * 2. 负载均衡
 * 3. 性能优化
 * 4. 角色匹配
 */

import {
  Task,
  AgentProfile,
  AssignmentResult,
  AssignmentScore,
  AgentRole,
  TaskStatus
} from './types';

// ============================================================================
// 分配配置
// ============================================================================

const ASSIGNMENT_CONFIG = {
  // 权重配置
  weights: {
    skill_match: 0.35,        // 技能匹配度
    role_match: 0.25,         // 角色匹配度
    load_factor: 0.20,        // 负载因素
    performance_factor: 0.15, // 性能因素
    specialization: 0.05      // 专业特长
  },
  
  // 负载阈值
  max_load_threshold: 0.8,    // 最大负载（超过此值不分配新任务）
  
  // 最小分配置信度
  min_confidence: 0.4,        // 低于此值需要人工确认
  
  // 候选数量
  max_alternatives: 3
};

// ============================================================================
// 角色到任务类型映射
// ============================================================================

const ROLE_TASK_MAPPING: Record<AgentRole, string[]> = {
  // 管理层
  [AgentRole.CEO]: ['strategic_planning', 'decision_making', 'resource_allocation'],
  [AgentRole.CTO]: ['architecture_design', 'technical_review', 'tech_decision'],
  [AgentRole.CPO]: ['product_planning', 'requirement_analysis', 'user_research'],
  
  // 产品团队
  [AgentRole.PM]: ['requirement_documentation', 'project_tracking', 'stakeholder_communication'],
  [AgentRole.UX]: ['user_research', 'prototype_design', 'usability_test'],
  [AgentRole.UI]: ['visual_design', 'design_system', 'brand_consistency'],
  
  // 技术团队
  [AgentRole.TECH_LEAD]: ['code_review', 'technical_guidance', 'architecture'],
  [AgentRole.BACKEND]: ['api_development', 'database_design', 'server_logic'],
  [AgentRole.FRONTEND]: ['ui_implementation', 'state_management', 'component_development'],
  [AgentRole.DEVOPS]: ['ci_cd', 'monitoring', 'deployment', 'infrastructure'],
  [AgentRole.QA]: ['test_planning', 'automation', 'bug_tracking'],
  
  // 运营团队
  [AgentRole.ANALYST]: ['data_analysis', 'metrics_monitoring', 'reporting'],
  [AgentRole.SUPPORT]: ['issue_diagnosis', 'user_support', 'knowledge_base']
};

// ============================================================================
// 核心分配算法
// ============================================================================

/**
 * 计算技能匹配度
 */
function calculateSkillMatch(agent: AgentProfile, task: Task): number {
  if (!task.required_skills || task.required_skills.length === 0) {
    return 0.5; // 无技能要求，给予中等匹配度
  }
  
  const agentSkills = new Set(agent.skills.map(s => s.toLowerCase()));
  const requiredSkills = task.required_skills.map(s => s.toLowerCase());
  
  let matchCount = 0;
  for (const skill of requiredSkills) {
    // 完全匹配
    if (agentSkills.has(skill)) {
      matchCount += 1;
      continue;
    }
    
    // 部分匹配（包含关系）
    for (const agentSkill of agentSkills) {
      if (agentSkill.includes(skill) || skill.includes(agentSkill)) {
        matchCount += 0.5;
        break;
      }
    }
  }
  
  return matchCount / requiredSkills.length;
}

/**
 * 计算角色匹配度
 */
function calculateRoleMatch(agent: AgentProfile, task: Task): number {
  if (!task.required_role) {
    // 根据任务类型推断角色
    const roleKeywords = ROLE_TASK_MAPPING[agent.role] || [];
    const taskDesc = task.description.toLowerCase();
    const taskTitle = task.title.toLowerCase();
    
    let matchScore = 0;
    for (const keyword of roleKeywords) {
      if (taskDesc.includes(keyword) || taskTitle.includes(keyword)) {
        matchScore += 0.2;
      }
    }
    
    return Math.min(1, matchScore);
  }
  
  return task.required_role === agent.role ? 1.0 : 0.0;
}

/**
 * 计算负载因素
 */
function calculateLoadFactor(agent: AgentProfile): number {
  // 负载越低，分数越高
  // 1 - current_load，但进行非线性转换以惩罚高负载
  const load = agent.current_load;
  
  if (load > ASSIGNMENT_CONFIG.max_load_threshold) {
    return 0.0; // 超过阈值，不分配
  }
  
  // 使用平方根函数，让低负载有更高权重
  return Math.sqrt(1 - load);
}

/**
 * 计算性能因素
 */
function calculatePerformanceFactor(agent: AgentProfile): number {
  return agent.performance_score;
}

/**
 * 计算专业特长加分
 */
function calculateSpecializationBonus(agent: AgentProfile, task: Task): number {
  if (!agent.specializations || agent.specializations.length === 0) {
    return 0.0;
  }
  
  const taskDesc = task.description.toLowerCase();
  const taskTitle = task.title.toLowerCase();
  
  for (const spec of agent.specializations) {
    if (taskDesc.includes(spec.toLowerCase()) || taskTitle.includes(spec.toLowerCase())) {
      return 1.0;
    }
  }
  
  return 0.0;
}

/**
 * 计算总分配分数
 */
export function calculateAssignmentScore(agent: AgentProfile, task: Task): AssignmentScore {
  const { weights } = ASSIGNMENT_CONFIG;
  
  const skillMatch = calculateSkillMatch(agent, task);
  const roleMatch = calculateRoleMatch(agent, task);
  const loadFactor = calculateLoadFactor(agent);
  const performanceFactor = calculatePerformanceFactor(agent);
  const specializationBonus = calculateSpecializationBonus(agent, task);
  
  const totalScore = 
    skillMatch * weights.skill_match +
    roleMatch * weights.role_match +
    loadFactor * weights.load_factor +
    performanceFactor * weights.performance_factor +
    specializationBonus * weights.specialization;
  
  return {
    agent_id: agent.id,
    total_score: totalScore,
    skill_match: skillMatch,
    load_factor: loadFactor,
    performance_factor: performanceFactor,
    specialization_bonus: specializationBonus,
    role_match: roleMatch
  };
}

/**
 * 为任务找到最佳智能体
 */
export function findBestAgent(
  task: Task,
  agents: AgentProfile[]
): AssignmentResult | null {
  // 过滤可用智能体
  const availableAgents = agents.filter(agent => {
    // 检查负载
    if (agent.current_load >= ASSIGNMENT_CONFIG.max_load_threshold) {
      return false;
    }
    
    // 检查是否有能力处理
    return true; // 暂时允许所有智能体参与评分
  });
  
  if (availableAgents.length === 0) {
    return null;
  }
  
  // 计算所有候选的分数
  const scores = availableAgents.map(agent => 
    calculateAssignmentScore(agent, task)
  );
  
  // 按总分排序
  scores.sort((a, b) => b.total_score - a.total_score);
  
  const best = scores[0];
  
  // 构建结果
  const result: AssignmentResult = {
    task_id: task.id,
    assigned_to: best.agent_id,
    confidence: best.total_score,
    reason: generateAssignmentReason(best),
    alternatives: scores
      .slice(1, ASSIGNMENT_CONFIG.max_alternatives + 1)
      .map(s => ({
        agent_id: s.agent_id,
        score: s.total_score
      }))
  };
  
  // 如果置信度过低，标记需要确认
  if (result.confidence < ASSIGNMENT_CONFIG.min_confidence) {
    result.reason += ' [需要人工确认：置信度较低]';
  }
  
  return result;
}

/**
 * 生成分配理由
 */
function generateAssignmentReason(score: AssignmentScore): string {
  const reasons: string[] = [];
  
  if (score.skill_match > 0.8) {
    reasons.push('技能高度匹配');
  } else if (score.skill_match > 0.5) {
    reasons.push('技能基本匹配');
  }
  
  if (score.role_match === 1.0) {
    reasons.push('角色完全匹配');
  }
  
  if (score.load_factor > 0.8) {
    reasons.push('当前负载低');
  }
  
  if (score.performance_factor > 0.8) {
    reasons.push('历史性能优秀');
  }
  
  if (score.specialization_bonus > 0) {
    reasons.push('具备专业特长');
  }
  
  if (reasons.length === 0) {
    reasons.push('综合评分最优');
  }
  
  return reasons.join('；');
}

/**
 * 批量分配任务
 */
export function assignMultipleTasks(
  tasks: Task[],
  agents: AgentProfile[]
): Map<string, AssignmentResult> {
  const results = new Map<string, AssignmentResult>();
  const agentLoadMap = new Map<string, number>();
  
  // 初始化负载
  agents.forEach(agent => {
    agentLoadMap.set(agent.id, agent.current_load);
  });
  
  // 按优先级排序任务
  const sortedTasks = [...tasks].sort((a, b) => {
    const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });
  
  // 依次分配
  for (const task of sortedTasks) {
    if (task.status !== TaskStatus.PENDING) {
      continue; // 跳过非待分配任务
    }
    
    // 创建带有更新负载的智能体快照
    const agentsWithUpdatedLoad = agents.map(agent => ({
      ...agent,
      current_load: agentLoadMap.get(agent.id) || 0
    }));
    
    const result = findBestAgent(task, agentsWithUpdatedLoad);
    
    if (result) {
      results.set(task.id, result);
      
      // 更新负载（假设每个任务增加0.1的负载）
      const currentLoad = agentLoadMap.get(result.assigned_to) || 0;
      agentLoadMap.set(result.assigned_to, currentLoad + 0.1);
    }
  }
  
  return results;
}

/**
 * 重新分配失败的任务
 */
export function reassignFailedTask(
  task: Task,
  agents: AgentProfile[],
  failedAgentId: string
): AssignmentResult | null {
  // 排除失败的智能体
  const candidateAgents = agents.filter(a => a.id !== failedAgentId);
  
  if (candidateAgents.length === 0) {
    return null;
  }
  
  return findBestAgent(task, candidateAgents);
}

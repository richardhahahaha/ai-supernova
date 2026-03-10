// AI超新星 - 添加测试数据

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://uoylqilgbwoufdmwmsar.supabase.co'
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

async function insertData() {
  console.log('🚀 开始添加测试数据...\n')

  // 1. 添加 6 个 Agent
  console.log('📦 添加 Agent 数据...')
  const agents = [
    { id: '1', name: 'Minion', role: '执行者', is_active: true, description: '负责执行具体任务' },
    { id: '2', name: 'Sage', role: '策略家', is_active: true, description: '提供战略建议和规划' },
    { id: '3', name: 'Scout', role: '侦察兵', is_active: true, description: '收集情报和趋势信息' },
    { id: '4', name: 'Quill', role: '内容创作者', is_active: true, description: '生成各类内容' },
    { id: '5', name: 'Xalt', role: '社交媒体专家', is_active: true, description: '管理社交媒体账号' },
    { id: '6', name: 'Observer', role: '质检员', is_active: true, description: '监控和评估质量' }
  ]

  for (const agent of agents) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/ops_agents`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SECRET_KEY,
        'Authorization': `Bearer ${SUPABASE_SECRET_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(agent)
    })
    console.log(`  ✓ ${agent.name} (${agent.role})`)
  }

  // 2. 添加任务
  console.log('\n📋 添加任务数据...')
  const missions = [
    { id: '1', title: '扫描 Hacker News 热门话题', description: '每日扫描 HN 热门话题，识别值得关注的趋势', status: 'completed', priority: 'high', agent_id: '3', created_at: new Date(Date.now() - 2*60*60*1000).toISOString() },
    { id: '2', title: '起草关于 AI Agent 的推文', description: '基于最新研究起草一条关于 AI Agent 自主性的推文', status: 'running', priority: 'medium', agent_id: '4', created_at: new Date(Date.now() - 1*60*60*1000).toISOString() },
    { id: '3', title: '分析竞品动态', description: '调研并分析竞品的最新动态和产品更新', status: 'pending', priority: 'high', agent_id: '3', created_at: new Date(Date.now() - 30*60*1000).toISOString() },
    { id: '4', title: '生成周报内容', description: '生成本周的项目进展报告', status: 'completed', priority: 'medium', agent_id: '4', created_at: new Date(Date.now() - 5*60*60*1000).toISOString() },
    { id: '5', title: '发布 Twitter 更新', description: '发布已审核通过的推文', status: 'pending', priority: 'low', agent_id: '5', created_at: new Date(Date.now() - 45*60*1000).toISOString() },
    { id: '6', title: '质量检查报告', description: '检查最近生成内容的质量', status: 'failed', priority: 'high', agent_id: '6', created_at: new Date(Date.now() - 3*60*60*1000).toISOString() }
  ]

  for (const mission of missions) {
    await fetch(`${SUPABASE_URL}/rest/v1/ops_missions`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SECRET_KEY,
        'Authorization': `Bearer ${SUPABASE_SECRET_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(mission)
    })
    console.log(`  ✓ ${mission.title} (${mission.status})`)
  }

  // 3. 添加策略配置
  console.log('\n⚙️  添加策略配置...')
  const policies = [
    { key: 'max_concurrent_tasks', value: '5', description: '最大并发任务数', category: 'execution' },
    { key: 'auto_approve_enabled', value: 'true', description: '是否启用自动审批', category: 'automation' },
    { key: 'learning_enabled', value: 'true', description: '是否启用学习功能', category: 'learning' },
    { key: 'content_review_enabled', value: 'true', description: '是否启用内容审核', category: 'content' },
    { key: 'max_retries', value: '3', description: '最大重试次数', category: 'execution' },
    { key: 'quality_threshold', value: '0.85', description: '质量阈值', category: 'content' }
  ]

  for (const policy of policies) {
    await fetch(`${SUPABASE_URL}/rest/v1/ops_policies`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SECRET_KEY,
        'Authorization': `Bearer ${SUPABASE_SECRET_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(policy)
    })
    console.log(`  ✓ ${policy.key} = ${policy.value}`)
  }

  // 4. 添加触发器
  console.log('\n🔔 添加触发器配置...')
  const triggers = [
    { name: '每日内容生成', type: 'schedule', config: { cron: '0 9 * * *' }, is_active: true },
    { name: '竞品监控', type: 'schedule', config: { cron: '0 */6 * * *' }, is_active: true },
    { name: '错误告警', type: 'event', config: { error_count: 3 }, is_active: true },
    { name: '性能阈值', type: 'threshold', config: { response_time: 5000 }, is_active: true },
    { name: '每日报告', type: 'schedule', config: { cron: '0 18 * * *' }, is_active: true },
    { name: '质量检查', type: 'event', config: { on_content_generated: true }, is_active: false }
  ]

  for (const trigger of triggers) {
    await fetch(`${SUPABASE_URL}/rest/v1/ops_triggers`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SECRET_KEY,
        'Authorization': `Bearer ${SUPABASE_SECRET_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(trigger)
    })
    console.log(`  ✓ ${trigger.name} (${trigger.type})`)
  }

  // 5. 添加日志
  console.log('\n📝 添加日志数据...')
  const logs = [
    { agent_name: 'Minion', level: 'info', message: '任务执行成功: 扫描 HN 热门话题', created_at: new Date(Date.now() - 30*60*1000).toISOString() },
    { agent_name: 'Sage', level: 'info', message: '策略建议已生成: 优化内容发布时间', created_at: new Date(Date.now() - 45*60*1000).toISOString() },
    { agent_name: 'Scout', level: 'warning', message: '竞品监控发现异常活动', created_at: new Date(Date.now() - 60*60*1000).toISOString() },
    { agent_name: 'Quill', level: 'info', message: '推文草稿已创建', created_at: new Date(Date.now() - 90*60*1000).toISOString() },
    { agent_name: 'Xalt', level: 'error', message: 'Twitter API 调用失败: Rate limit exceeded', created_at: new Date(Date.now() - 120*60*1000).toISOString() },
    { agent_name: 'Observer', level: 'info', message: '质量检查完成: 通过率 92%', created_at: new Date(Date.now() - 150*60*1000).toISOString() }
  ]

  for (const log of logs) {
    await fetch(`${SUPABASE_URL}/rest/v1/ops_logs`, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_SECRET_KEY,
        'Authorization': `Bearer ${SUPABASE_SECRET_KEY}`,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(log)
    })
    console.log(`  ✓ [${log.level.toUpperCase()}] ${log.message}`)
  }

  console.log('\n✅ 测试数据添加完成！')
  console.log('📊 统计:')
  console.log(`  - Agents: ${agents.length}`)
  console.log(`  - Missions: ${missions.length}`)
  console.log(`  - Policies: ${policies.length}`)
  console.log(`  - Triggers: ${triggers.length}`)
  console.log(`  - Logs: ${logs.length}`)
}

insertData().catch(console.error)

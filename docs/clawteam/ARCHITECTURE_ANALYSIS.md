# AI超新星架构分析报告

**分析时间**: 2026-03-21  
**分析者**: architect  
**项目**: AI超新星  
**问题**: 僵尸状态持续6天+，业务流程完全瘫痪

---

## 📊 执行摘要

AI超新星系统当前处于**僵尸状态**（Zombie State）：
- ✅ **服务层正常**：10个智能体在线，心跳OK，API可访问
- ❌ **业务层瘫痪**：6天零进展，10个任务卡住，6个需求无法推进
- ❌ **无自愈能力**：系统无法感知业务失效，无法自动恢复

**根本原因**：缺少**工作流编排引擎**（类似CrewAI Flows），导致智能体无法自动协作推进任务。

---

## 🔍 详细分析

### 1. 当前架构

```
┌─────────────────────────────────────────────────────────┐
│                   AI超新星系统架构                       │
└─────────────────────────────────────────────────────────┘

┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│  心跳系统    │  │ 触发器评估   │  │ 任务执行器   │
│ (Heartbeat)  │  │ (Triggers)   │  │ (Executor)   │
└──────────────┘  └──────────────┘  └──────────────┘
      │                   │                   │
      └───────────────────┼───────────────────┘
                          │
                  ┌───────▼───────┐
                  │  数据库层     │
                  │  (Supabase)   │
                  └───────────────┘

❌ 缺失：
┌──────────────────────────────────┐
│   工作流编排引擎（Orchestrator） │
│   - 流程驱动                     │
│   - 状态监控                     │
│   - 超时检测                     │
│   - 自动恢复                     │
└──────────────────────────────────┘
```

### 2. 核心问题识别

#### 问题1：被动触发 vs 主动编排

**当前设计**（被动）：
```typescript
// heartbeat.ts
executeHeartbeat() {
  evaluateTriggers()      // 评估触发器
  processReactionQueue()  // 处理反应队列
  processAssignedTasks()  // 处理已分配的任务
}
```

**问题**：
- 触发器只在特定条件下触发（如高互动率推文）
- 任务执行器只处理"assigned"状态的任务
- 没有主动推进工作流的机制

**结果**：
- 任务分配后 → 智能体执行 → 标记完成 → **工作流中断**
- 没有自动触发下一步骤

#### 问题2：工作流定义存在，但缺少驱动

**代码证据**（workflow-advancer.ts）：
```typescript
const PRODUCT_DEV_WORKFLOW = {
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
```

**发现**：
- ✅ 工作流定义清晰（8步完整流程）
- ✅ `triggerNextStep()`函数存在
- ❌ **只在任务完成后调用**
- ❌ 没有定期检查和推进机制

**僵尸原因**：
```
任务状态: in-progress (4个), pending (6个)
触发条件: 任务必须是"completed"才能触发下一步
实际情况: 任务卡在"in-progress" → never completed → 永远不会触发
```

#### 问题3：缺少业务健康检查

**现有监控**：
- ✅ 服务心跳（Health API）
- ✅ 智能体在线状态
- ❌ **业务进展监控**
- ❌ **任务卡住检测**
- ❌ **超时告警**

**Operations API**（/api/operations/status）：
```typescript
return NextResponse.json({
  agents: { online, busy, available },
  requests: { pending, inProgress, completed },
  tasks: { pending, inProgress },
  workflows: { running }
})
```

**问题**：
- 只返回统计数字，不检测异常
- 没有判断"任务长时间无进展"
- 没有自动告警机制

---

## 🎯 根本原因总结

### 核心缺陷：缺少编排层（Orchestration Layer）

| 系统组件 | 状态 | 说明 |
|---------|------|------|
| 智能体定义 | ✅ 完整 | 10个智能体，角色清晰 |
| 工作流定义 | ✅ 完整 | 8步产品开发流程 |
| API实现 | ✅ 完整 | 50+ API端点 |
| 数据库 | ✅ 完整 | 12张表，数据正常 |
| **编排引擎** | ❌ **缺失** | **核心缺陷** |
| **业务监控** | ❌ **缺失** | **无法感知失效** |
| **自愈机制** | ❌ **缺失** | **无法自动恢复** |

### 架构对比

#### ❌ 当前架构（孤岛式）
```
智能体1 ──┐
智能体2 ──┤
智能体3 ──┼──> 数据库（被动等待）
...      │
智能体10 ─┘

问题：智能体不会互相触发，工作流依赖人工或触发器
```

#### ✅ 需要的架构（编排式）
```
                  ┌──────────────┐
                  │   编排引擎   │
                  │ Orchestrator │
                  └──────┬───────┘
                         │
        ┌────────────────┼────────────────┐
        │                │                │
   ┌────▼────┐      ┌────▼────┐      ┌────▼────┐
   │ 智能体1 │      │ 智能体2 │      │ 智能体3 │
   └─────────┘      └─────────┘      └─────────┘

优势：编排引擎主动推进工作流，监控状态，处理异常
```

---

## 💡 改进方案

### 方案：参考CrewAI Flows设计

CrewAI的Flows是专门为多智能体协作设计的工作流引擎，核心特性：

#### 1. 声明式工作流定义
```python
# CrewAI Flows示例
@flow
def product_development():
    review = ceo.review_request()
    if review.approved:
        plan = pm.analyze_requirements()
        design = ux.create_design()
        code = backend.develop()
        test = qa.test()
        devops.deploy()
```

#### 2. 自动状态管理
- 每个步骤的状态自动跟踪
- 失败自动重试
- 超时自动处理

#### 3. 条件分支
```python
@flow
def handle_request():
    result = ceo.review()
    
    if result.approved:
        proceed_to_development()
    else:
        send_feedback_to_customer()
```

### 推荐实施路径

#### Phase 1: 增加编排引擎（P0 - 立即实施）

**核心文件**：`lib/ops/workflow-orchestrator.ts`

```typescript
/**
 * 工作流编排引擎
 * 参考：CrewAI Flows设计
 */
export class WorkflowOrchestrator {
  /**
   * 启动工作流
   */
  async startWorkflow(workflowId: string, requestId: string): Promise<void> {
    // 1. 创建工作流实例
    const instance = await this.createWorkflowInstance(workflowId, requestId);
    
    // 2. 执行第一步
    await this.executeStep(instance.id, 0);
  }
  
  /**
   * 执行工作流步骤
   */
  async executeStep(instanceId: string, stepIndex: number): Promise<void> {
    const workflow = await this.getWorkflowDefinition(instanceId);
    const step = workflow.steps[stepIndex];
    
    // 1. 检查前置条件
    if (!await this.checkPreconditions(instanceId, stepIndex)) {
      console.log('Preconditions not met, waiting...');
      return;
    }
    
    // 2. 分配任务给智能体
    const agent = await this.findAvailableAgent(step.role);
    const task = await this.createTask(instanceId, step, agent);
    
    // 3. 设置超时监控
    this.setTimeoutMonitor(task.id, step.timeout || 3600);
    
    // 4. 等待任务完成
    await this.waitForCompletion(task.id, step.timeout || 3600);
    
    // 5. 检查结果并推进
    const result = await this.getTaskResult(task.id);
    await this.handleStepResult(instanceId, stepIndex, result);
  }
  
  /**
   * 处理步骤结果
   */
  async handleStepResult(
    instanceId: string, 
    stepIndex: number, 
    result: StepResult
  ): Promise<void> {
    if (result.success) {
      // 成功 → 推进到下一步
      await this.executeStep(instanceId, stepIndex + 1);
    } else {
      // 失败 → 重试或告警
      await this.handleFailure(instanceId, stepIndex, result.error);
    }
  }
  
  /**
   * 超时监控
   */
  setTimeoutMonitor(taskId: string, timeoutSeconds: number): void {
    setTimeout(async () => {
      const task = await this.getTask(taskId);
      if (task.status !== 'completed') {
        console.error(`Task ${taskId} timeout after ${timeoutSeconds}s`);
        await this.handleTimeout(taskId);
      }
    }, timeoutSeconds * 1000);
  }
  
  /**
   * 定期健康检查
   */
  async healthCheck(): Promise<HealthStatus> {
    const stuckTasks = await this.findStuckTasks();
    const stalledWorkflows = await this.findStalledWorkflows();
    
    if (stuckTasks.length > 0 || stalledWorkflows.length > 0) {
      // 自动恢复或告警
      await this.recoverOrAlert(stuckTasks, stalledWorkflows);
    }
    
    return { healthy: stuckTasks.length === 0 };
  }
}
```

#### Phase 2: 增加业务监控（P1 - 短期实施）

**新增API**：`/api/monitoring/business-health`

```typescript
export async function GET() {
  // 1. 检查卡住的任务
  const stuckTasks = await sb
    .from('tasks')
    .select('*')
    .in('status', ['pending', 'in-progress'])
    .lt('updated_at', subHours(new Date(), 4));
  
  // 2. 检查停滞的工作流
  const stalledWorkflows = await sb
    .from('workflow_instances')
    .select('*')
    .eq('status', 'running')
    .lt('updated_at', subHours(new Date(), 24));
  
  // 3. 计算健康分数
  const healthScore = calculateHealthScore({
    stuckTasks: stuckTasks.length,
    stalledWorkflows: stalledWorkflows.length,
    lastActivity: getLastActivityTime()
  });
  
  // 4. 返回状态
  return NextResponse.json({
    status: healthScore > 80 ? 'healthy' : 'unhealthy',
    healthScore,
    issues: {
      stuckTasks: stuckTasks.length,
      stalledWorkflows: stalledWorkflows.length
    },
    recommendation: healthScore < 50 
      ? '建议人工干预或重启工作流'
      : '系统运行正常'
  });
}
```

#### Phase 3: 增加自愈机制（P2 - 长期优化）

**自愈规则**：
```typescript
const SELF_HEALING_RULES = [
  {
    condition: 'task.in_progress > 4h',
    action: 'reset_to_pending',
    reason: '任务长时间未完成，重置状态'
  },
  {
    condition: 'workflow.running > 24h without_progress',
    action: 'restart_workflow',
    reason: '工作流停滞，重新启动'
  },
  {
    condition: 'no_heartbeat > 10min',
    action: 'send_alert',
    reason: '心跳停止，发送告警'
  }
];
```

---

## 📈 实施优先级

| 优先级 | 任务 | 预计时间 | 影响 |
|--------|------|---------|------|
| P0 | 实施工作流编排引擎 | 2-3天 | 解决僵尸状态根本问题 |
| P1 | 增加业务健康检查 | 1天 | 能够及时发现业务失效 |
| P1 | 增加超时告警 | 0.5天 | 防止任务无限期卡住 |
| P2 | 实施自愈机制 | 2天 | 自动恢复，减少人工干预 |

---

## 🎯 关键建议

### 1. 立即行动（P0）

**不要等待系统自己恢复** - 已经验证6天无自愈能力。

**行动**：
1. 人工检查卡住的任务
2. 重启工作流或重新分配任务
3. 同步实施编排引擎（P0）

### 2. 系统性改进

**核心原则**：
- ✅ **主动编排** > 被动触发
- ✅ **业务监控** > 服务监控
- ✅ **自动恢复** > 人工干预

**参考架构**：
- **CrewAI Flows** - 工作流编排
- **Kubernetes** - 自愈机制
- **Airflow** - 任务调度和监控

### 3. 设计原则更新

**现有设计**（失败）：
```
智能体 → 任务 → 等待完成 → (缺少自动推进)
```

**新设计**（成功）：
```
编排引擎 → 启动工作流 → 监控进度 → 自动推进 → 检测异常 → 自动恢复
```

---

## 📝 总结

**问题性质**：系统架构设计缺陷，非代码bug

**核心缺失**：
1. ❌ 工作流编排引擎（Orchestration Layer）
2. ❌ 业务层健康检查（Business Monitoring）
3. ❌ 自愈机制（Self-Healing）

**解决方案**：
- 参考**CrewAI Flows**设计
- 实施主动编排，而非被动触发
- 增加多层监控（服务 + 业务）
- 实施自动恢复机制

**预期效果**：
- ✅ 工作流自动推进，不再卡住
- ✅ 业务失效能立即发现
- ✅ 异常情况能自动恢复
- ✅ 减少人工干预90%

---

**报告完成时间**: 2026-03-21 11:30  
**下一步**: 将报告发送给leader，等待决策

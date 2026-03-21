# 工作流引擎 (Workflow Engine)

类似 CrewAI Flows 的工作流引擎，支持条件分支、状态持久化、事件驱动。

## 核心概念

### 1. Flow (工作流)
工作流是步骤的集合，按照定义的顺序或条件执行。

### 2. Step (步骤)
步骤是工作流的基本执行单元，每个步骤有一个执行器（Executor）。

### 3. Router (路由器)
路由器根据当前状态决定下一步执行哪个步骤，实现条件分支。

### 4. Listener (监听器)
监听器监听一个或多个步骤的完成事件，执行额外逻辑。

### 5. State (状态)
状态在工作流执行过程中传递和累积，所有步骤共享同一个状态对象。

## 快速开始

### 创建简单工作流

```typescript
import { createFlow, FlowEngine } from '@/lib/workflow';

// 创建工作流定义
const definition = createFlow('hello-world', 'Hello World Workflow')
  .start('greet', async (ctx) => {
    console.log('Hello, World!');
    return { greeted: true };
  })
  .step('farewell', async (ctx) => {
    console.log('Goodbye!');
    return { completed: true };
  })
  .build();

// 创建引擎并执行
const engine = new FlowEngine(definition);
const instance = await engine.start({ user: 'Alice' });

console.log('Status:', instance.status);
console.log('Final State:', instance.state);
```

### 条件分支

```typescript
const definition = createFlow('conditional-flow', '条件分支示例')
  .start('check-status', async (ctx) => {
    return { isValid: Math.random() > 0.5 };
  })
  .router('check-status', (state) => {
    return state.isValid ? 'process-valid' : 'process-invalid';
  })
  .step('process-valid', async (ctx) => {
    console.log('处理有效数据');
    return { processed: 'valid' };
  })
  .step('process-invalid', async (ctx) => {
    console.log('处理无效数据');
    return { processed: 'invalid' };
  })
  .build();
```

### 循环

```typescript
let retryCount = 0;

const definition = createFlow('retry-flow', '重试示例')
  .start('attempt', async (ctx) => {
    retryCount++;
    const success = Math.random() > 0.7;
    return { success, attempt: retryCount };
  })
  .router('attempt', (state) => {
    if (state.success || retryCount >= 3) {
      return 'finish';
    }
    return 'attempt'; // 重试
  })
  .step('finish', async (ctx) => {
    console.log('完成！');
    return { done: true };
  })
  .build();
```

### 事件监听

```typescript
const engine = new FlowEngine(definition);

// 监听步骤开始
engine.on('step:start', (event) => {
  console.log(`开始执行: ${event.payload.stepId}`);
});

// 监听步骤完成
engine.on('step:complete', (event) => {
  console.log(`步骤完成: ${event.payload.stepId}`);
  console.log('结果:', event.payload.result);
});

// 监听工作流完成
engine.on('flow:complete', (event) => {
  console.log('工作流完成！');
});

// 监听错误
engine.on('flow:error', (event) => {
  console.error('工作流失败:', event.payload.error);
});

// 启动
const instance = await engine.start();
```

### 持久化

```typescript
import { workflowPersistence } from '@/lib/workflow';

// 工作流会自动持久化到数据库

// 查询正在运行的工作流
const runningInstances = await workflowPersistence.getRunningInstances();

// 恢复失败的工作流
await workflowPersistence.resumeInstance('flow-xxx');

// 查询步骤日志
const logs = await workflowPersistence.getStepLogs('flow-xxx');
```

### 使用模板

```typescript
import { templateManager } from '@/lib/workflow';

// 获取模板
const template = await templateManager.getTemplate('product-development');

// 列出所有模板
const templates = await templateManager.listTemplates('development');

// 创建自定义模板
await templateManager.createTemplate({
  workflow_id: 'my-custom-flow',
  name: '自定义工作流',
  description: '我的自定义工作流',
  steps: [
    { id: 'step1', name: '步骤1', agent: 'Backend-Zeta', action: 'process' },
    { id: 'step2', name: '步骤2', agent: 'QA-Theta', action: 'verify' }
  ],
  category: 'custom',
  is_active: true
});
```

## API 参考

### FlowEngine

```typescript
class FlowEngine {
  constructor(definition: FlowDefinition, config?: Partial<FlowEngineConfig>);
  
  // 启动工作流
  async start(initialState?: FlowState): Promise<WorkflowInstance>;
  
  // 注册事件处理器
  on(eventType: string | '*', handler: FlowEventHandler): void;
}
```

### FlowBuilder

```typescript
class FlowBuilder {
  constructor(id: string, name: string);
  
  // 设置起始步骤
  start(stepId: string, executor: StepExecutor): this;
  
  // 添加步骤
  step(stepId: string, executor: StepExecutor, config?: Partial<StepDefinition>): this;
  
  // 添加路由器
  router(stepId: string, condition: (state: FlowState) => string | string[]): this;
  
  // 添加监听器
  listen(sourceSteps: string[], executor: StepExecutor): this;
  
  // 设置超时（分钟）
  timeout(minutes: number): this;
  
  // 设置持久化
  persist(enabled: boolean): this;
  
  // 构建工作流定义
  build(): FlowDefinition;
}
```

### WorkflowPersistence

```typescript
class WorkflowPersistence {
  async saveInstance(instance: WorkflowInstance): Promise<void>;
  async loadInstance(instanceId: string): Promise<WorkflowInstance | null>;
  async listInstances(filters?: {...}): Promise<WorkflowInstance[]>;
  async getRunningInstances(): Promise<WorkflowInstance[]>;
  async getFailedInstances(): Promise<WorkflowInstance[]>;
  async resumeInstance(instanceId: string, fromStep?: number): Promise<void>;
  async cancelInstance(instanceId: string): Promise<void>;
  async saveStepLog(log: {...}): Promise<void>;
  async getStepLogs(instanceId: string): Promise<any[]>;
}
```

### TemplateManager

```typescript
class TemplateManager {
  async getTemplate(workflowId: string): Promise<WorkflowTemplate | null>;
  async listTemplates(category?: string): Promise<WorkflowTemplate[]>;
  async createTemplate(template: WorkflowTemplate): Promise<void>;
  async updateTemplate(workflowId: string, updates: Partial<WorkflowTemplate>): Promise<void>;
  async deleteTemplate(workflowId: string): Promise<void>;
  async createFlowFromTemplate(workflowId: string): Promise<FlowBuilder | null>;
}
```

## 数据库表

工作流引擎使用以下数据库表：

- `workflow_instances` - 工作流实例记录
- `workflow_step_logs` - 步骤执行日志
- `workflow_templates` - 工作流模板定义

## 示例工作流

项目包含以下预定义工作流：

1. **产品开发流程** (`product-development`)
   - 完整的产品开发流程
   - 从需求到部署的9个步骤

2. **Bug修复流程** (`bug-fix`)
   - Bug分类和修复
   - 支持前端/后端/数据库三种修复路径

3. **技术决策流程** (`tech-decision`)
   - 技术选型决策
   - 团队讨论和最终决策

## 最佳实践

1. **步骤粒度**：每个步骤应该是原子性的，完成一个明确的任务
2. **状态管理**：合理设计状态结构，避免过度耦合
3. **错误处理**：使用重试策略和错误恢复机制
4. **事件监听**：使用事件监听实现日志、监控、通知等横切关注点
5. **持久化**：生产环境务必启用持久化，支持恢复和审计

## 与现有系统集成

工作流引擎已经与 AI 超新星系统深度集成：

- ✅ Supabase 数据库持久化
- ✅ 智能体系统集成
- ✅ 运营监控API
- ✅ 任务管理系统

## 性能优化

- 使用事件驱动架构，避免轮询
- 支持异步执行，不阻塞主线程
- 数据库索引优化查询性能
- 内存缓存模板定义

## 下一步

1. 添加更多预定义工作流模板
2. 实现工作流可视化编辑器
3. 添加工作流调度功能（定时触发）
4. 实现工作流版本管理
5. 添加工作流性能监控面板

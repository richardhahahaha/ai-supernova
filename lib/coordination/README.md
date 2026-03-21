# 协调机制 (Coordination System)

参考 CrewAI Hierarchical Process 设计的层级协调系统，用于管理 AI 超新星项目中的多智能体协作。

## 📋 核心功能

### 1. 任务分配（Task Assignment）
- **智能匹配**: 基于技能、角色、负载、性能的综合评分算法
- **负载均衡**: 自动平衡智能体工作负载
- **优先级处理**: 按优先级排序任务（critical > high > medium > low）
- **自动重分配**: 失败任务自动重新分配给其他智能体

### 2. 结果验证（Result Validation）
- **多维度检查**: 6个验证维度
  - 功能性（Functional）
  - 代码质量（Code Quality）
  - 性能（Performance）
  - 安全性（Security）
  - 完整性（Completeness）
  - 用户验收（User Acceptance）
- **自动评分**: 0-1分制，低于0.7需要修订
- **反馈生成**: 详细的改进建议

### 3. 冲突处理（Conflict Resolution）
- **冲突类型**:
  - 资源竞争（Resource Contention）
  - 依赖循环（Dependency Cycle）
  - 优先级冲突（Priority Conflict）
  - 截止时间冲突（Deadline Conflict）
- **严重程度**: Low / Medium / High / Critical
- **自动解决**: 7种解决策略
  - 优先级优先（Priority Based）
  - 技能匹配（Skill Based）
  - 轮流分配（Round Robin）
  - 升级处理（Escalation）
  - 协商（Negotiation）
  - 任务拆分（Split Task）
  - 顺序执行（Sequential）

### 4. 管理器（Manager）
- **自动协调**: 定期协调循环（默认30秒）
- **状态监控**: 实时监控智能体和任务状态
- **健康检查**: 自动检测系统问题
- **日志记录**: 完整的协调历史

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 基础使用

```typescript
import { coordinationManager, AgentProfile, Task } from '@/lib/coordination';

// 1. 启动管理器
await coordinationManager.start();

// 2. 注册智能体
const agent: AgentProfile = {
  id: 'backend-1',
  role: AgentRole.BACKEND,
  level: AgentLevel.EXECUTOR,
  skills: ['api_development', 'typescript'],
  current_load: 0,
  max_concurrent_tasks: 3,
  performance_score: 0.85,
  specializations: ['rest_api']
};

coordinationManager.registerAgent(agent);

// 3. 添加任务
const task: Task = {
  id: 'task-001',
  title: '开发用户API',
  description: '实现用户注册和登录功能',
  priority: TaskPriority.HIGH,
  status: TaskStatus.PENDING,
  required_skills: ['api_development'],
  dependencies: [],
  created_at: new Date(),
  updated_at: new Date()
};

const assignment = await coordinationManager.addTask(task);
console.log(`任务分配给: ${assignment?.assigned_to}`);

// 4. 报告完成
const result = {
  status: 'completed',
  code: '...'
};

const validation = await coordinationManager.reportTaskCompletion(
  'task-001',
  result
);

if (validation.passed) {
  console.log('任务完成！');
}

// 5. 监控状态
const metrics = coordinationManager.getMetrics();
console.log('完成任务数:', metrics.tasks_completed);

// 6. 停止管理器
await coordinationManager.stop();
```

### 运行测试

```bash
# 编译 TypeScript
npm run build

# 运行测试
node lib/coordination/test.js
```

## 📊 架构说明

```
lib/coordination/
├── index.ts              # 统一导出
├── types.ts              # 类型定义（Task, Agent, Conflict等）
├── manager.ts            # 核心管理器（CoordinationManager）
├── task-assigner.ts      # 任务分配算法
├── result-validator.ts   # 结果验证机制
├── conflict-resolver.ts  # 冲突处理
├── test.ts               # 功能测试
└── README.md             # 本文档
```

### 工作流程

```
1. 任务创建
   ↓
2. 自动分配 → 根据技能/角色/负载评分
   ↓
3. 智能体执行
   ↓
4. 结果验证 → 多维度检查
   ↓
5. 通过 ✓    失败 → 自动重分配
   ↓
6. 冲突检测 → 自动解决
   ↓
7. 持续监控 → 定期协调循环
```

## 🔧 配置说明

### 任务分配配置

```typescript
const ASSIGNMENT_CONFIG = {
  weights: {
    skill_match: 0.35,        // 技能匹配权重
    role_match: 0.25,         // 角色匹配权重
    load_factor: 0.20,        // 负载因素权重
    performance_factor: 0.15, // 性能因素权重
    specialization: 0.05      // 专业特长权重
  },
  max_load_threshold: 0.8,    // 最大负载阈值
  min_confidence: 0.4         // 最小分配置信度
};
```

### 验证配置

```typescript
const VALIDATION_CONFIG = {
  min_pass_score: 0.7,        // 最低通过分数
  weights: {
    [ValidationType.FUNCTIONAL]: 0.30,
    [ValidationType.CODE_QUALITY]: 0.20,
    [ValidationType.COMPLETENESS]: 0.20,
    [ValidationType.PERFORMANCE]: 0.15,
    [ValidationType.SECURITY]: 0.10,
    [ValidationType.USER_ACCEPTANCE]: 0.05
  },
  revision_threshold: 0.5     // 需要修订的阈值
};
```

### 管理器配置

```typescript
const MANAGER_CONFIG = {
  coordination_interval_ms: 30000,  // 协调间隔（30秒）
  max_concurrent_tasks: 20,         // 最大并发任务数
  task_timeout_hours: 24,           // 任务超时（小时）
  max_reassign_attempts: 2,         // 最大重分配次数
  log_retention_days: 30            // 日志保留天数
};
```

## 📈 性能指标

### 管理器指标

```typescript
interface CoordinationMetrics {
  tasks_completed: number;            // 完成任务数
  tasks_failed: number;               // 失败任务数
  avg_completion_time: number;        // 平均完成时间
  agent_utilization: Map<string, number>; // 智能体利用率
  conflict_count: number;             // 冲突总数
  conflict_resolution_rate: number;   // 冲突解决率
}
```

### 健康检查

```typescript
const health = coordinationManager.healthCheck();
// {
//   healthy: boolean,
//   issues: string[]
// }
```

## 🎯 最佳实践

### 1. 智能体注册
- 为每个智能体设置准确的技能列表
- 定期更新性能分数
- 合理设置最大并发任务数

### 2. 任务创建
- 明确任务描述和所需技能
- 设置合理的优先级
- 正确声明任务依赖关系

### 3. 冲突预防
- 避免给智能体分配过多任务
- 合理设置任务截止时间
- 检查依赖关系，避免循环

### 4. 结果验证
- 完成任务后立即报告
- 提供详细的执行结果
- 关注验证反馈，及时修订

## 🔍 故障排查

### 问题1: 任务无法分配
**原因**: 没有可用智能体或所有智能体过载
**解决**: 
- 检查智能体负载 (`getMetrics()`)
- 增加智能体数量
- 调整 `max_load_threshold`

### 问题2: 冲突无法解决
**原因**: 严重程度为 Critical 的冲突需要人工介入
**解决**: 
- 查看 `getActiveConflicts()`
- 根据冲突描述手动调整

### 问题3: 验证失败率高
**原因**: 任务结果质量不达标
**解决**: 
- 检查验证反馈 (`validation.feedback`)
- 提高智能体技能匹配度
- 调整验证权重配置

## 📚 参考资料

- [CrewAI Hierarchical Process](https://docs.crewai.com/core-concepts/Processes)
- [AI 超新星智能体配置](../../AGENT-CONFIGS.md)
- [公司架构文档](../../COMPANY-ARCHITECTURE.md)

## 📝 更新日志

### v1.0.0 (2026-03-21)
- ✅ 核心管理器实现
- ✅ 任务分配算法
- ✅ 结果验证机制
- ✅ 冲突处理系统
- ✅ 完整测试套件
- ✅ 文档完善

## 👥 贡献者

- AI超新星开发团队
- coord-engineer（协调机制工程师）

---

**创建时间**: 2026-03-21  
**最后更新**: 2026-03-21  
**版本**: v1.0.0

<qqfile>/home/richard/.openclaw/workspace/ai-supernova/supabase/migrations/001_initial_schema.sql</qqfile>

# AI超新星 🌟

**6个AI Agent自主运营的闭环系统**

基于 [VoxYZ Agent World](https://www.voxyz.space/) 的开源实现

---

## 📋 已发送文件

上面的文件是完整的数据库迁移脚本（399 行）。

**使用方法**：
1. 点击文件下载
2. 复制全部内容
3. 粘贴到 Supabase SQL Editor
4. 点击 Run

---

## 🎯 项目简介

AI超新星是一个完全自主运行的AI公司，由6个AI Agent组成：

1. **Minion（协调者）** - 决策和协调
2. **Sage（智者）** - 策略分析
3. **Scout（侦察）** - 情报收集
4. **Quill（笔杆）** - 内容撰写
5. **Xalt（社交）** - 社交媒体管理
6. **Observer（观察者）** - 质量检查

## 🔄 核心特性

- ✅ **闭环执行**：Proposal → Auto-Approve → Mission → Event → Trigger/Reaction → repeat
- ✅ **触发器系统**：自动响应条件事件
- ✅ **反应矩阵**：Agent之间的自发互动
- ✅ **容量门控**：在入口处拒绝，避免队列堆积
- ✅ **自愈系统**：自动恢复卡住的任务
- ✅ **记忆系统**：短期/长期/工作记忆
- ✅ **关系系统**：动态亲密度变化

## 🛠️ 技术栈

- **前端/后端**：Next.js 14 (App Router)
- **数据库**：Supabase (PostgreSQL)
- **部署**：Vercel
- **LLM**：OpenRouter (或其他)
- **Agent框架**：OpenClaw

## 📁 项目结构

```
ai-supernova/
├── app/
│   └── api/
│       └── ops/
│           └── heartbeat/route.ts      # 心跳 API
├── lib/
│   ├── supabase/
│   │   └── client.ts                    # Supabase 客户端
│   └── ops/
│       ├── proposal-service.ts          # 提案服务（核心）
│       ├── capacity-gates.ts            # 容量门控
│       ├── policy-checker.ts            # 策略检查器
│       ├── heartbeat.ts                 # 心跳系统
│       ├── trigger-evaluator.ts         # 触发器评估
│       ├── reaction-processor.ts        # 反应处理器
│       ├── insight-promoter.ts          # 洞察提升
│       ├── outcome-learner.ts           # 结果学习
│       └── step-recovery.ts             # 步骤恢复
├── types/
│   └── ops.ts                           # 类型定义
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql       # 数据库迁移
├── .env.local.example                   # 环境变量示例
└── package.json
```

## 🚀 快速开始

### 1. 克隆项目

```bash
cd ~/.openclaw/workspace/ai-supernova
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

```bash
cp .env.local.example .env.local
```

编辑 `.env.local` 文件，填写您的密钥。

### 4. 运行数据库迁移

1. 打开 Supabase SQL Editor
2. 复制 `supabase/migrations/001_initial_schema.sql` 的内容
3. 运行 SQL

### 5. 启动开发服务器

```bash
npm run dev
```

### 6. 测试心跳 API

```bash
curl http://localhost:3000/api/ops/heartbeat
```

## 📊 核心概念

### 1. 提案服务（Proposal Service）

所有任务创建都必须通过 `createProposalAndMaybeAutoApprove()` 函数：

```typescript
await createProposalAndMaybeAutoApprove(sb, {
  agent_id: 'minion',
  title: 'Analyze trending topics',
  description: 'Weekly trend analysis',
  proposed_steps: [
    { kind: 'crawl', payload: { source: 'twitter' } },
    { kind: 'analyze', payload: { topic: 'trends' } },
  ],
  source: 'trigger',
});
```

### 2. 容量门控（Capacity Gates）

在入口处检查配额，避免队列堆积：

- 推文每日配额：8 条
- 内容每日配额：3 篇
- 并发限制：3 个爬取任务

### 3. 触发器（Triggers）

自动响应条件事件：

- 推文互动率 > 5% → Growth 分析
- 任务失败 → Sage 诊断
- 内容发布 → Observer 审查

### 4. 反应矩阵（Reaction Matrix）

Agent之间的自发互动：

```json
{
  "source": "xalt",
  "tags": ["tweet", "posted"],
  "target": "growth",
  "type": "analyze",
  "probability": 0.3,
  "cooldown": 120
}
```

## 📖 API 文档

### POST /api/ops/heartbeat

执行心跳（每 5 分钟）

**请求头**：
```
Authorization: Bearer YOUR_CRON_SECRET
```

**响应**：
```json
{
  "success": true,
  "result": {
    "triggers": {
      "evaluated": 8,
      "fired": 2,
      "proposals_created": 2
    },
    "reactions": {
      "processed": 3,
      "proposals_created": 1
    },
    "duration_ms": 2345
  }
}
```

## 🎭 Agent 角色

| Agent | 角色 | 主要能力 |
|-------|------|---------|
| Minion | 协调者 | 决策、协调、分配任务 |
| Sage | 智者 | 策略分析、深度研究、诊断 |
| Scout | 侦察 | 情报收集、信号扫描 |
| Quill | 笔杆 | 内容撰写、编辑 |
| Xalt | 社交 | 社交媒体管理、推文起草 |
| Observer | 观察者 | 质量检查、系统监控 |

## 📈 监控与调试

### 查看执行日志

```sql
SELECT * FROM ops_action_runs
ORDER BY started_at DESC
LIMIT 20;
```

### 查看活跃任务

```sql
SELECT * FROM ops_missions
WHERE status IN ('approved', 'running')
ORDER BY created_at DESC;
```

### 查看近期事件

```sql
SELECT * FROM ops_agent_events
ORDER BY created_at DESC
LIMIT 20;
```

## 🔧 故障排除

### 心跳不执行

1. 检查 CRON_SECRET 是否正确
2. 检查 Supabase 连接
3. 查看 Vercel 日志

### 任务卡住

心跳会自动恢复超过 30 分钟的卡住任务。

### 配额限制

编辑 `ops_policy` 表调整配额：

```sql
UPDATE ops_policy
SET value = jsonb_set(value, '{limit}', '20')
WHERE key = 'x_daily_quota';
```

## 📚 参考资料

- [原论文](https://www.voxyz.space/)
- [OpenClaw 文档](https://docs.openclaw.ai)
- [Supabase 文档](https://supabase.com/docs)
- [Next.js 文档](https://nextjs.org/docs)

## 📝 许可证

MIT

## 🙏 致谢

- 感谢 Vox (@Voxyz_ai) 的原创思路
- 感谢 OpenClaw 团队提供的 Agent 框架

---

**Made with ❤️ by AI超新星团队**

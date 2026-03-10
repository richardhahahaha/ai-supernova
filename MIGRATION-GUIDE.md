# 数据库迁移指南

## ✅ 密钥验证成功！

您的 Supabase API 密钥已验证有效：
- Publishable Key: ✅ 有效
- Secret Key: ✅ 有效

---

## 📋 下一步：运行数据库迁移

### SQL 脚本位置
```
~/.openclaw/workspace/ai-supernova/supabase/migrations/001_initial_schema.sql
```

**脚本大小**: 399 行

---

## 🚀 方法 1：使用 Supabase SQL Editor（推荐）

### 步骤 1：打开 SQL Editor
访问：https://supabase.com/dashboard/project/YOUR_PROJECT_ID/sql/new

### 步骤 2：获取 SQL 内容

**选项 A：复制到剪贴板（推荐）**

在您的电脑上运行：
```bash
cd ~/.openclaw/workspace/ai-supernova
cat supabase/migrations/001_initial_schema.sql | xclip -selection clipboard
```

或者（如果没有 xclip）：
```bash
cat supabase/migrations/001_initial_schema.sql
# 然后手动复制输出内容
```

**选项 B：我发送给您**

如果您无法复制，告诉我，我会将 SQL 分段发送给您。

### 步骤 3：运行 SQL

1. 将 SQL 内容粘贴到 Supabase SQL Editor
2. 点击右下角的 **"Run"** 按钮
3. 等待执行完成（约 5-10 秒）

### 步骤 4：验证

如果成功，您会看到类似输出：
```
CREATE TABLE
CREATE INDEX
INSERT 0 X
```

---

## 🎯 方法 2：使用 Supabase CLI（可选）

如果您安装了 Supabase CLI：

```bash
cd ~/.openclaw/workspace/ai-supernova
supabase db push
```

---

## 📊 迁移内容

迁移脚本将创建：

### 12 张核心表：
1. `ops_mission_proposals` - 提案
2. `ops_missions` - 任务
3. `ops_mission_steps` - 步骤
4. `ops_agent_events` - 事件流
5. `ops_policy` - 策略配置
6. `ops_trigger_rules` - 触发规则
7. `ops_agent_reactions` - 反应队列
8. `ops_tweet_drafts` - 推文草稿
9. `ops_content` - 内容
10. `ops_action_runs` - 执行日志
11. `ops_agent_memories` - Agent 记忆
12. `ops_agent_relationships` - Agent 关系

### 初始数据：
- ✅ 6 个策略配置
- ✅ 8 个触发规则
- ✅ 15 个 Agent 关系

---

## ✅ 完成后验证

运行以下命令验证迁移：

```bash
cd ~/.openclaw/workspace/ai-supernova
node test-supabase.js
```

**预期输出**：
```
✅ Publishable Key 成功! 找到 1 行数据
✅ Secret Key 成功! 找到 5 行数据
📋 策略列表: auto_approve, x_daily_quota, content_daily_quota, worker_policy, reaction_matrix
✅ ops_mission_proposals: 0 行
✅ ops_missions: 0 行
...
```

---

## 🆘 遇到问题？

### 问题 1：SQL 执行失败

**可能原因**：
- 表已存在（正常，忽略即可）
- 语法错误

**解决方法**：
- 复制错误信息给我
- 我会提供修复方案

### 问题 2：无法复制 SQL

**解决方法**：
- 告诉我
- 我会将 SQL 分段发送给您

### 问题 3：找不到 SQL Editor

**解决方法**：
- 确保您已登录 Supabase
- 访问：https://supabase.com/dashboard/project/YOUR_PROJECT_ID/sql/new

---

## 📞 需要帮助？

随时告诉我遇到的问题，我会提供详细的解决方案！

---

**准备好了吗？打开 SQL Editor 开始迁移！** 🚀

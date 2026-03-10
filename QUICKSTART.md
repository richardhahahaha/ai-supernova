# 🚀 快速开始指南 - AI超新星

## 第一步：获取 Supabase 密钥（5 分钟）

### 获取方法：

1. 打开浏览器
2. 访问：https://supabase.com/dashboard/project/YOUR_PROJECT_ID/settings/api
3. 复制以下密钥：
   - Project URL
   - Publishable Key
   - Secret Key

### 完成后，配置环境变量：

```bash
cp .env.local.example .env.local
# 编辑 .env.local 文件，填入您的密钥
```

---

## 第二步：运行数据库迁移（5 分钟）

### 方法 1：Supabase Dashboard（推荐）

1. 打开：https://supabase.com/dashboard/project/YOUR_PROJECT_ID/sql/new
2. 复制 `supabase/migrations/001_initial_schema.sql` 的内容
3. 粘贴到 SQL Editor
4. 点击 "Run"
5. 等待执行完成

### 方法 2：使用 Supabase CLI（可选）

```bash
cd ~/.openclaw/workspace/ai-supernova
supabase db push
```

---

## 第三步：安装依赖（3 分钟）

```bash
cd ~/.openclaw/workspace/ai-supernova
npm install
```

---

## 第四步：启动开发服务器（1 分钟）

```bash
npm run dev
```

打开浏览器：http://localhost:3000

---

## 第五步：测试心跳 API（1 分钟）

```bash
# 测试心跳
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  http://localhost:3000/api/ops/heartbeat

# 预期响应：
{
  "success": true,
  "result": {
    "triggers": { ... },
    "reactions": { ... },
    "duration_ms": 234
  }
}
```

---

## 🎉 完成第一阶段！

✅ 数据库已设置
✅ 核心代码已生成
✅ API 已运行

---

## 📝 重要提示

⚠️ **安全提醒**：
- **永远不要**将 `.env.local` 文件提交到 Git
- **永远不要**在公开仓库中分享真实密钥
- 使用 `.env.local.example` 作为模板

---

**准备好开始了吗？** 🚀

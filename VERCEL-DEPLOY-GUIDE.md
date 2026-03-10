# 🚀 Vercel 部署指南 - AI超新星

## 📋 前置要求

- ✅ GitHub 账号
- ✅ Vercel 账号
- ✅ 已完成本地开发环境设置

---

## 🚀 部署步骤

### 步骤 1：推送代码到 GitHub

```bash
cd ~/.openclaw/workspace/ai-supernova

# 初始化 Git（如果还没有）
git init
git add .
git commit -m "Initial commit: AI超新星"

# 添加远程仓库
git remote add origin https://github.com/YOUR_USERNAME/ai-supernova.git
git push -u origin main
```

---

### 步骤 2：连接 Vercel

1. **访问**: https://vercel.com
2. **点击**: "Add New..." → "Project"
3. **选择**: 您的 GitHub 仓库 `ai-supernova`
4. **点击**: "Import"

---

### 步骤 3：配置环境变量

⚠️ **重要**：在 Vercel 项目设置中添加以下环境变量：

```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SECRET_KEY=your-secret-key
OPENROUTER_API_KEY=your-openrouter-key
CRON_SECRET=your-random-secret-string
COMPANY_NAME=AI超新星
COMPANY_SLUG=ai-supernova
```

**配置方法**：
1. 在项目页面点击 "Settings"
2. 左侧菜单选择 "Environment Variables"
3. 逐个添加上面的变量
4. 确保 "Production"、"Preview"、"Development" 都选中

---

### 步骤 4：部署

1. **点击**: "Deploy"
2. **等待**: 2-3 分钟
3. **查看**: 部署日志

---

### 步骤 5：验证部署

部署完成后，访问您的 Vercel URL

**测试 API**：

```bash
# Health API
curl https://your-app.vercel.app/api/health

# Heartbeat API
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  https://your-app.vercel.app/api/ops/heartbeat
```

---

## ⏰ Vercel Cron 配置

**已自动配置**！项目中的 `vercel.json` 文件已经配置了：

- **频率**: 每 5 分钟
- **路径**: `/api/ops/heartbeat`
- **自动启动**: 部署后自动生效

---

## 🔍 验证 Cron 任务

部署后，在 Vercel Dashboard 中：

1. 进入项目页面
2. 点击 "Deployments"
3. 查看是否有定时任务的执行记录

---

## 📊 项目状态总结

### ✅ 已完成

- ✅ 核心代码生成（20+ 文件）
- ✅ 数据库迁移（12 张表 + 初始数据）
- ✅ API 测试通过
- ✅ Vercel 配置文件准备

### ⏳ 待完成

- [ ] 创建 GitHub 仓库
- [ ] 推送代码
- [ ] 部署到 Vercel
- [ ] 配置环境变量
- [ ] 验证生产环境

---

## 🆘 故障排除

### 问题 1：Git 推送失败

**解决方法**：
```bash
# 检查远程仓库
git remote -v

# 重新设置
git remote set-url origin https://github.com/YOUR_USERNAME/ai-supernova.git
```

### 问题 2：Vercel 部署失败

**可能原因**：
- 环境变量未配置
- TypeScript 编译错误

**解决方法**：
- 查看 Vercel 部署日志
- 确保所有环境变量已添加

### 问题 3：API 返回 401

**原因**：缺少 Authorization 头

**解决方法**：
```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  https://your-app.vercel.app/api/ops/heartbeat
```

---

## 🔒 安全提醒

⚠️ **重要**：

- **永远不要**在代码中硬编码密钥
- **永远不要**将 `.env.local` 提交到 Git
- **永远不要**在公开仓库中分享真实密钥
- 使用环境变量存储所有敏感信息

---

**🎉 准备好部署了吗？** 🚀

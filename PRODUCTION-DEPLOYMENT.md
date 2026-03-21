# 🚀 AI超新星 - 生产环境部署指南

## 📋 前置条件

- ✅ 服务器已部署代码
- ✅ PM2运行正常
- ✅ Nginx已安装
- ⏳ 需要配置Nginx反向代理

---

## 🎯 快速部署（3步完成）

### Step 1: 配置Nginx（需SSH登录服务器）

```bash
# 登录服务器
ssh richard@8.152.99.22

# 执行配置脚本
cd ~/ai-supernova
chmod +x scripts/*.sh
sudo bash scripts/setup-nginx.sh
```

### Step 2: 配置PM2集群模式

```bash
# 停止当前服务
pm2 stop ai-supernova

# 使用生产配置启动
pm2 start ecosystem.config.js --env production

# 保存配置
pm2 save

# 设置开机自启
pm2 startup
```

### Step 3: 设置监控和备份

```bash
# 编辑crontab
crontab -e

# 添加以下内容：
# 每5分钟健康检查
*/5 * * * * /home/richard/ai-supernova/scripts/health-check.sh

# 每天凌晨2点备份数据库
0 2 * * * /home/richard/ai-supernova/scripts/backup-database.sh

# 每周清理日志
0 3 * * 0 find /home/richard/ai-supernova/logs -name "*.log" -mtime +30 -delete
```

---

## ✅ 验证部署

```bash
# 1. 测试HTTP访问（通过Nginx）
curl http://8.152.99.22/api/health

# 2. 测试完整功能
curl http://8.152.99.22/api/operations/status

# 3. 检查Nginx状态
sudo systemctl status nginx

# 4. 检查PM2状态
pm2 status
pm2 monit
```

---

## 🌐 访问地址

部署完成后，可通过以下地址访问：

- **主站**: http://8.152.99.22
- **公司概览**: http://8.152.99.22/company
- **提交需求**: http://8.152.99.22/company/submit
- **API文档**: http://8.152.99.22/api
- **健康检查**: http://8.152.99.22/api/health

---

## 📊 监控命令

```bash
# 查看实时日志
pm2 logs ai-supernova

# 查看监控面板
pm2 monit

# 查看服务详情
pm2 show ai-supernova

# 重启服务
pm2 restart ai-supernova

# 查看Nginx日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

---

## 🔧 常见问题

### Q1: Nginx配置失败？
```bash
# 检查语法
sudo nginx -t

# 查看错误日志
sudo tail -f /var/log/nginx/error.log
```

### Q2: 服务无法访问？
```bash
# 检查防火墙
sudo ufw status
sudo ufw allow 80

# 检查端口占用
sudo netstat -tlnp | grep 80
```

### Q3: PM2启动失败？
```bash
# 查看错误日志
pm2 logs ai-supernova --lines 100

# 手动启动测试
cd ~/ai-supernova
npm start
```

---

## 🎯 性能优化建议

### 1. 启用HTTP/2（需域名和SSL）
```nginx
listen 443 ssl http2;
```

### 2. 启用Brotli压缩（比Gzip更小）
```bash
sudo apt install libnginx-mod-http-brotli
```

```nginx
brotli on;
brotli_comp_level 6;
brotli_types text/plain text/css application/javascript;
```

### 3. 配置CDN（可选）
- Cloudflare（免费）
- 阿里云CDN
- 腾讯云CDN

---

## 💰 成本估算

### 当前成本（使用IP）
- VPS: ¥50-200/月
- 域名: ¥0（暂不需要）
- SSL证书: ¥0（暂不需要）
- **总计**: ¥50-200/月

### 完整生产成本（使用域名）
- VPS: ¥50-200/月
- 域名: ¥50-100/年
- SSL证书: ¥0（Let's Encrypt）
- **总计**: ¥60-210/月

---

## 🚀 下一步（可选）

### 1. 配置域名
```bash
# 购买域名后，配置DNS解析
A记录: ai-supernova.yourdomain.com -> 8.152.99.22
```

### 2. 启用HTTPS
```bash
# 安装Certbot
sudo apt install certbot python3-certbot-nginx

# 获取SSL证书
sudo certbot --nginx -d ai-supernova.yourdomain.com

# 自动续期
sudo certbot renew --dry-run
```

### 3. 配置监控（可选）
- PM2 Plus（https://pm2.io/）
- Uptime Robot（免费监控）
- 阿里云监控

---

## 📞 技术支持

遇到问题？检查以下内容：
1. PM2日志: `pm2 logs ai-supernova`
2. Nginx日志: `/var/log/nginx/`
3. 健康检查日志: `~/ai-supernova/logs/health-check.log`

---

**现在开始部署吧！** 🎉

```bash
# 一键部署命令
ssh richard@8.152.99.22 'cd ~/ai-supernova && sudo bash scripts/setup-nginx.sh && pm2 restart ai-supernova && pm2 save'
```

#!/bin/bash
# AI超新星 - 健康检查脚本（每5分钟执行）

# 配置
LOG_FILE="/home/richard/ai-supernova/logs/health-check.log"
ALERT_WEBHOOK=""  # 可配置Webhook通知

# 日志函数
log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1" | tee -a $LOG_FILE
}

# 创建日志目录
mkdir -p /home/richard/ai-supernova/logs

log "=== 开始健康检查 ==="

# 1. 检查服务状态
response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3101/api/health)

if [ "$response" = "200" ]; then
    log "✅ 服务正常 (HTTP $response)"
else
    log "❌ 服务异常！HTTP $response"

    # 尝试重启
    log "🔄 尝试重启服务..."
    source ~/.nvm/nvm.sh
    pm2 restart ai-supernova

    # 发送告警（如果配置了）
    if [ -n "$ALERT_WEBHOOK" ]; then
        curl -X POST "$ALERT_WEBHOOK" \
            -H "Content-Type: application/json" \
            -d "{\"text\":\"🚨 AI超新星服务异常！HTTP $response\"}"
    fi
fi

# 2. 检查PM2进程
source ~/.nvm/nvm.sh
pm2_status=$(pm2 jlist | jq -r '.[] | select(.name=="ai-supernova") | .pm2_env.status')

if [ "$pm2_status" = "online" ]; then
    log "✅ PM2进程正常"
else
    log "❌ PM2进程异常：$pm2_status"
    pm2 restart ai-supernova
fi

# 3. 检查内存使用
memory_usage=$(free | grep Mem | awk '{printf "%.0f", ($3/$2) * 100}')

if [ "$memory_usage" -gt 80 ]; then
    log "⚠️ 内存使用过高：${memory_usage}%"

    # 重启服务释放内存
    if [ "$memory_usage" -gt 90 ]; then
        log "🔄 内存超过90%，重启服务..."
        pm2 restart ai-supernova
    fi
else
    log "✅ 内存使用正常：${memory_usage}%"
fi

# 4. 检查磁盘空间
disk_usage=$(df -h / | tail -1 | awk '{print $5}' | sed 's/%//')

if [ "$disk_usage" -gt 80 ]; then
    log "⚠️ 磁盘空间不足：${disk_usage}%"

    # 清理日志（保留最近7天）
    log "🗑️ 清理旧日志..."
    find /home/richard/ai-supernova/logs -name "*.log" -mtime +7 -delete
    find /home/richard/.pm2/logs -name "*.log" -mtime +7 -delete
else
    log "✅ 磁盘空间充足：${disk_usage}%"
fi

# 5. 检查API响应时间
start_time=$(date +%s%N)
curl -s http://localhost:3101/api/health > /dev/null
end_time=$(date +%s%N)
response_time=$(( (end_time - start_time) / 1000000 ))

if [ "$response_time" -gt 3000 ]; then
    log "⚠️ API响应时间过长：${response_time}ms"
else
    log "✅ API响应时间正常：${response_time}ms"
fi

log "=== 健康检查完成 ==="
log ""

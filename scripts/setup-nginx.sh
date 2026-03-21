#!/bin/bash
# AI超新星 - 生产环境部署脚本（需在服务器上手动执行）

set -e

echo "🚀 开始配置AI超新星生产环境..."

# 1. 创建Nginx配置
echo "📝 创建Nginx配置..."
sudo tee /etc/nginx/sites-available/ai-supernova > /dev/null << 'EOF'
# AI超新星 - 生产环境Nginx配置

# 限流配置（防止API被滥用）
limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
limit_conn_zone $binary_remote_addr zone=conn_limit:10m;

server {
    listen 80;
    server_name 8.152.99.22;

    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header X-Powered-By "AI Supernova";

    # API接口（限流保护）
    location /api/ {
        limit_req zone=api_limit burst=20 nodelay;
        limit_conn conn_limit 20;

        proxy_pass http://localhost:3101;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # AI思考需要更长时间
        proxy_connect_timeout 120s;
        proxy_send_timeout 120s;
        proxy_read_timeout 120s;

        # 错误页面
        error_page 502 503 504 /50x.html;
    }

    # 主应用
    location / {
        proxy_pass http://localhost:3101;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # 超时设置
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # 静态资源（长期缓存）
    location /_next/static/ {
        proxy_pass http://localhost:3101;
        add_header Cache-Control "public, max-age=31536000, immutable";
        access_log off;
    }

    # 图片资源（缓存）
    location ~* \.(jpg|jpeg|png|gif|ico|svg|webp)$ {
        proxy_pass http://localhost:3101;
        add_header Cache-Control "public, max-age=86400";
        access_log off;
    }

    # Gzip压缩
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript application/json application/javascript application/xml+rss application/atom+xml image/svg+xml;

    # 安全：禁止访问敏感文件
    location ~ /\. {
        deny all;
        return 404;
    }
    location ~ /(node_modules|.next|.git|.env)/ {
        deny all;
        return 404;
    }

    # 错误页面
    error_page 404 /404.html;
    error_page 500 502 503 504 /50x.html;
}
EOF

# 2. 启用站点
echo "🔗 启用站点..."
sudo ln -sf /etc/nginx/sites-available/ai-supernova /etc/nginx/sites-enabled/

# 3. 删除默认站点（可选）
# sudo rm -f /etc/nginx/sites-enabled/default

# 4. 测试配置
echo "🔍 测试Nginx配置..."
sudo nginx -t

# 5. 重载Nginx
echo "🔄 重载Nginx..."
sudo systemctl reload nginx

echo ""
echo "✅ Nginx配置完成！"
echo ""
echo "🌐 访问地址: http://8.152.99.22"
echo ""
echo "📊 下一步："
echo "1. 测试访问: curl http://8.152.99.22/api/health"
echo "2. 配置域名（可选）"
echo "3. 启用HTTPS（需要域名）"

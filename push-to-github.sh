#!/bin/bash
# AI超新星 - GitHub 推送脚本

echo "🚀 准备推送到 GitHub..."

cd ~/.openclaw/workspace/ai-supernova

# 设置远程仓库
git remote remove origin 2>/dev/null || true
git remote add origin https://github.com/richardhahahaha/ai-supernova.git

# 推送代码
git branch -M main
git push -u origin main

if [ $? -eq 0 ]; then
    echo "✅ 代码推送成功！"
    echo "📦 仓库地址: https://github.com/richardhahahaha/ai-supernova"
else
    echo "❌ 推送失败，请检查："
    echo "1. 仓库是否已创建"
    echo "2. 是否有推送权限"
fi

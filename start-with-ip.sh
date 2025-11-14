#!/bin/bash

# DocHub 快速启动脚本
# 支持通过服务器IP外部访问

set -e

echo "🚀 DocHub 快速启动脚本"
echo "======================"

# 检查 Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装"
    exit 1
fi

# 检查 npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm 未安装"
    exit 1
fi

# 获取服务器IP
SERVER_IP=$(ip route get 1.1.1.1 | awk '{print $7}' | head -1)

echo "✅ 环境检查通过"
echo "📍 服务器IP: $SERVER_IP"

# 安装依赖（如果需要）
if [ ! -d "node_modules" ]; then
    echo ""
    echo "📦 安装依赖..."
    npm install
fi

# 选择启动模式
echo ""
echo "🎯 请选择启动模式:"
echo "1) 开发模式 (npm run dev) - 支持外部访问"
echo "2) 生产模式 (npm run build && npm start) - 支持外部访问"
echo "3) 检查网络配置"
echo "4) 一键部署"
echo ""

read -p "请输入选择 (1-4): " choice

case $choice in
    1)
        echo ""
        echo "🔧 启动开发环境..."
        echo "🌐 本地访问: http://localhost:3000"
        echo "🌐 外部访问: http://$SERVER_IP:3000"
        echo ""
        echo "按 Ctrl+C 停止服务器"
        echo ""
        npm run dev
        ;;
    2)
        echo ""
        echo "🏗️ 构建生产环境..."
        npm run build
        echo ""
        echo "🚀 启动生产环境..."
        echo "🌐 本地访问: http://localhost:3000"
        echo "🌐 外部访问: http://$SERVER_IP:3000"
        echo ""
        echo "按 Ctrl+C 停止服务器"
        echo ""
        npm start
        ;;
    3)
        echo ""
        echo "🔍 检查网络配置..."
        ./check-network.sh
        ;;
    4)
        echo ""
        echo "🚀 一键部署..."
        ./deploy.sh
        echo ""
        echo "✅ 部署完成！"
        echo ""
        echo "现在可以启动服务:"
        echo "cd dist && ./start.sh"
        ;;
    *)
        echo "❌ 无效选择"
        exit 1
        ;;
esac
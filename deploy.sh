#!/bin/bash

# DocHub 部署脚本
# 用于在 Linux 环境下一键部署文档网站

set -e

echo "🚀 开始部署 DocHub 文档网站..."

# 检查 Node.js 版本
if ! command -v node &> /dev/null; then
    echo "❌ Node.js 未安装，请先安装 Node.js (版本 18 或更高)"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js 版本过低，需要版本 18 或更高，当前版本: $(node -v)"
    exit 1
fi

echo "✅ Node.js 版本检查通过: $(node -v)"

# 检查 npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm 未安装"
    exit 1
fi

echo "✅ npm 版本: $(npm -v)"

# 安装依赖
echo "📦 安装项目依赖..."
npm install

# 构建项目
echo "🏗️ 构建项目..."
npm run build

# 创建部署目录
DEPLOY_DIR="./dist"
if [ -d "$DEPLOY_DIR" ]; then
    rm -rf "$DEPLOY_DIR"
fi

# 复制构建文件到部署目录
echo "📋 准备部署文件..."
mkdir -p "$DEPLOY_DIR"
cp -r .next/standalone "$DEPLOY_DIR/"
cp -r .next/static "$DEPLOY_DIR/"
cp -r public "$DEPLOY_DIR/"
cp package.json "$DEPLOY_DIR/"

# 复制 docs 目录
if [ -d "docs" ]; then
    cp -r docs "$DEPLOY_DIR/"
fi

# 创建启动脚本
cat > "$DEPLOY_DIR/start.sh" << 'EOF'
#!/bin/bash
# DocHub 启动脚本

# 设置环境变量
export NODE_ENV=production
export PORT=${PORT:-3000}
export HOSTNAME=${HOSTNAME:-0.0.0.0}

# 获取服务器IP地址
SERVER_IP=$(ip route get 1.1.1.1 | awk '{print $7}' | head -1)

# 启动应用
echo "🚀 启动 DocHub 文档网站..."
echo "📍 端口: $PORT"
echo "🌐 本地访问: http://localhost:$PORT"
echo "🌐 外部访问: http://$SERVER_IP:$PORT"
echo ""
echo "💡 如果无法访问，请检查防火墙设置:"
echo "   sudo ufw allow $PORT"
echo "   sudo iptables -A INPUT -p tcp --dport $PORT -j ACCEPT"
echo ""

# 启动服务器，监听所有网络接口
HOST=0.0.0.0 node standalone/server.js
EOF

chmod +x "$DEPLOY_DIR/start.sh"

# 创建 systemd 服务文件（可选）
cat > doched.service << 'EOF'
[Unit]
Description=DocHub Documentation Website
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/doched
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=HOSTNAME=0.0.0.0
ExecStart=/opt/doched/start.sh
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

echo "✅ 构建完成！"
echo ""
echo "📁 部署文件位置: $DEPLOY_DIR"
echo ""
echo "🚀 快速启动:"
echo "   cd $DEPLOY_DIR && ./start.sh"
echo ""
echo "🔧 使用 PM2 启动:"
echo "   pm2 start $DEPLOY_DIR/start.sh --name doched"
echo ""
echo "⚙️ 使用 systemd 服务:"
echo "   1. sudo cp doched.service /etc/systemd/system/"
echo "   2. sudo cp -r $DEPLOY_DIR /opt/doched"
echo "   3. sudo systemctl enable doched"
echo "   4. sudo systemctl start doched"
echo ""
echo "🌐 访问地址:"
echo "   本地访问: http://localhost:3000"
echo "   外部访问: http://SERVER_IP:3000"
echo ""
echo "🔥 防火墙设置（如果外部无法访问）:"
echo "   sudo ufw allow 3000"
echo "   sudo iptables -A INPUT -p tcp --dport 3000 -j ACCEPT"
echo ""
echo "📖 更新文档: 只需替换 docs/ 目录中的 Markdown 文件即可自动更新内容"
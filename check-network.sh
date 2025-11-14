#!/bin/bash

# DocHub 网络检查脚本
# 检查网络配置和端口访问状态

echo "🔍 DocHub 网络配置检查"
echo "========================"

# 获取服务器IP地址
echo ""
echo "📍 网络信息:"

# 获取主要网络接口的IP
PRIMARY_IP=$(ip route get 1.1.1.1 | awk '{print $7}' | head -1)
if [ -n "$PRIMARY_IP" ]; then
    echo "✅ 主IP地址: $PRIMARY_IP"
else
    echo "❌ 无法获取主IP地址"
fi

# 获取所有网络接口
echo ""
echo "🌐 所有网络接口:"
ip addr show | grep -E "inet.*scope global" | awk '{print "   " $2}' | cut -d'/' -f1

# 检查端口状态
echo ""
echo "🔌 端口检查:"

# 检查3000端口是否被占用
PORT_3000_PID=$(lsof -ti:3000 2>/dev/null)
if [ -n "$PORT_3000_PID" ]; then
    PROCESS_NAME=$(ps -p $PORT_3000_PID -o comm= 2>/dev/null)
    echo "✅ 端口 3000 已被占用 (PID: $PORT_3000_PID, 进程: $PROCESS_NAME)"
else
    echo "⚪ 端口 3000 未被占用"
fi

# 检查防火墙状态
echo ""
echo "🔥 防火墙状态:"

# 检查 UFW (Ubuntu/Debian)
if command -v ufw &> /dev/null; then
    UFW_STATUS=$(ufw status | head -1)
    echo "UFW: $UFW_STATUS"

    if ufw status | grep -q "3000"; then
        echo "✅ 端口 3000 已在 UFW 中开放"
    else
        echo "⚪ 端口 3000 未在 UFW 中开放"
        echo "   建议运行: sudo ufw allow 3000"
    fi
fi

# 检查 firewalld (CentOS/RHEL)
if command -v firewall-cmd &> /dev/null; then
    if systemctl is-active --quiet firewalld; then
        echo "firewalld: 运行中"

        if firewall-cmd --query-port=3000/tcp &>/dev/null; then
            echo "✅ 端口 3000 已在 firewalld 中开放"
        else
            echo "⚪ 端口 3000 未在 firewalld 中开放"
            echo "   建议运行: sudo firewall-cmd --permanent --add-port=3000/tcp && sudo firewall-cmd --reload"
        fi
    else
        echo "firewalld: 未运行"
    fi
fi

# 检查 iptables 规则
if command -v iptables &> /dev/null; then
    if iptables -L INPUT | grep -q "3000"; then
        echo "✅ 端口 3000 已在 iptables 中配置"
    else
        echo "⚪ 端口 3000 未在 iptables 中配置"
        echo "   建议运行: sudo iptables -A INPUT -p tcp --dport 3000 -j ACCEPT"
    fi
fi

# 测试网络连接
echo ""
echo "🌍 连接测试:"

# 测试本地连接
if curl -s http://localhost:3000 &>/dev/null; then
    echo "✅ 本地连接正常 (http://localhost:3000)"
else
    echo "⚪ 本地连接失败 - 服务可能未启动"
fi

# 测试外部连接（如果知道IP的话）
if [ -n "$PRIMARY_IP" ]; then
    if curl -s http://$PRIMARY_IP:3000 &>/dev/null; then
        echo "✅ 外部连接正常 (http://$PRIMARY_IP:3000)"
    else
        echo "⚪ 外部连接失败 - 可能需要检查防火墙或服务绑定"
    fi
fi

# 建议的访问地址
echo ""
echo "🚀 访问地址建议:"

if [ -n "$PRIMARY_IP" ]; then
    echo "   本地访问: http://localhost:3000"
    echo "   外部访问: http://$PRIMARY_IP:3000"
    echo ""
    echo "📱 在同一局域网下的其他设备可以通过以下地址访问:"
    echo "   http://$PRIMARY_IP:3000"
else
    echo "   请检查网络配置"
fi

echo ""
echo "💡 故障排除提示:"
echo "1. 如果外部无法访问，请检查防火墙设置"
echo "2. 确保服务绑定到 0.0.0.0 而不是 127.0.0.1"
echo "3. 检查网络接口是否正确配置"
echo "4. 确认服务器不在代理或NAT后面"
echo ""
echo "🔧 常用命令:"
echo "   启动服务: npm run dev"
echo "   查看端口: netstat -tlnp | grep :3000"
echo "   查看进程: ps aux | grep node"
echo "   查看日志: journalctl -u doched (systemd) 或 pm2 logs doched"
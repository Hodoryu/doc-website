# DocHub - 专业文档网站

一个基于 Next.js 构建的现代化文档平台，为开发者提供最佳的文档阅读体验。支持 Markdown、API 文档、代码示例和智能搜索。

![DocHub](https://maas-log-prod.cn-wlcb.ufileos.com/anthropic/034fa195-7f9e-4533-a69e-0d8d58b7fffe/f0e99d03dcef17ab04f8e07d64b979f9.png?UCloudPublicKey=TOKEN_e15ba47a-d098-4fbd-9afc-a0dcf0e4e621&Expires=1763047530&Signature=uqbG8Ph2xiyWik3BBgAPATOpZtU=)

## ✨ 特性

- 📝 **Markdown 支持**: 使用熟悉的 Markdown 语法编写文档
- 🎨 **美观界面**: 现代化的 UI 设计，支持深色模式
- 🔍 **智能搜索**: 快速搜索文档内容、标题和标签
- 📚 **侧栏导航**: 自动生成的分类侧栏和页面目录
- 🏷️ **标签系统**: 支持文档标签和分类管理
- 📱 **响应式设计**: 完美适配桌面端和移动端
- ⚡ **高性能**: 基于 Next.js 14，静态生成，SEO 友好
- 🔄 **版本切换**: 支持多版本文档管理
- 💻 **代码高亮**: 支持多种编程语言的语法高亮
- 🧮 **数学公式**: 支持 LaTeX 数学公式渲染
- 🚀 **简单部署**: 支持多种部署方式，一键启动

## 🛠️ 技术栈

- **前端框架**: Next.js 14 + TypeScript
- **样式框架**: Tailwind CSS
- **UI 组件**: Radix UI + Lucide React
- **文档处理**: MDX + React Markdown
- **代码高亮**: Highlight.js
- **数学公式**: KaTeX
- **搜索**: 客户端全文搜索

## 📦 安装

### 环境要求

- Node.js 18+
- npm 7+

### 克隆项目

```bash
git clone <repository-url>
cd doc-website
```

### 安装依赖

```bash
npm install
```

## 🚀 快速开始

### 开发环境

```bash
# 本地开发（仅限本机访问）
npm run dev:local

# 服务器开发（支持外部IP访问）
npm run dev
```

### 访问地址

- **本地访问**: [http://localhost:3000](http://localhost:3000)
- **服务器IP访问**: [http://SERVER_IP:3000](http://SERVER_IP:3000)

> 💡 **提示**: 使用 `npm run dev` 启动时会自动绑定到 `0.0.0.0`，支持通过服务器外部IP访问。

### 生产环境构建

```bash
npm run build
npm start
```

## 📖 使用指南

### 添加文档

1. 在项目根目录的 `docs` 文件夹中添加 Markdown 文件
2. 文件名将作为文档的 slug（URL 路径）
3. 在文件头部添加 YAML front-matter：

```markdown
---
title: "文档标题"
description: "文档描述"
category: "分类名称"
version: "1.0.0"
tags: ["标签1", "标签2"]
lastModified: "2024-01-01"
---

# 文档内容

这里是文档的正文内容...
```

### 文档特性

- **自动导航**: 系统会自动解析文档中的标题生成侧栏导航
- **目录生成**: 页面右侧会自动生成当前文档的目录
- **搜索支持**: 文档内容会被索引，支持全文搜索
- **代码高亮**: 支持多种编程语言的语法高亮
- **数学公式**: 支持 LaTeX 数学公式渲染

## 🚀 部署

### 🌐 网络访问说明

所有部署方式都支持通过服务器IP外部访问：
- **本地访问**: `http://localhost:3000`
- **外部访问**: `http://SERVER_IP:3000`（替换为您的服务器IP）

如果外部无法访问，请检查防火墙设置：
```bash
# Ubuntu/Debian
sudo ufw allow 3000

# CentOS/RHEL
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --reload

# 或使用 iptables
sudo iptables -A INPUT -p tcp --dport 3000 -j ACCEPT
```

### 方式一：一键部署脚本

```bash
# 使用部署脚本
chmod +x deploy.sh
./deploy.sh

# 启动服务（会自动显示服务器IP）
cd dist && ./start.sh
```

### 方式二：Docker 部署

```bash
# 构建镜像
docker build -t doched .

# 运行容器（支持外部IP访问）
docker run -d \
  --name doched \
  -p 0.0.0.0:3000:3000 \
  -v $(pwd)/docs:/app/docs:ro \
  doched

# 查看容器状态
docker ps
```

### 方式三：Docker Compose

```bash
# 启动应用（支持外部IP访问）
docker-compose up -d

# 启动应用 + Nginx 反向代理
docker-compose --profile nginx up -d

# 查看服务状态
docker-compose ps
```

### 方式四：PM2 部署

```bash
# 安装 PM2
npm install -g pm2

# 构建项目
npm run build

# 使用 PM2 配置文件启动（支持外部IP访问）
pm2 start ecosystem.config.js

# 或手动启动
pm2 start npm --name doched -- start -- --hostname 0.0.0.0

# 保存 PM2 配置
pm2 save
pm2 startup
```

### 方式五：Systemd 服务

```bash
# 构建项目
npm run build

# 复制到系统目录
sudo cp -r dist /opt/doched
sudo chown -R www-data:www-data /opt/doched

# 创建并启用服务
sudo cp doched.service /etc/systemd/system/
sudo systemctl enable doched
sudo systemctl start doched
```

## 📁 项目结构

```
doc-website/
├── docs/                   # 文档文件目录
│   └── ops.md             # 示例文档
├── src/
│   └── app/
│       ├── docs/          # 文档页面
│       ├── search/        # 搜索页面
│       ├── layout.tsx     # 根布局
│       ├── page.tsx       # 首页
│       └── globals.css    # 全局样式
├── components/            # React 组件
│   ├── docs-layout.tsx   # 文档布局
│   ├── sidebar.tsx       # 侧栏导航
│   ├── page-toc.tsx      # 页面目录
│   ├── navbar.tsx        # 导航栏
│   ├── version-selector.tsx # 版本选择器
│   └── mdx-content.tsx   # MDX 内容渲染
├── lib/                   # 工具函数
│   ├── docs.ts           # 文档处理
│   └── utils.ts          # 通用工具
├── public/               # 静态资源
├── docker-compose.yml    # Docker Compose 配置
├── Dockerfile           # Docker 镜像配置
├── nginx.conf           # Nginx 配置
├── deploy.sh            # 部署脚本
└── README.md            # 项目文档
```

## ⚙️ 配置

### 环境变量

创建 `.env.local` 文件：

```env
# 应用配置
NODE_ENV=production
PORT=3000

# 可选：自定义配置
SITE_NAME="DocHub"
SITE_DESCRIPTION="专业文档网站"
```

### 自定义样式

修改 `src/app/globals.css` 文件可以自定义样式主题。

## 🔄 更新文档

更新文档非常简单，只需：

1. 修改 `docs` 目录中的 Markdown 文件
2. 重新构建（静态部署）或直接替换文件（容器部署）

```bash
# 容器部署时更新文档
docker cp docs/new-doc.md <container-id>:/app/docs/
```

## 📝 API 参考

### 文档 front-matter 支持的字段

| 字段 | 类型 | 描述 | 必填 |
|------|------|------|------|
| title | string | 文档标题 | 否 |
| description | string | 文档描述 | 否 |
| category | string | 文档分类 | 否 |
| version | string | 版本号 | 否 |
| tags | string[] | 标签数组 | 否 |
| lastModified | string | 最后修改时间 | 否 |

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

### 开发指南

1. Fork 本仓库
2. 创建功能分支: `git checkout -b feature/new-feature`
3. 提交更改: `git commit -m 'Add some feature'`
4. 推送分支: `git push origin feature/new-feature`
5. 提交 Pull Request

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

## 🆘 支持

如果遇到问题：

1. 查看 [常见问题](docs/faq.md)
2. 搜索现有的 [Issues](../../issues)
3. 创建新的 [Issue](../../issues/new)

## 🎯 路线图

- [ ] 多语言支持 (i18n)
- [ ] 评论系统
- [ ] 主题自定义
- [ ] 插件系统
- [ ] 协作编辑
- [ ] API 文档生成器
- [ ] 自动化部署

---

**DocHub** - 让文档变得更简单 🚀
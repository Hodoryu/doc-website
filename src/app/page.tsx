import Link from 'next/link'
import { getAllDocs } from '@/lib/server-docs'
import { FileText, BookOpen, Code, Zap } from 'lucide-react'

export default function Home() {
  const latestDocs = getAllDocs().slice(0, 6)

  const features = [
    {
      icon: <FileText className="h-6 w-6" />,
      title: 'Markdown 支持',
      description: '使用熟悉的 Markdown 语法编写文档，支持代码高亮、数学公式等功能'
    },
    {
      icon: <BookOpen className="h-6 w-6" />,
      title: '智能导航',
      description: '自动生成侧栏导航和页面目录，让文档结构清晰易读'
    },
    {
      icon: <Code className="h-6 w-6" />,
      title: 'API 文档',
      description: '专为 API 文档和开发者手册优化，支持代码示例和接口说明'
    },
    {
      icon: <Zap className="h-6 w-6" />,
      title: '快速部署',
      description: '基于 Next.js 构建，一键部署，更新文档只需替换 MD 文件'
    }
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="text-center">
            <h1 className="text-4xl font-extrabold text-gray-900 dark:text-white sm:text-5xl lg:text-6xl">
              <span className="block">专业的文档网站</span>
              <span className="block text-blue-600 dark:text-blue-400">
                简单易用
              </span>
            </h1>
            <p className="mt-6 max-w-2xl mx-auto text-xl text-gray-600 dark:text-gray-300">
              基于 Next.js 构建的现代化文档平台，为开发者提供最佳的文档阅读体验。支持 Markdown、API 文档、代码示例和智能搜索。
            </p>
            <div className="mt-10 flex justify-center">
              <Link
                href="/docs"
                className="px-8 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
              >
                开始阅读文档
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-16 bg-white dark:bg-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
              为什么选择 DocHub？
            </h2>
            <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
              为开发者打造的文档解决方案
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-lg mb-4">
                  <div className="text-blue-600 dark:text-blue-400">
                    {feature.icon}
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600 dark:text-gray-300">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Docs Section */}
      <div className="py-16 bg-gray-50 dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
              最新文档
            </h2>
            <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">
              查看最近更新的文档内容
            </p>
          </div>

          {latestDocs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {latestDocs.map((doc) => (
                <Link
                  key={doc.slug}
                  href={`/docs/${doc.slug}`}
                  className="block p-6 bg-white dark:bg-gray-800 rounded-lg shadow hover:shadow-lg transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                        {doc.title}
                      </h3>
                      <p className="text-gray-600 dark:text-gray-300 text-sm line-clamp-3">
                        {doc.frontMatter.description ||
                         doc.content.slice(0, 150).replace(/[#*`]/g, '').trim() + '...'}
                      </p>
                    </div>
                    <FileText className="h-5 w-5 text-gray-400 ml-4 flex-shrink-0" />
                  </div>
                  {doc.frontMatter.tags && doc.frontMatter.tags.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {doc.frontMatter.tags.slice(0, 3).map((tag, index) => (
                        <span
                          key={index}
                          className="px-2 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-xs rounded-full"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-600 dark:text-gray-300">
                暂无文档，请在 docs 目录中添加 Markdown 文件。
              </p>
            </div>
          )}

          <div className="text-center mt-12">
            <Link
              href="/docs"
              className="inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 transition-colors"
            >
              查看所有文档
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
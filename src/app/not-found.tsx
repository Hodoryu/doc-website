import Link from 'next/link'
import { FileQuestion, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center px-4">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-100 dark:bg-blue-900/20 rounded-full mb-6">
          <FileQuestion className="h-10 w-10 text-blue-600 dark:text-blue-400" />
        </div>

        <h1 className="text-6xl font-bold text-gray-900 dark:text-white mb-4">404</h1>

        <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
          页面未找到
        </h2>

        <p className="text-gray-600 dark:text-gray-300 mb-8 max-w-md mx-auto">
          抱歉，您访问的页面不存在。请检查链接是否正确，或使用搜索功能查找相关文档。
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/"
            className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            返回首页
          </Link>

          <Link
            href="/docs"
            className="inline-flex items-center px-6 py-3 bg-white dark:bg-gray-800 text-gray-900 dark:text-white font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors border border-gray-300 dark:border-gray-600"
          >
            浏览文档
          </Link>
        </div>
      </div>
    </div>
  )
}
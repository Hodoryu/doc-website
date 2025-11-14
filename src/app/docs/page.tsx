import { redirect } from 'next/navigation'
import { getAllDocs } from '@/lib/server-docs'

export default function DocsPage() {
  const docs = getAllDocs()

  if (docs.length === 0) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
          暂无文档
        </h2>
        <p className="text-gray-600 dark:text-gray-300">
          请在 docs 目录中添加 Markdown 文件。
        </p>
      </div>
    )
  }

  // 查找ops.md文档，如果存在则重定向到ops，否则重定向到第一个文档
  const opsDoc = docs.find(doc => doc.slug === 'ops')
  if (opsDoc) {
    redirect(`/docs/ops`)
  } else {
    redirect(`/docs/${docs[0].slug}`)
  }
}
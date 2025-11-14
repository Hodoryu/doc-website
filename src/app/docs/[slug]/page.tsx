import { notFound } from 'next/navigation'
import { getDocWithOperators, getAllDocSlugs } from '@/lib/server-docs'
import DocsLayout from '@/components/docs-layout'
import MdxContent from '@/components/mdx-content'

interface DocPageProps {
  params: Promise<{
    slug: string
  }>
}

export async function generateStaticParams() {
  const slugs = getAllDocSlugs()
  return slugs.map(slug => ({
    slug
  }))
}

export default async function DocPage({ params }: DocPageProps) {
  const { slug } = await params
  const doc = getDocWithOperators(slug)

  if (!doc) {
    notFound()
  }

  return (
    <DocsLayout
      headings={doc.headings}
      operators={doc.operators}
    >
      <div className="prose prose-lg dark:prose-invert max-w-none">
        {/* 文档头部信息 */}
        <div className="not-prose mb-8 pb-6 border-b border-gray-200 dark:border-gray-700">
          {doc.frontMatter.description && (
            <p className="text-lg text-gray-600 dark:text-gray-300 mb-4">
              {doc.frontMatter.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
            {doc.frontMatter.category && (
              <span className="px-2 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-full">
                {doc.frontMatter.category}
              </span>
            )}

            {doc.frontMatter.version && (
              <span>版本: {doc.frontMatter.version}</span>
            )}

            {doc.frontMatter.lastModified && (
              <span>更新时间: {new Date(doc.frontMatter.lastModified).toLocaleDateString('zh-CN')}</span>
            )}
          </div>

          {doc.frontMatter.tags && doc.frontMatter.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {doc.frontMatter.tags.map((tag, index) => (
                <span
                  key={index}
                  className="px-2 py-1 bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 text-xs rounded-full"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 文档内容 */}
        <MdxContent content={doc.content} />
      </div>
    </DocsLayout>
  )
}
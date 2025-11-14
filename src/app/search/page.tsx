'use client'

import { useState, useEffect, useMemo, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { fetchDocsFromServer, searchDocItems } from '@/lib/client-data'
import { Search as SearchIcon, FileText, Clock, Tag } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { Doc } from '@/lib/types'

function SearchPageContent() {
  const searchParams = useSearchParams()
  const [searchQuery, setSearchQuery] = useState(searchParams?.get('q') || '')
  const [allDocs, setAllDocs] = useState<Doc[]>([])

  useEffect(() => {
    // 从服务器获取文档数据
    const loadDocs = async () => {
      const docItems = await fetchDocsFromServer()
      setAllDocs(docItems as Doc[])
    }
    loadDocs()
  }, [])

  const filteredDocs = useMemo(() => {
    if (!searchQuery.trim()) {
      return allDocs
    }

    return searchDocItems(searchQuery)
  }, [allDocs, searchQuery])

  const highlightText = (text: string, query: string) => {
    if (!query) return text

    const regex = new RegExp(`(${query})`, 'gi')
    const parts = text.split(regex)

    return parts.map((part, index) =>
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 dark:bg-yellow-800 px-1 rounded">
          {part}
        </mark>
      ) : (
        part
      )
    )
  }

  const getSnippet = (content: string, query: string, maxLength: number = 200) => {
    if (!query) return content.slice(0, maxLength) + '...'

    const queryIndex = content.toLowerCase().indexOf(query.toLowerCase())
    if (queryIndex === -1) {
      return content.slice(0, maxLength) + '...'
    }

    const start = Math.max(0, queryIndex - 50)
    const end = Math.min(content.length, start + maxLength)

    return (start > 0 ? '...' : '') + content.slice(start, end) + (end < content.length ? '...' : '')
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* 搜索头部 */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="relative">
            <SearchIcon className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder="搜索文档、API、示例..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 text-lg border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              autoFocus
            />
          </div>
        </div>
      </div>

      {/* 搜索结果 */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {searchQuery && (
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              搜索结果 ({filteredDocs.length})
              {searchQuery && (
                <span className="text-gray-600 dark:text-gray-400 font-normal ml-2">
                  for "{searchQuery}"
                </span>
              )}
            </h2>
          </div>
        )}

        {filteredDocs.length === 0 ? (
          <div className="text-center py-12">
            <SearchIcon className="h-16 w-16 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-medium text-gray-900 dark:text-white mb-2">
              {searchQuery ? '未找到相关文档' : '开始搜索文档'}
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-4">
              {searchQuery
                ? '请尝试使用其他关键词搜索'
                : '输入关键词来搜索文档内容、标题或标签'
              }
            </p>
            {!searchQuery && allDocs.length > 0 && (
              <div className="text-left bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md mx-auto">
                <h4 className="font-medium text-gray-900 dark:text-white mb-3">搜索建议：</h4>
                <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                  {allDocs.slice(0, 3).map((doc) => (
                    <li key={doc.slug} className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-gray-400" />
                      {doc.title}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {filteredDocs.map((doc) => (
              <div
                key={doc.slug}
                className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/docs/${doc.slug}`}
                      className="block group"
                    >
                      <h3 className="text-xl font-semibold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                        {highlightText(doc.title, searchQuery)}
                      </h3>
                    </Link>

                    {'description' in doc && doc.description && (
                      <p className="mt-2 text-gray-600 dark:text-gray-300 line-clamp-2">
                        {highlightText(doc.description, searchQuery)}
                      </p>
                    )}

                    {'content' in doc && (
                      <p className="mt-3 text-gray-600 dark:text-gray-300 text-sm line-clamp-3">
                        {highlightText(getSnippet(doc.content, searchQuery), searchQuery)}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                      {'category' in doc && doc.category && (
                        <span className="inline-flex items-center gap-1">
                          <Tag className="h-3 w-3" />
                          {doc.category}
                        </span>
                      )}

                      </div>

                    {'tags' in doc && doc.tags && doc.tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {doc.tags.map((tag: string, index: number) => (
                          <span
                            key={index}
                            className="px-2 py-1 bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-xs rounded-full"
                          >
                            {highlightText(tag, searchQuery)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <FileText className="h-5 w-5 text-gray-400 ml-4 flex-shrink-0" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
            <SearchIcon className="h-5 w-5" />
            <span>加载中...</span>
          </div>
        </div>
      </div>
    }>
      <SearchPageContent />
    </Suspense>
  )
}
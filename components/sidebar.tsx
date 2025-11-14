'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { getDocItems, fetchDocsFromServer } from '@/lib/client-data'
import { DocItem } from '@/lib/types'
import { useState, useEffect } from 'react'
import { ChevronDown, ChevronRight, FileText, Search } from 'lucide-react'

interface SidebarProps {
  className?: string
}

export default function Sidebar({ className }: SidebarProps) {
  const pathname = usePathname()
  const [docs, setDocs] = useState<DocItem[]>([])
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')

  useEffect(() => {
    // 从服务器获取文档数据
    const loadDocs = async () => {
      const docItems = await fetchDocsFromServer()
      setDocs(docItems)

      // 默认展开所有分类
      const categories = new Set(
        docItems.filter(doc => doc.category).map(doc => doc.category!)
      )
      setExpandedCategories(categories)
    }

    loadDocs()
  }, [])

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev)
      if (newSet.has(category)) {
        newSet.delete(category)
      } else {
        newSet.add(category)
      }
      return newSet
    })
  }

  const filteredDocs = docs.filter(doc =>
    doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.category?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // 按分类分组
  const groupedDocs = filteredDocs.reduce((acc, doc) => {
    const category = doc.category || '未分类'
    if (!acc[category]) {
      acc[category] = []
    }
    acc[category].push(doc)
    return acc
  }, {} as Record<string, DocItem[]>)

  return (
    <div className={cn('w-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 h-full flex flex-col', className)}>
      {/* 搜索框 */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="搜索文档..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* 导航列表 */}
      <div className="flex-1 overflow-y-auto p-4">
        {Object.entries(groupedDocs).map(([category, categoryDocs]) => (
          <div key={category} className="mb-4">
            {/* 分类标题 */}
            <button
              onClick={() => toggleCategory(category)}
              className="flex items-center justify-between w-full text-left py-2 px-3 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <span>{category}</span>
              {categoryDocs.length > 1 && (
                expandedCategories.has(category) ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )
              )}
            </button>

            {/* 文档列表 */}
            {(categoryDocs.length === 1 || expandedCategories.has(category)) && (
              <div className="mt-1 space-y-1">
                {categoryDocs.map((doc) => (
                  <Link
                    key={doc.slug}
                    href={`/docs/${doc.slug}`}
                    className={cn(
                      'flex items-center py-2 px-3 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-white rounded-lg transition-colors',
                      pathname === `/docs/${doc.slug}` && 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30'
                    )}
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    <span className="truncate">{doc.title}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
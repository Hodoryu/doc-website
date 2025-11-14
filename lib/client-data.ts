// 客户端数据管理 - 不使用 fs
import { DocItem, Doc } from './types'

// 模拟的文档数据 - 实际使用时从服务器获取
const mockDocs: DocItem[] = [
  {
    slug: 'welcome',
    title: '欢迎使用 DocHub',
    category: '开始使用',
    description: '专业的文档网站平台',
    tags: ['欢迎', '介绍', '入门']
  },
  {
    slug: 'ops',
    title: '操作文档',
    category: '技术文档',
    description: '系统操作和配置说明',
    tags: ['操作', '配置', '技术']
  },
  {
    slug: 'simple',
    title: '简单测试文档',
    category: '测试',
    description: '测试基本功能',
    tags: ['测试']
  }
]

// 客户端数据缓存
let clientDocs: DocItem[] = [...mockDocs]

export function getDocItems(): DocItem[] {
  return clientDocs
}

export function searchDocItems(query: string): DocItem[] {
  if (!query.trim()) {
    return clientDocs
  }

  const lowercaseQuery = query.toLowerCase()
  return clientDocs.filter(doc =>
    doc.title.toLowerCase().includes(lowercaseQuery) ||
    doc.description?.toLowerCase().includes(lowercaseQuery) ||
    doc.category?.toLowerCase().includes(lowercaseQuery) ||
    doc.tags?.some(tag => tag.toLowerCase().includes(lowercaseQuery))
  )
}

export function updateClientDocs(docs: DocItem[]) {
  clientDocs = docs
}

// 从服务器获取文档数据
export async function fetchDocsFromServer(): Promise<DocItem[]> {
  try {
    const response = await fetch('/api/docs')
    if (response.ok) {
      const docs = await response.json()
      updateClientDocs(docs)
      return docs
    }
  } catch (error) {
    console.error('Failed to fetch docs:', error)
  }

  return clientDocs
}
// 客户端可以使用的类型定义
export interface DocFrontMatter {
  title?: string
  description?: string
  version?: string
  lastModified?: string
  category?: string
  tags?: string[]
}

export interface Doc {
  slug: string
  title: string
  content: string
  frontMatter: DocFrontMatter
  headings?: Array<{
    id: string
    text: string
    level: number
  }>
}

// 客户端可以使用的文档数据（从服务器端传递）
export interface DocItem {
  slug: string
  title: string
  category?: string
  description?: string
  tags?: string[]
}

export interface SearchParams {
  query: string
  results: Doc[]
}
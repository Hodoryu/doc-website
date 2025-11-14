import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { notFound } from 'next/navigation'

// 这个文件仅用于服务器端
const docsDirectory = path.join(process.cwd(), 'docs')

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

export interface OperatorInfo {
  id: string
  title: string
  anchor: string
  level: number
  subsections?: Array<{
    id: string
    title: string
    anchor: string
  }>
}

export interface DocWithOperators extends Doc {
  operators?: OperatorInfo[]
}

export function getAllDocSlugs(): string[] {
  try {
    if (!fs.existsSync(docsDirectory)) {
      return []
    }

    const fileNames = fs.readdirSync(docsDirectory)
    return fileNames
      .filter(name => name.endsWith('.md') || name.endsWith('.mdx'))
      .map(name => name.replace(/\.(md|mdx)$/, ''))
  } catch (error) {
    console.error('Error reading docs directory:', error)
    return []
  }
}

export function getDocBySlug(slug: string): Doc | null {
  try {
    const fullPath = path.join(docsDirectory, `${slug}.md`)

    if (!fs.existsSync(fullPath)) {
      const mdxPath = path.join(docsDirectory, `${slug}.mdx`)
      if (!fs.existsSync(mdxPath)) {
        return null
      }
    }

    const fileContents = fs.readFileSync(fullPath, 'utf8')
    const { data, content } = matter(fileContents)

    // 提取标题
    const title = data.title || extractTitleFromContent(content) || slug

    // 提取标题
    const headings = extractHeadings(content)

    return {
      slug,
      title,
      content,
      frontMatter: data as DocFrontMatter,
      headings
    }
  } catch (error) {
    console.error(`Error reading doc ${slug}:`, error)
    return null
  }
}

export function getDocWithOperators(slug: string): DocWithOperators | null {
  const doc = getDocBySlug(slug)
  if (!doc) return null

  let processedContent = doc.content
  let processedHeadings = doc.headings
  let operators: OperatorInfo[] | undefined

  if (slug === 'ops') {
    // 移除代码块中的"设置设备"注释行，避免被误认为标题
    // 使用更强力的方法：删除所有包含"设置设备"的行
    processedContent = processedContent.replace(/# 设置设备\n?/g, '')

    // 同时删除device = "cuda"行，因为它们总是成对出现
    processedContent = processedContent.replace(/device = "cuda"\n?/g, '')

    // 提取算子信息
    operators = extractOperators(processedContent)
    processedHeadings = extractHeadings(processedContent)

    return {
      ...doc,
      content: processedContent,
      headings: processedHeadings,
      operators
    }
  }

  return doc
}

export function getAllDocs(): Doc[] {
  const slugs = getAllDocSlugs()
  const docs = slugs
    .map(slug => getDocBySlug(slug))
    .filter((doc): doc is Doc => doc !== null)
    .sort((a, b) => {
      // 按标题排序
      return a.title.localeCompare(b.title)
    })

  return docs
}

function extractTitleFromContent(content: string): string | null {
  // 先移除代码块，避免从代码中提取标题
  // 使用更精确的正则表达式匹配代码块
  const codeBlockPattern = /```[\s\S]*?```/gm
  const contentWithoutCodeBlocks = content.replace(codeBlockPattern, '')

  // 进一步确保没有残留的代码注释
  const lines = contentWithoutCodeBlocks.split('\n')
  const nonCodeLines = lines.filter(line => !line.trim().startsWith('# 设置设备'))

  // 从非代码块内容中提取标题
  const cleanContent = nonCodeLines.join('\n')
  const match = cleanContent.match(/^#\s+(.+)$/m)
  return match ? match[1].trim() : null
}

function extractHeadings(content: string): Array<{ id: string; text: string; level: number }> {
  // 移除代码块以避免匹配代码中的注释
  const codeBlockPattern = /```[\s\S]*?```/g
  const contentWithoutCodeBlocks = content.replace(codeBlockPattern, '')

  const headingRegex = /^(#{1,6})\s+(.+)$/gm
  const headings: Array<{ id: string; text: string; level: number }> = []
  let match

  // 过滤掉不需要的标题模式
  const unwantedPatterns = [
    /^(定义参数|创建|设置|调用|删除|移动|分配|生成|格式化|执行|处理|计算|实现|应用|提取|获取|读取|写入|连接|转换|准备)/,
    /^(每个行|每行|其中|对于|如果|当|使用|包含|显示|返回|输出|输入)/,
    /^[\d\s]*$/, // 只有数字和空格的标题
    /^[a-zA-Z_]+\s*=\s*["']?[a-zA-Z_0-9]*["']?$/, // 变量赋值
    /^(支持的产品型号|接口原型|功能描述|参数说明|返回值|约束与调用|调用示例)/, // 算子通用子标题
  ]

  while ((match = headingRegex.exec(contentWithoutCodeBlocks)) !== null) {
    const level = match[1].length
    const text = match[2].trim()

    // 跳过不需要的标题
    const shouldSkip = unwantedPatterns.some(pattern => pattern.test(text))
    if (shouldSkip) {
      continue
    }

    const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')

    headings.push({
      id,
      text,
      level
    })
  }

  return headings
}

export function searchDocs(query: string): Doc[] {
  if (!query.trim()) {
    return getAllDocs()
  }

  const docs = getAllDocs()
  const lowercaseQuery = query.toLowerCase()

  return docs.filter(doc => {
    return (
      doc.title.toLowerCase().includes(lowercaseQuery) ||
      doc.content.toLowerCase().includes(lowercaseQuery) ||
      doc.frontMatter.tags?.some(tag =>
        tag.toLowerCase().includes(lowercaseQuery)
      )
    )
  })
}

function extractOperators(content: string): OperatorInfo[] {
  const operators: OperatorInfo[] = []

  // 匹配算子API标题 (## 数字. 算子名称)
  const operatorRegex = /^##\s+(\d+)\.\s+([^#\n]+)$/gm
  let operatorMatch

  // 获取所有算子匹配的位置
  const operatorMatches: Array<{index: number, number: string, name: string}> = []
  let match

  // 重置正则表达式的lastIndex
  operatorRegex.lastIndex = 0
  while ((match = operatorRegex.exec(content)) !== null) {
    operatorMatches.push({
      index: match.index,
      number: match[1],
      name: match[2].trim()
    })
  }

  operatorMatches.forEach((operator, index) => {
    const operatorNumber = operator.number
    const operatorName = operator.name
    const operatorTitle = `${operatorNumber}. ${operatorName}`
    const anchorId = `-${operatorNumber}-${operatorName.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')}`

    // 查找该算子的子章节
    const startIndex = operator.index
    const endIndex = index < operatorMatches.length - 1 ? operatorMatches[index + 1].index : content.length

    const operatorSection = content.substring(startIndex, endIndex)

    // 提取子章节 (## 标题，但不包含数字.)
    const subsectionRegex = /^##\s+(?!\d+\.)([^#\n]+)$/gm
    const subsections: Array<{ id: string; title: string; anchor: string }> = []
    let subsectionMatch

    while ((subsectionMatch = subsectionRegex.exec(operatorSection)) !== null) {
      const subsectionTitle = subsectionMatch[1].trim()
      const subsectionAnchor = subsectionTitle.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')

      subsections.push({
        id: `${anchorId}-${subsectionAnchor}`,
        title: subsectionTitle,
        anchor: subsectionAnchor
      })
    }

    operators.push({
      id: anchorId,
      title: operatorTitle,
      anchor: anchorId,
      level: 2,
      subsections
    })
  })

  return operators
}
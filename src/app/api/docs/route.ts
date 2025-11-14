import { NextResponse } from 'next/server'
import { getAllDocs, getDocWithOperators } from '@/lib/server-docs'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const slug = searchParams.get('slug')

    if (slug) {
      // 返回特定文档的详细信息，包含算子数据
      const doc = getDocWithOperators(slug)
      if (!doc) {
        return NextResponse.json({ error: 'Document not found' }, { status: 404 })
      }

      return NextResponse.json({
        slug: doc.slug,
        title: doc.title,
        content: doc.content,
        headings: doc.headings,
        operators: doc.operators || [],
        frontMatter: doc.frontMatter
      })
    } else {
      // 返回所有文档的基本信息
      const docs = getAllDocs()

      const docItems = docs.map(doc => ({
        slug: doc.slug,
        title: doc.title,
        category: doc.frontMatter.category,
        description: doc.frontMatter.description,
        tags: doc.frontMatter.tags
      }))

      return NextResponse.json(docItems)
    }
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json([], { status: 500 })
  }
}
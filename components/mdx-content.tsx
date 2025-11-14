'use client'

import { useMemo } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

interface MdxContentProps {
  content: string
  className?: string
}

export default function MdxContent({ content, className }: MdxContentProps) {
  // 在渲染前预处理内容，移除代码块中的"设置设备"注释
  const processedContent = useMemo(() => {
    return content
      .replace(/# 设置设备\n?/g, '')
      .replace(/device = "cuda"\n?/g, '')
  }, [content])

  const components = useMemo(() => ({
    h1: ({ children, ...props }: any) => {
      // 隐藏指定的标题，但仍保留ID以便导航
      const text = typeof children === 'string' ? children : children?.toString?.() || ''
      const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')

      // 检查是否是要隐藏的标题
      const hiddenTitles = ['vLLM CUDA算子API说明', '设置设备']
      if (hiddenTitles.includes(text)) {
        return (
          <h1 id={id} className="sr-only" {...props}>
            {children}
          </h1>
        )
      }

      return (
        <h1 id={id} className="text-4xl font-bold mb-8 mt-12 text-gray-900 dark:text-white scroll-mt-24" {...props}>
          {children}
        </h1>
      )
    },
    h2: ({ children, ...props }: any) => {
      const text = typeof children === 'string' ? children : children?.toString?.() || ''
      let id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')

      // 特殊处理算子API标题
      const operatorMatch = text.match(/^(\d+)\.\s+(.+)$/)
      if (operatorMatch) {
        const [, number, name] = operatorMatch
        id = `-${number}-${name.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')}`
      }

      return (
        <h2 id={id} className="text-3xl font-bold mb-6 mt-10 text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 pb-3 scroll-mt-20" {...props}>
          {children}
        </h2>
      )
    },
    h3: ({ children, ...props }: any) => {
      const text = typeof children === 'string' ? children : children?.toString?.() || ''
      const id = text.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
      return (
        <h3 id={id} className="text-2xl font-bold mb-4 mt-8 text-gray-900 dark:text-white scroll-mt-16" {...props}>
          {children}
        </h3>
      )
    },
    h4: ({ children, ...props }: any) => (
      <h4 className="text-xl font-semibold mb-3 mt-6 text-gray-900 dark:text-white scroll-mt-16" {...props}>
        {children}
      </h4>
    ),
    h5: ({ children, ...props }: any) => (
      <h5 className="text-lg font-medium mb-2 mt-4 text-gray-900 dark:text-white scroll-mt-16" {...props}>
        {children}
      </h5>
    ),
    p: ({ children, ...props }: any) => (
      <p className="mb-6 leading-7 text-gray-700 dark:text-gray-300 text-justify" {...props}>
        {children}
      </p>
    ),
    a: ({ href, children, ...props }: any) => (
      <a
        href={href}
        className="text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 underline underline-offset-2 transition-colors"
        target={href?.startsWith('http') ? '_blank' : undefined}
        rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
        {...props}
      >
        {children}
      </a>
    ),
    ul: ({ children, ...props }: any) => (
      <ul className="list-disc list-outside mb-6 space-y-2 ml-6 text-gray-700 dark:text-gray-300" {...props}>
        {children}
      </ul>
    ),
    ol: ({ children, ...props }: any) => (
      <ol className="list-decimal list-outside mb-6 space-y-2 ml-6 text-gray-700 dark:text-gray-300" {...props}>
        {children}
      </ol>
    ),
    li: ({ children, ...props }: any) => (
      <li className="leading-6" {...props}>
        {children}
      </li>
    ),
    blockquote: ({ children, ...props }: any) => (
      <blockquote className="border-l-4 border-blue-500 pl-6 my-6 italic bg-blue-50 dark:bg-blue-900/20 py-4 text-gray-700 dark:text-gray-300 rounded-r-lg" {...props}>
        {children}
      </blockquote>
    ),
    table: ({ children, ...props }: any) => (
      <div className="overflow-x-auto mb-8 rounded-lg border border-gray-200 dark:border-gray-700">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700" {...props}>
          {children}
        </table>
      </div>
    ),
    thead: ({ children, ...props }: any) => (
      <thead className="bg-gray-50 dark:bg-gray-800/50" {...props}>
        {children}
      </thead>
    ),
    th: ({ children, ...props }: any) => (
      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider" {...props}>
        {children}
      </th>
    ),
    td: ({ children, ...props }: any) => (
      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300" {...props}>
        {children}
      </td>
    ),
    tbody: ({ children, ...props }: any) => (
      <tbody className="bg-white dark:bg-gray-900/50 divide-y divide-gray-200 dark:divide-gray-700" {...props}>
        {children}
      </tbody>
    ),
    pre: ({ children, ...props }: any) => (
      <div className="relative mb-6 not-prose responsive-table">
        <pre
          className="bg-gray-900 text-gray-100 p-4 sm:p-6 rounded-lg overflow-x-auto responsive-code leading-relaxed border border-gray-800 shadow-xl"
          style={{
            backgroundColor: '#111827',
            color: '#f3f4f6',
            borderColor: '#374151'
          }}
          {...props}
        >
          {children}
        </pre>
      </div>
    ),
    code: ({ className, children, ...props }: any) => {
      const match = /language-(\w+)/.exec(className || '')
      return match ? (
        <code
          className="font-mono text-sm"
          style={{
            color: '#f3f4f6',
            backgroundColor: 'transparent'
          }}
          {...props}
        >
          {children}
        </code>
      ) : (
        <code className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-sm font-mono text-pink-600 dark:text-pink-400" {...props}>
          {children}
        </code>
      )
    },
    hr: ({ ...props }: any) => (
      <hr className="border-gray-300 dark:border-gray-600 my-12" {...props} />
    ),
    img: ({ src, alt, ...props }: any) => (
      <img
        src={src}
        alt={alt}
        className="max-w-full h-auto rounded-lg shadow-lg my-8 border border-gray-200 dark:border-gray-700"
        {...props}
      />
    ),
    strong: ({ children, ...props }: any) => (
      <strong className="font-bold text-gray-900 dark:text-white" {...props}>
        {children}
      </strong>
    ),
    em: ({ children, ...props }: any) => (
      <em className="italic text-gray-800 dark:text-gray-200" {...props}>
        {children}
      </em>
    ),
    sup: ({ children, ...props }: any) => (
      <sup className="text-xs text-gray-500 dark:text-gray-400" {...props}>
        {children}
      </sup>
    ),
    sub: ({ children, ...props }: any) => (
      <sub className="text-xs text-gray-500 dark:text-gray-400" {...props}>
        {children}
      </sub>
    ),
  }), [])

  return (
    <div className={`prose prose-lg dark:prose-invert max-w-none ${className}`}>
      <style jsx global>{`
        .prose pre {
          background-color: #111827 !important;
          color: #f3f4f6 !important;
          border: 1px solid #374151 !important;
        }
        .prose pre code {
          background-color: transparent !important;
          color: #f3f4f6 !important;
          padding: 0 !important;
        }
        .prose [class*="language-"] {
          background-color: #111827 !important;
          color: #f3f4f6 !important;
        }
      `}</style>
      <ReactMarkdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={components}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  )
}
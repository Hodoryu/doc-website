'use client'

import { cn } from '@/lib/utils'
import { useEffect, useState } from 'react'
import { Hash } from 'lucide-react'

interface TocItem {
  id: string
  text: string
  level: number
}

interface PageTocProps {
  headings: TocItem[]
  className?: string
}

export default function PageToc({ headings, className }: PageTocProps) {
  const [activeId, setActiveId] = useState<string>('')

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id)
          }
        })
      },
      {
        rootMargin: '0px 0px -80% 0px'
      }
    )

    headings.forEach((heading) => {
      const element = document.getElementById(heading.id)
      if (element) {
        observer.observe(element)
      }
    })

    return () => {
      headings.forEach((heading) => {
        const element = document.getElementById(heading.id)
        if (element) {
          observer.unobserve(element)
        }
      })
    }
  }, [headings])

  if (headings.length === 0) {
    return null
  }

  const scrollToHeading = (id: string) => {
    const element = document.getElementById(id)
    if (element) {
      const offset = 80 // 导航栏高度偏移
      const elementPosition = element.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - offset

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      })
    }
  }

  return (
    <div className={cn('w-full sticky top-20 h-fit', className)}>
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 mx-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white mb-4">
          <Hash className="h-4 w-4" />
          <span>页面目录</span>
        </div>

        <nav className="space-y-1">
          {headings.map((heading) => {
            const isActive = activeId === heading.id
            const paddingLeft = (heading.level - 1) * 12 + 8

            return (
              <button
                key={heading.id}
                onClick={() => scrollToHeading(heading.id)}
                className={cn(
                  'w-full text-left py-2 px-3 text-sm rounded-lg transition-colors hover:bg-gray-100 dark:hover:bg-gray-700',
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white',
                  heading.level > 2 && 'text-xs'
                )}
                style={{ paddingLeft: `${paddingLeft}px` }}
              >
                {heading.text}
              </button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
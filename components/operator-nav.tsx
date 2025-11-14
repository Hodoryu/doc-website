'use client'

import { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'

interface OperatorInfo {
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

interface OperatorNavProps {
  operators: OperatorInfo[]
  className?: string
}

export default function OperatorNav({ operators, className }: OperatorNavProps) {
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

    // 观察算子主标题
    operators.forEach((operator) => {
      const element = document.getElementById(operator.anchor)
      if (element) {
        observer.observe(element)
      }
    })

    return () => {
      operators.forEach((operator) => {
        const element = document.getElementById(operator.anchor)
        if (element) {
          observer.unobserve(element)
        }
      })
    }
  }, [operators])

  const scrollToOperator = (anchorId: string) => {
    const element = document.getElementById(anchorId)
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

  if (operators.length === 0) {
    return null
  }

  return (
    <div className={cn('w-full sticky top-20 h-fit', className)}>
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 mx-4">
        <div className="text-sm font-semibold text-gray-900 dark:text-white mb-4">
          <span>算子库API</span>
        </div>

        <nav className="space-y-1">
          {operators.map((operator) => {
            const isActive = activeId === operator.anchor
            const operatorNumber = operator.title.split('.')[0]

            return (
              <button
                key={operator.id}
                onClick={() => scrollToOperator(operator.anchor)}
                className={cn(
                  'w-full text-left py-3 px-3 text-sm rounded-lg transition-colors hover:bg-gray-100 dark:hover:bg-gray-700 border border-transparent hover:border-gray-200 dark:hover:border-gray-600',
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium border-blue-200 dark:border-blue-700'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                )}
              >
                <div className="flex items-start gap-2">
                  <span className="text-xs font-mono bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded text-gray-500 dark:text-gray-400">
                    {operatorNumber}
                  </span>
                  <span className="flex-1 leading-tight">
                    {operator.title.substring(operator.title.indexOf('.') + 1).trim()}
                  </span>
                </div>
              </button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
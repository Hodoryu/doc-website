'use client'

import { useState, useEffect } from 'react'
import { List } from 'lucide-react'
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

interface OperatorSubsectionsProps {
  operators: OperatorInfo[]
  className?: string
}

export default function OperatorSubsections({ operators, className }: OperatorSubsectionsProps) {
  const [activeOperator, setActiveOperator] = useState<string>('')
  const [activeSubsection, setActiveSubsection] = useState<string>('')

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const elementId = entry.target.id

            // 首先检查是否是算子主标题
            const operator = operators.find(op => op.anchor === elementId)
            if (operator) {
              setActiveOperator(operator.id)
              setActiveSubsection('')
            } else {
              // 检查是否是子章节
              let foundSubsection = false
              for (const operator of operators) {
                const subsection = operator.subsections?.find(sub =>
                  `${operator.anchor}-${sub.anchor}` === elementId
                )
                if (subsection) {
                  setActiveOperator(operator.id)
                  setActiveSubsection(subsection.id)
                  foundSubsection = true
                  break
                }
              }

              if (!foundSubsection) {
                // 如果没有找到匹配的子章节，检查是否直接匹配子章节的anchor
                for (const operator of operators) {
                  const subsection = operator.subsections?.find(sub => sub.anchor === elementId)
                  if (subsection) {
                    setActiveOperator(operator.id)
                    setActiveSubsection(subsection.id)
                    foundSubsection = true
                    break
                  }
                }
              }
            }
          }
        })
      },
      {
        rootMargin: '0px 0px -60% 0px'
      }
    )

    // 观察所有算子主标题和子章节
    operators.forEach((operator) => {
      const mainElement = document.getElementById(operator.anchor)
      if (mainElement) {
        observer.observe(mainElement)
      }

      operator.subsections?.forEach((subsection) => {
        // 尝试两种可能的ID格式
        const fullId = `${operator.anchor}-${subsection.anchor}`
        const element1 = document.getElementById(fullId)
        if (element1) {
          observer.observe(element1)
        }

        const element2 = document.getElementById(subsection.anchor)
        if (element2 && fullId !== subsection.anchor) {
          observer.observe(element2)
        }
      })
    })

    return () => {
      operators.forEach((operator) => {
        const mainElement = document.getElementById(operator.anchor)
        if (mainElement) {
          observer.unobserve(mainElement)
        }

        operator.subsections?.forEach((subsection) => {
          const fullId = `${operator.anchor}-${subsection.anchor}`
          const element1 = document.getElementById(fullId)
          if (element1) {
            observer.unobserve(element1)
          }

          const element2 = document.getElementById(subsection.anchor)
          if (element2 && fullId !== subsection.anchor) {
            observer.unobserve(element2)
          }
        })
      })
    }
  }, [operators])

  const scrollToSubsection = (operator: OperatorInfo, subsection: { id: string; title: string; anchor: string }) => {
    // 尝试多种可能的元素ID
    const possibleIds = [
      subsection.anchor,
      `${operator.anchor}-${subsection.anchor}`,
      `${operator.anchor}-${subsection.id}`
    ]

    for (const id of possibleIds) {
      const element = document.getElementById(id)
      if (element) {
        const offset = 80 // 导航栏高度偏移
        const elementPosition = element.getBoundingClientRect().top
        const offsetPosition = elementPosition + window.pageYOffset - offset

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        })
        return
      }
    }
  }

  const currentOperator = operators.find(op => op.id === activeOperator)

  if (!currentOperator || !currentOperator.subsections || currentOperator.subsections.length === 0) {
    return null
  }

  return (
    <div className={cn('w-full sticky top-20 h-fit', className)}>
      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4 mx-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white mb-4">
          <List className="h-4 w-4" />
          <span>算子库API</span>
        </div>

        <div className="mb-3 pb-3 border-b border-gray-200 dark:border-gray-700">
          <div className="text-sm font-medium text-blue-600 dark:text-blue-400">
            {currentOperator.title}
          </div>
        </div>

        <nav className="space-y-1">
          {currentOperator.subsections.map((subsection) => {
            const isActive = activeSubsection === subsection.id

            return (
              <button
                key={subsection.id}
                onClick={() => scrollToSubsection(currentOperator, subsection)}
                className={cn(
                  'w-full text-left py-2 px-3 text-xs rounded-md transition-colors hover:bg-gray-100 dark:hover:bg-gray-700',
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                )}
              >
                {subsection.title}
              </button>
            )
          })}
        </nav>
      </div>
    </div>
  )
}
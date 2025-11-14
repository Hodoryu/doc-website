'use client'

import { useState, useEffect } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Version {
  version: string
  label: string
  isLatest?: boolean
}

interface VersionSelectorProps {
  className?: string
}

const versions: Version[] = [
  { version: 'v1.1', label: 'v1.1 (Latest)', isLatest: true },
  { version: 'v1.0', label: 'v1.0' },
  { version: 'v0.9', label: 'v0.9' },
]

export default function VersionSelector({ className }: VersionSelectorProps) {
  const [currentVersion, setCurrentVersion] = useState<string>('v1.1')
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    const handleClickOutside = () => setIsOpen(false)
    if (isOpen) {
      document.addEventListener('click', handleClickOutside)
      return () => document.removeEventListener('click', handleClickOutside)
    }
  }, [isOpen])

  const handleVersionChange = (version: string) => {
    setCurrentVersion(version)
    setIsOpen(false)

    // 这里可以添加版本切换逻辑，比如重定向到对应版本的文档
    // window.location.href = `/docs/${version}/${currentDoc}`
  }

  const currentVersionData = versions.find(v => v.version === currentVersion)

  return (
    <div className={cn('relative', className)}>
      <button
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen(!isOpen)
        }}
        className="flex items-center gap-2 px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
      >
        <span className="text-gray-700 dark:text-gray-300">
          {currentVersionData?.label}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-gray-500 transition-transform',
            isOpen && 'transform rotate-180'
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-48 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg z-50">
          <div className="py-1">
            {versions.map((version) => (
              <button
                key={version.version}
                onClick={() => handleVersionChange(version.version)}
                className={cn(
                  'w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors',
                  currentVersion === version.version
                    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                    : 'text-gray-700 dark:text-gray-300'
                )}
              >
                <div className="flex items-center justify-between">
                  <span>{version.label}</span>
                  {version.isLatest && (
                    <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 px-2 py-0.5 rounded-full">
                      Latest
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
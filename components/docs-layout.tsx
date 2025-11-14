'use client'

import { useState } from 'react'
import Sidebar from './sidebar'
import Navbar from './navbar'
import PageToc from './page-toc'
import OperatorNav from './operator-nav'
import OperatorSubsections from './operator-subsections'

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

interface DocsLayoutProps {
  children: React.ReactNode
  showSidebar?: boolean
  headings?: Array<{ id: string; text: string; level: number }>
  operators?: OperatorInfo[]
}

export default function DocsLayout({ children, showSidebar = true, headings, operators }: DocsLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Navbar
        onMenuClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        isMobileMenuOpen={isMobileMenuOpen}
      />

      <div className="flex">
        {/* 左侧栏 - 桌面端 */}
        {showSidebar && (
          <div className="hidden lg:block w-72 flex-shrink-0">
            {operators && operators.length > 0 ? (
              <OperatorNav operators={operators} />
            ) : (
              <Sidebar />
            )}
          </div>
        )}

        {/* 移动端侧栏 */}
        {showSidebar && (
          <div
            className={`fixed inset-0 z-50 lg:hidden ${
              isMobileMenuOpen ? 'block' : 'hidden'
            }`}
          >
            <div
              className="fixed inset-0 bg-black bg-opacity-50"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="fixed left-0 top-0 h-full w-72 bg-white dark:bg-gray-800 z-50">
              {operators && operators.length > 0 ? (
                <OperatorNav operators={operators} />
              ) : (
                <Sidebar />
              )}
            </div>
          </div>
        )}

        {/* 主内容区 - 自适应宽度 */}
        <div className="dynamic-content">
          <main className="responsive-container py-8">
            {children}
          </main>
        </div>

        {/* 右侧导航 - 桌面端，与左侧同宽 */}
        <div className="hidden xl:block w-72 flex-shrink-0">
          {operators && operators.length > 0 ? (
            <OperatorSubsections operators={operators} />
          ) : headings && headings.length > 0 ? (
            <PageToc headings={headings} />
          ) : null}
        </div>
      </div>
    </div>
  )
}
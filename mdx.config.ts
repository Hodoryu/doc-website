import type { MDXComponents } from 'mdx/types'
import React from 'react'
import 'katex/dist/katex.min.css'

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...components,
    // Since we're using custom MdxContent component, we don't need to define components here
  }
}
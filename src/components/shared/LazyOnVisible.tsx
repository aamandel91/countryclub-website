'use client'

import React, { useEffect, useRef, useState } from 'react'

/**
 * Defers rendering (and therefore any `next/dynamic` code-loading inside)
 * until the container scrolls near the viewport. Use for below-the-fold
 * widgets with no SEO-relevant text — e.g. charts — so their bundles don't
 * download and execute during the initial page load window that Core Web
 * Vitals measures. `placeholder` should match the eventual content's height
 * to avoid layout shift.
 */
const LazyOnVisible = ({
  children,
  placeholder,
  rootMargin = '400px'
}: {
  children: React.ReactNode
  placeholder: React.ReactNode
  rootMargin?: string
}) => {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return undefined
    // No IntersectionObserver (very old browsers): just render.
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [rootMargin])

  return <div ref={ref}>{visible ? children : placeholder}</div>
}

export default LazyOnVisible

'use client'

import React from 'react'

/**
 * Client wrapper that lazy-loads the real <MarketTrendsChart> (which pulls in
 * recharts ~120KB gzipped). City / neighborhood pages render this widget below
 * the fold, so deferring the chart bundle keeps the initial page load smaller
 * and improves Core Web Vitals on the SEO pages Google crawls most.
 *
 * Why this wrapper exists:
 *   `MarketTrendsWidget` is an async Server Component. Server Components can't
 *   call `dynamic({ ssr: false })` directly. The fix is a thin Client
 *   Component (this file) that does the dynamic import on the browser side.
 */
import dynamic from 'next/dynamic'

import { Skeleton } from '@mui/material'

import LazyOnVisible from '@shared/LazyOnVisible'

import { type MarketTrendsData } from './utils'

const MarketTrendsChart = dynamic(() => import('./MarketTrendsChart'), {
  ssr: false,
  loading: () => (
    <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 1 }} />
  )
})

interface Props {
  data: MarketTrendsData[]
  showDaysOnMarket?: boolean
  height?: number
}

// Rendering is additionally gated on viewport visibility: a mounted
// `dynamic()` component starts downloading its chunk immediately after
// hydration, which put recharts back into the load window on city pages.
// With the gate, the chart bundle only downloads when the user scrolls near.
const MarketTrendsChartLazy: React.FC<Props> = (props) => {
  return (
    <LazyOnVisible
      placeholder={
        <Skeleton
          variant="rectangular"
          height={props.height ?? 400}
          sx={{ borderRadius: 1 }}
        />
      }
    >
      <MarketTrendsChart {...props} />
    </LazyOnVisible>
  )
}

export default MarketTrendsChartLazy
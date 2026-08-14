/**
 * /recently-reduced (roadmap T49) — actives ranked by biggest price drop,
 * server-rendered with a visible refresh timestamp.
 */

import type { Metadata } from 'next'

import FreshnessPageView from '@/components/pages/freshness/FreshnessPageView'
import { tenant } from '@/configs/tenant.config'

import {
  fetchRecentlyReduced,
  formatRefreshedAt
} from 'services/freshness'

export const revalidate = 1800

export const metadata: Metadata = {
  title: 'Recently Reduced Homes for Sale',
  description: `Homes for sale with recent price reductions, ranked by the biggest drops. Updated throughout the day on ${tenant.brand.siteName}.`,
  alternates: { canonical: `${tenant.brand.siteUrl}/recently-reduced` }
}

const formatDrop = (amount: number): string => {
  if (amount >= 1_000_000) {
    const millions = Math.round((amount / 1_000_000) * 10) / 10
    return `-$${String(millions).replace(/\.0$/, '')}M`
  }
  if (amount >= 1_000) return `-$${Math.round(amount / 1_000)}K`
  return `-$${Math.round(amount)}`
}

export default async function RecentlyReducedPage() {
  const reduced = await fetchRecentlyReduced(48)

  return (
    <FreshnessPageView
      title="Recently Reduced Homes"
      intro="Active listings whose price just dropped, ranked by the size of the reduction."
      refreshedAt={formatRefreshedAt()}
      cards={reduced.map(({ property, reduction }) => ({
        property,
        badge: `REDUCED ${formatDrop(reduction)}`
      }))}
      emptyMessage="No recent price reductions right now — check back soon."
    />
  )
}

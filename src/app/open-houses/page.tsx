/**
 * /open-houses (roadmap T49) — actives with an open house in the next 7
 * days, server-rendered with a visible refresh timestamp.
 */

import type { Metadata } from 'next'

import FreshnessPageView from '@/components/pages/freshness/FreshnessPageView'
import { tenant } from '@/configs/tenant.config'

import { fetchOpenHouses, formatRefreshedAt } from 'services/freshness'

export const revalidate = 1800

export const metadata: Metadata = {
  title: 'Open Houses This Week',
  description: `Homes for sale with open houses scheduled in the next 7 days. Updated throughout the day on ${tenant.brand.siteName}.`,
  alternates: { canonical: `${tenant.brand.siteUrl}/open-houses` }
}

const upcomingOpenHouseBadge = (openHouse: unknown): string | undefined => {
  if (!openHouse || typeof openHouse !== 'object') return undefined
  const entries = Object.values(openHouse) as Array<{
    date?: string | null
  }>
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const upcoming = entries
    .map((entry) => (entry?.date ? new Date(entry.date) : null))
    .filter((d): d is Date => d !== null && !isNaN(d.getTime()) && d >= today)
    .sort((a, b) => a.getTime() - b.getTime())[0]
  if (!upcoming) return undefined
  return `OPEN ${upcoming
    .toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
    .toUpperCase()}`
}

export default async function OpenHousesPage() {
  const listings = await fetchOpenHouses(48, 7)

  return (
    <FreshnessPageView
      title="Open Houses This Week"
      intro="Every home with an open house scheduled over the next 7 days."
      refreshedAt={formatRefreshedAt()}
      cards={listings.map((property) => {
        const badge = upcomingOpenHouseBadge(property.openHouse)
        return badge ? { property, badge } : { property }
      })}
      emptyMessage="No open houses scheduled this week — check back soon."
    />
  )
}

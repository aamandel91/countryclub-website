import { FEATURED_CLUBS, type ClubStatsMap } from '@/configs/clubs'

import { fetchClubStats } from './pageGeneration'

/**
 * Server-side: fetch live listing stats for every featured club, keyed by
 * club slug. Individual failures degrade to zeroed entries (cards hide the
 * stats row), so this always resolves.
 */
export async function fetchFeaturedClubStats(): Promise<ClubStatsMap> {
  const entries = await Promise.all(
    FEATURED_CLUBS.map(async (club) => {
      const stats = await fetchClubStats(club.city, club.name)
      return [
        club.slug,
        {
          count: stats.count,
          med: stats.med,
          avg: stats.avg,
          ppsf: stats.ppsfAvg
        }
      ] as const
    })
  )
  return Object.fromEntries(entries)
}

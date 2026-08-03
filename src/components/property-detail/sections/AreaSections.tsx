'use client'

import dynamic from 'next/dynamic'

import { Skeleton } from '@mui/material'

import type {
  AreaDemographics,
  AreaMarketStats,
  AreaSchool
} from './areaDataFetch'

// Client-side lazy boundary for the heavy area sections. This MUST live in a
// client component: `next/dynamic` called from a server component (as
// AboutTheArea previously did) does not code-split the client bundle — Next
// registers the dynamically imported client components as eager entries, so
// recharts landed in the initial JS of every property/city/CMS page. From a
// client component the imports become true async chunks that load after
// hydration.
const NeighborhoodDemographics = dynamic(
  () => import('./NeighborhoodDemographics'),
  {
    loading: () => (
      <Skeleton
        variant="rectangular"
        height={180}
        sx={{ mb: 3, borderRadius: 1 }}
      />
    )
  }
)

const LocalSchools = dynamic(() => import('./LocalSchools'), {
  loading: () => (
    <Skeleton
      variant="rectangular"
      height={240}
      sx={{ mb: 3, borderRadius: 1 }}
    />
  )
})

const MarketStatistics = dynamic(() => import('./MarketStatistics'), {
  loading: () => (
    <Skeleton
      variant="rectangular"
      height={320}
      sx={{ mb: 3, borderRadius: 1 }}
    />
  )
})

interface AreaSectionsProps {
  cityName?: string
  coordinates?: { lat: number; lng: number }
  demographics: AreaDemographics | null
  schools: AreaSchool[] | null
  marketStats: AreaMarketStats | null
}

const AreaSections = ({
  cityName,
  coordinates,
  demographics,
  schools,
  marketStats
}: AreaSectionsProps) => (
  <>
    {demographics && (
      <NeighborhoodDemographics
        cityName={cityName}
        coordinates={coordinates}
        initialData={demographics}
      />
    )}
    {schools && schools.length > 0 && (
      <LocalSchools coordinates={coordinates} initialData={schools} />
    )}
    {marketStats && (
      <MarketStatistics cityName={cityName} initialData={marketStats} />
    )}
  </>
)

export default AreaSections

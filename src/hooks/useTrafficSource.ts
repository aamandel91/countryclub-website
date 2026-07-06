import { useEffect, useState } from 'react'

import {
  getPropertyViewCount,
  getTrafficSource,
  incrementPropertyViewCount,
  initializeTrafficTracking,
  isOrganicTraffic,
  isPpcTraffic
} from '@/utils/trafficSource'

import type { TrafficSourceData } from 'utils/trafficSource'

/**
 * Hook for accessing traffic source data
 */
export function useTrafficSource() {
  const [trafficSource, setTrafficSource] = useState<TrafficSourceData | null>(
    null
  )
  const [isLoaded, setIsLoaded] = useState(false)

  useEffect(() => {
    // Initialize traffic tracking on first load
    initializeTrafficTracking()

    // Get the traffic source data
    const data = getTrafficSource()
    setTrafficSource(data)
    setIsLoaded(true)
  }, [])

  return {
    trafficSource,
    isLoaded,
    isPpc: trafficSource?.trafficType === 'ppc',
    isOrganic: trafficSource?.trafficType === 'organic',
    isDirect: trafficSource?.trafficType === 'direct'
  }
}

/**
 * Hook for tracking property views and determining if registration should be shown
 */
export function usePropertyViewTracking() {
  const [viewCount, setViewCount] = useState(0)
  const [shouldShowRegistration, setShouldShowRegistration] = useState(false)
  const [ppcThreshold, setPpcThreshold] = useState(1) // Default: show on 1st view for PPC
  const [organicThreshold, setOrganicThreshold] = useState(4) // Default: show on 4th view for organic
  const [ppcEnabled, setPpcEnabled] = useState(true)
  const [organicEnabled, setOrganicEnabled] = useState(true)
  const { isPpc, isOrganic, isLoaded } = useTrafficSource()

  // Fetch registration settings from the public backend endpoint
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/settings/registration`
        )
        if (!res.ok) return
        const { ppc, organic } = await res.json()

        if (ppc?.viewThreshold !== undefined) {
          setPpcThreshold(ppc.viewThreshold)
        }
        if (ppc?.enabled !== undefined) {
          setPpcEnabled(ppc.enabled)
        }
        if (organic?.viewThreshold !== undefined) {
          setOrganicThreshold(organic.viewThreshold)
        }
        if (organic?.enabled !== undefined) {
          setOrganicEnabled(organic.enabled)
        }
      } catch (error) {
        console.error('Failed to fetch registration settings:', error)
        // Keep default values on error
      }
    }

    fetchSettings()
  }, [])

  useEffect(() => {
    if (!isLoaded) return

    const currentCount = getPropertyViewCount()
    setViewCount(currentCount)

    // Don't show modal on initial load (currentCount = 0)
    // Modal will be shown after trackPropertyView is called
  }, [isLoaded, isPpc, isOrganic])

  const trackPropertyView = () => {
    const newCount = incrementPropertyViewCount()
    setViewCount(newCount)

    // Show registration based on traffic type, threshold, and enabled flag
    if (isPpc && ppcEnabled && newCount === ppcThreshold) {
      setShouldShowRegistration(true)
    } else if (isOrganic && organicEnabled && newCount === organicThreshold) {
      setShouldShowRegistration(true)
    }
  }

  const dismissRegistration = () => {
    setShouldShowRegistration(false)
  }

  return {
    viewCount,
    shouldShowRegistration,
    trackPropertyView,
    dismissRegistration,
    isPpc,
    isOrganic,
    isRequiredRegistration: isPpc, // PPC requires registration, organic is optional
    ppcThreshold,
    organicThreshold
  }
}

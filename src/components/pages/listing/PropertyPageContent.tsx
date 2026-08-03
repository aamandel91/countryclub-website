'use client'

import React, { useEffect } from 'react'
import dynamic from 'next/dynamic'

import { Box, Container, Skeleton, Stack } from '@mui/material'

import { DetailsContainer } from '@shared/Containers'
import LazyDialog from '@shared/Dialogs/LazyDialog'

// Gallery dialogs are interaction-only: load their chunks on first open via
// LazyDialog instead of shipping them in the listing page's initial JS.
const GalleryDialog = dynamic(() => import('@shared/Dialogs/GalleryDialog'), {
  ssr: false
})
const SlideshowDialog = dynamic(
  () => import('@shared/Dialogs/SlideshowDialog'),
  { ssr: false }
)
const FullscreenRibbonDialog = dynamic(
  () => import('@shared/Dialogs/FullscreenRibbonDialog'),
  { ssr: false }
)
const FullscreenGalleryDialog = dynamic(
  () => import('@shared/Dialogs/FullscreenGalleryDialog'),
  { ssr: false }
)

import { type HistoryItemType } from 'services/API'
import { useFeatures } from 'providers/FeaturesProvider'
import MapOptionsProvider from 'providers/MapOptionsProvider'
import { useProperty } from 'providers/PropertyProvider'
import { useUser } from 'providers/UserProvider'
import useAnalytics from 'hooks/useAnalytics'

import {
  AppliancesDetails,
  ExpensesDetails,
  ExteriorDetails,
  FeaturesDetails,
  HoaLocationSchoolsDetails,
  HomeDescription,
  HomeHeaderInfo,
  MlsDisclaimer,
  MlsSourceAttribution,
  NavigationBar,
  NeighborhoodDetails,
  PropertyGallery,
  PropertyHistoryCard,
  PropertyUnitInfoDetails,
  RoomsDetails,
  Sidebar,
  SimilarPropertyCarousel,
  SummaryDetails,
  UtilitiesDetails
} from './components'

const HomeMap = dynamic(() => import('./components/HomeMap'), {
  ssr: false,
  loading: () => (
    <Skeleton variant="rectangular" height={400} sx={{ borderRadius: 1 }} />
  )
})

const PropertyPageContent = ({
  embedded = false,
  mapType = 'interactive',
  transactionHistory
}: {
  embedded?: boolean
  mapType?: 'interactive' | 'static'
  transactionHistory?: HistoryItemType[]
}) => {
  const trackEvent = useAnalytics()
  const { agentRole } = useUser()
  const features = useFeatures()
  const { similarProperties, property } = useProperty()

  useEffect(() => {
    trackEvent('view_property_page', {
      mls: property.mlsNumber,
      boardId: property.boardId
    })
  }, [])

  if (features.pdpMapProvider === 'google') {
    // eslint-disable-next-line no-param-reassign
    mapType = 'static'
    // WARN: Google Maps only supports static maps for now.
    // Should be extended in the future.
  }

  return (
    <Stack spacing={2} pb={4}>
      <Container>
        <PropertyGallery />
      </Container>

      <NavigationBar embedded={embedded} />

      <Container>
        <Stack
          spacing={4}
          width="100%"
          alignItems="flex-start"
          justifyContent="space-between"
          direction={{ xs: 'column', md: 'row' }}
        >
          <Stack spacing={4} sx={{ flex: 1, width: '100%' }}>
            <HomeHeaderInfo />

            <DetailsContainer>
              <Stack spacing={{ xs: 4, sm: 6 }}>
                <HomeDescription />

                <MlsSourceAttribution />

                {mapType === 'static' ? (
                  <HomeMap type={mapType} />
                ) : (
                  <MapOptionsProvider layout="map" style="hybrid">
                    <HomeMap />
                  </MapOptionsProvider>
                )}
                <SummaryDetails />
              </Stack>
            </DetailsContainer>

            <PropertyUnitInfoDetails />

            <FeaturesDetails />

            <AppliancesDetails />

            <ExteriorDetails />

            <HoaLocationSchoolsDetails />

            <ExpensesDetails />

            <UtilitiesDetails />

            <RoomsDetails />

            <NeighborhoodDetails />

            <PropertyHistoryCard transactionHistory={transactionHistory} />

            <MlsDisclaimer />
          </Stack>

          {features.pdpSidebar && !agentRole && (
            <Box
              sx={{
                top: 32 + (embedded ? 52 : 60),
                // 32px is the offset between content containers
                // 52 / 60px is the height of the NavigationBar wheither it's embedded or not
                minWidth: 276,
                flexShrink: 0, // badly formatted content from the main column tries to push the sidebar out of the screen
                width: { xs: '100%', md: 276 },
                position: { xs: 'static', md: 'sticky' },
                '& .MuiPaper-root': {
                  height: 'auto'
                }
              }}
            >
              <Sidebar />
            </Box>
          )}
        </Stack>

        {features.pdpGridGallery && (
          <LazyDialog name="gallery">
            <GalleryDialog />
          </LazyDialog>
        )}
        {features.pdpSlideshow && (
          <LazyDialog name="slideshow">
            <SlideshowDialog />
          </LazyDialog>
        )}
        {features.pdpFullscreenGallery && (
          <LazyDialog name="fullscreen-ribbon">
            <FullscreenRibbonDialog />
          </LazyDialog>
        )}
        {features.pdpFullscreenGallery && (
          <LazyDialog name="fullscreen-gallery">
            <FullscreenGalleryDialog />
          </LazyDialog>
        )}
      </Container>
      <SimilarPropertyCarousel properties={similarProperties} />
    </Stack>
  )
}

export default PropertyPageContent

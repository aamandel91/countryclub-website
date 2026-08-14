'use client'

import React, { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { usePathname } from 'next/navigation'

import { Box, Container, Skeleton, Snackbar } from '@mui/material'

import { useRecentlyViewed } from '@/hooks/useRecentlyViewed'
import { trackPropertyView } from '@/utils/analytics'
import {
  ssTrackPropertyView,
  ssTrackSavedProperty
} from '@/utils/suresendTracking'

import {
  APIContact,
  type HistoryItemType,
  type PlacesResponse,
  type Property
} from 'services/API'
import { useFavorites } from 'providers/FavoritesProvider'
import useSnackbar from 'hooks/useSnackbar'
import { extractErrorMessage } from 'utils/errors'
import { getCDNPath } from 'utils/urls'

import MobileContactBar from '../MobileContactBar'
import Property3DTour from '../Property3DTour'
import type { ContactFormData } from '../PropertyContactForm'
import PropertyNeighborhood from '../PropertyNeighborhood'
import SimilarProperties from '../SimilarProperties'

import CurbFacts from './CurbFacts'
import CurbFaq from './CurbFaq'
import CurbHero from './CurbHero'
import CurbHistoryTable from './CurbHistoryTable'
import CurbListingHeader from './CurbListingHeader'
import CurbOverview from './CurbOverview'
import CurbSection from './CurbSection'
import CurbSectionNav from './CurbSectionNav'
import CurbSidebar from './CurbSidebar'
import CurbSoldSimilars from './CurbSoldSimilars'
import CurbThemeProvider from './CurbThemeProvider'
import CurbTopBar from './CurbTopBar'
import { curb } from './tokens'

const sectionSkeleton = (height: number) => (
  <Skeleton
    variant="rectangular"
    height={height}
    sx={{ borderRadius: `${curb.radiusLg}px` }}
  />
)

const WalkScore = dynamic(() => import('../WalkScore'), {
  ssr: false,
  loading: () => sectionSkeleton(200)
})

// SSR'd so nearby place names land in the server HTML when the page
// provides server-fetched data (roadmap T3).
const NearbyPlaces = dynamic(() => import('../NearbyPlaces'), {
  loading: () => sectionSkeleton(300)
})

const PropertyMarketStats = dynamic(() => import('../PropertyMarketStats'), {
  loading: () => sectionSkeleton(300)
})

const PropertyMortgageCalculator = dynamic(
  () => import('../PropertyMortgageCalculator'),
  { ssr: false, loading: () => sectionSkeleton(500) }
)

interface CurbPropertyDetailLayoutProps {
  property: Property
  similarProperties?: Property[]
  marketStats?: any
  defaultInterestRate?: number
  transactionHistory?: HistoryItemType[]
  nearbyPlaces?: PlacesResponse | null
  soldSimilars?: Property[]
}

const NAV_SECTIONS = [
  { id: 'overview', label: 'Overview' },
  { id: 'history', label: 'History' },
  { id: 'details', label: 'Details' },
  { id: 'walkability', label: 'Walkability' },
  { id: 'neighborhood', label: 'Neighborhood' },
  { id: 'market', label: 'Market Insights' },
  { id: 'faq', label: 'FAQ' },
  { id: 'calculator', label: 'Calculator' },
  { id: 'nearby', label: 'Nearby Listings' },
  { id: 'sold-nearby', label: 'Recently Sold' }
]

// Curbscout-style property details page: sticky top bar, breadcrumb + photo
// mosaic hero, two-column body with sticky sidebar, sticky section nav.
const CurbPropertyDetailLayout: React.FC<CurbPropertyDetailLayoutProps> = ({
  property,
  similarProperties = [],
  marketStats,
  defaultInterestRate = 7.0,
  transactionHistory,
  nearbyPlaces,
  soldSimilars = []
}) => {
  const { toggle: toggleFavorite, find: findFavorite } = useFavorites()
  const { addProperty: addToRecentlyViewed } = useRecentlyViewed()
  const { showSnackbar } = useSnackbar()
  const [snackbarOpen, setSnackbarOpen] = useState(false)
  const pathname = usePathname()

  const isFavorited = Boolean(findFavorite(property))

  useEffect(() => {
    addToRecentlyViewed(property)
    trackPropertyView(property)

    const street =
      `${property.address?.streetNumber || ''} ${property.address?.streetName || ''} ${property.address?.streetSuffix || ''}`.trim()
    ssTrackPropertyView({
      mlsNumber: property.mlsNumber,
      street,
      city: property.address?.city || '',
      state: property.address?.state || '',
      zipCode: property.address?.zip || '',
      price: property.listPrice ? parseFloat(property.listPrice) : 0,
      bedrooms: property.details?.numBedrooms || '0',
      bathrooms: property.details?.numBathrooms || '0',
      squareFeet: property.details?.sqft || '0',
      lotSize: property.lot?.acres?.toString() || '',
      propertyType: property.details?.propertyType || '',
      forRent: false
    })
  }, [property.mlsNumber])

  const photos =
    property.images?.map((imgUrl) =>
      imgUrl
        ? imgUrl.startsWith('http')
          ? imgUrl
          : getCDNPath(imgUrl, 'large')
        : ''
    ) || []

  const address = {
    street:
      `${property.address?.streetNumber || ''} ${property.address?.streetName || ''} ${property.address?.streetSuffix || ''}`.trim(),
    city: property.address?.city || '',
    state: property.address?.state || '',
    zip: property.address?.zip || ''
  }
  const propertyAddress = `${address.street}, ${address.city}, ${address.state} ${address.zip}`

  const agent =
    property.agents && property.agents.length > 0
      ? {
          name: property.agents[0].name || undefined,
          phone:
            property.agents[0].phones && property.agents[0].phones.length > 0
              ? String(property.agents[0].phones[0])
              : undefined,
          email: undefined,
          photo:
            property.agents[0].photo?.large || property.agents[0].photo?.small,
          license: undefined
        }
      : undefined

  const price = property.listPrice ? parseFloat(property.listPrice) : 0
  const taxes = property.taxes?.annualAmount ?? 0
  const hoa = property.condominium?.fees?.maintenance
    ? parseFloat(property.condominium.fees.maintenance)
    : property.condominium?.maintenance
      ? parseFloat(String(property.condominium.maintenance))
      : 0

  const isActiveListing = ['a', 'active'].includes(
    (property.status || '').toLowerCase()
  )
  // Badge over the hero photo for anything that isn't a plain active listing.
  const heroStatusBadge = !isActiveListing
    ? 'OFF MARKET'
    : property.lastStatus === 'Pc'
      ? 'PRICE CHANGE'
      : undefined

  const handleContactSubmit = async (formData: ContactFormData) => {
    try {
      await APIContact.submit({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        message: formData.message,
        mlsNumber: property.mlsNumber
      })
      showSnackbar('Message has been sent', 'success')
    } catch (error) {
      showSnackbar(extractErrorMessage(error), 'error')
      throw error
    }
  }

  const handleSave = () => {
    const favoriteId = findFavorite(property)
    if (!favoriteId) {
      ssTrackSavedProperty({
        mlsNumber: property.mlsNumber,
        street: address.street,
        city: address.city,
        state: address.state,
        zipCode: address.zip,
        price
      })
    }
    toggleFavorite(property)
  }

  const handleShare = async () => {
    const url = window.location.href
    if (navigator.share) {
      try {
        await navigator.share({
          title: propertyAddress,
          text: `Check out this property: ${propertyAddress}`,
          url
        })
        return
      } catch {
        // User cancelled or share failed — fall through to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(url)
      setSnackbarOpen(true)
    } catch {
      // Clipboard API unavailable
    }
  }

  const handleStartOffer = () => {
    const homesSlug = pathname.split('/homes/')[1]
    if (homesSlug) {
      window.location.href = `/homes/${homesSlug.split('/')[0]}/offer`
      return
    }
    const listingSlug = pathname.split('/listing/')[1]
    if (listingSlug) {
      window.location.href = `/listing/${listingSlug.split('/')[0]}/offer`
    }
  }

  const virtualTourUrl = property.details?.virtualTourUrl
  const neighborhood = property.address?.neighborhood
  const areaName = neighborhood || address.city
  const lat = property.map?.latitude || 0
  const lng = property.map?.longitude || 0

  return (
    <CurbThemeProvider>
      <Box sx={{ bgcolor: curb.bg, minHeight: '100vh' }}>
        {/* NOTE: HiddenPropertyDescription intentionally not rendered here —
            hidden crawler-only text is a spam-policy risk (roadmap T2). The
            description renders visibly in CurbOverview. */}
        <CurbTopBar address={propertyAddress} />

        <Container maxWidth="xl" sx={{ pb: { xs: 12, lg: 6 } }}>
          <CurbHero
            property={property}
            photos={photos}
            address={address}
            statusBadge={heroStatusBadge}
          />

          {/* Two-column body */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', lg: '1fr 389px' },
              gap: { xs: 0, lg: 5 },
              alignItems: 'start'
            }}
          >
            {/* Main column */}
            <Box sx={{ minWidth: 0 }}>
              <CurbListingHeader property={property} address={address} />

              <Box sx={{ mt: 3 }}>
                <CurbSectionNav sections={NAV_SECTIONS} />
              </Box>

              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <CurbOverview property={property} />

                {virtualTourUrl && (
                  <Property3DTour
                    virtualTourUrl={virtualTourUrl}
                    propertyAddress={propertyAddress}
                  />
                )}

                <CurbHistoryTable
                  property={property}
                  transactionHistory={transactionHistory}
                  addressLabel={address.street}
                />

                <CurbFacts property={property} addressLabel={address.street} />

                <CurbSection
                  id="walkability"
                  eyebrow="Getting Around"
                  title={`Walkability near ${address.street}`}
                  bare
                >
                  <WalkScore lat={lat} lng={lng} address={propertyAddress} />
                </CurbSection>

                <CurbSection
                  id="neighborhood"
                  eyebrow="The Area"
                  title={
                    neighborhood
                      ? `Neighborhood: ${neighborhood}`
                      : `Around ${address.city}`
                  }
                  bare
                >
                  <Box
                    sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}
                  >
                    <PropertyNeighborhood
                      neighborhood={neighborhood}
                      city={address.city}
                      state={address.state}
                      zip={address.zip}
                    />
                    <NearbyPlaces
                      lat={lat}
                      lng={lng}
                      address={propertyAddress}
                      initialData={nearbyPlaces}
                    />
                  </Box>
                </CurbSection>

                {marketStats && (
                  <CurbSection
                    id="market"
                    eyebrow="Market Insights"
                    title={`What the ${areaName} market is doing`}
                    bare
                  >
                    <PropertyMarketStats
                      neighborhood={neighborhood}
                      city={address.city}
                      state={address.state}
                      stats={marketStats}
                    />
                  </CurbSection>
                )}

                <CurbFaq property={property} marketStats={marketStats} />

                <CurbSection
                  id="calculator"
                  eyebrow="Financing"
                  title={`Payment calculator for ${address.street}`}
                  bare
                >
                  <PropertyMortgageCalculator
                    price={price}
                    defaultInterestRate={defaultInterestRate}
                    propertyTaxes={taxes}
                    hoaMonthly={hoa}
                  />
                </CurbSection>

                <CurbSection
                  id="nearby"
                  eyebrow="Nearby Listings"
                  title={`Properties near ${propertyAddress}`}
                  bare
                >
                  {similarProperties.length > 0 ? (
                    <SimilarProperties
                      properties={similarProperties}
                      currentPropertyMls={property.mlsNumber}
                      city={address.city}
                      state={address.state}
                      address={propertyAddress}
                      zipCode={address.zip}
                      propertyType={property.details?.propertyType}
                    />
                  ) : (
                    <Box sx={{ py: 3, color: curb.muted, fontSize: 15 }}>
                      No nearby listings found at this time.
                    </Box>
                  )}
                </CurbSection>

                <CurbSoldSimilars
                  properties={soldSimilars}
                  addressLabel={address.street}
                />
              </Box>
            </Box>

            {/* Sticky sidebar (desktop only) */}
            <Box
              id="contact-form"
              sx={{
                display: { xs: 'none', lg: 'block' },
                position: 'sticky',
                top: 64,
                pt: 3
              }}
            >
              <CurbSidebar
                propertyAddress={propertyAddress}
                agent={agent}
                isSaved={isFavorited}
                showOffer={isActiveListing}
                onSave={handleSave}
                onShare={handleShare}
                onStartOffer={handleStartOffer}
                onSubmit={handleContactSubmit}
              />
            </Box>
          </Box>
        </Container>

        {/* Mobile sticky contact bar + modal */}
        <MobileContactBar
          propertyAddress={propertyAddress}
          agent={agent}
          onSubmit={handleContactSubmit}
        />

        <Snackbar
          open={snackbarOpen}
          autoHideDuration={3000}
          onClose={() => setSnackbarOpen(false)}
          message="Link copied!"
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        />
      </Box>
    </CurbThemeProvider>
  )
}

export default CurbPropertyDetailLayout

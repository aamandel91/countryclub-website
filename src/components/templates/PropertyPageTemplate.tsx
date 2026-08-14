'use client'

import React, { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'

import { Box } from '@mui/material'

import CurbPropertyDetailLayout from '@/components/property-detail/curb/CurbPropertyDetailLayout'
import { usePropertyViewTracking } from '@/hooks/useTrafficSource'

import {
  type HistoryItemType,
  type PlacesResponse,
  type Property
} from 'services/API'
import { useFeatures } from 'providers/FeaturesProvider'
import PropertyDetailsProvider from 'providers/PropertyDetailsProvider'
import PropertyProvider from 'providers/PropertyProvider'
import { useUser } from 'providers/UserProvider'

import PageTemplate from './PageTemplate'

// The registration gate carries the auth/signup form stack (react-hook-form,
// Joi validators, libphonenumber) — load it only once the view-tracking hook
// actually asks to show it, so anonymous property views don't pay for it in
// the initial bundle.
const PropertyRegistrationDialog = dynamic(
  () => import('@/components/shared/Dialogs/PropertyRegistrationDialog'),
  { ssr: false }
)

interface PropertyPageTemplateProps {
  property: Property
  similarProperties?: Property[]
  marketStats?: any
  transactionHistory?: HistoryItemType[]
  nearbyPlaces?: PlacesResponse | null
  soldSimilars?: Property[]
}

const PropertyPageTemplate = ({
  property,
  similarProperties,
  marketStats,
  transactionHistory,
  nearbyPlaces,
  soldSimilars
}: PropertyPageTemplateProps) => {
  const features = useFeatures()
  const noHeader = !features.pdpHeader
  const { profile: user } = useUser()

  const {
    shouldShowRegistration,
    trackPropertyView,
    dismissRegistration,
    isRequiredRegistration
  } = usePropertyViewTracking()

  // Track property view on mount
  useEffect(() => {
    if (!user) {
      trackPropertyView()
    }
  }, [user])

  // Mount (and thereby code-load) the registration dialog the first time it
  // becomes visible, then keep it mounted so the close animation works.
  const [registrationMounted, setRegistrationMounted] = useState(false)
  useEffect(() => {
    if (shouldShowRegistration) setRegistrationMounted(true)
  }, [shouldShowRegistration])

  const propertyAddress = property.address
    ? `${[property.address.streetNumber, property.address.streetName, property.address.streetSuffix].filter(Boolean).join(' ')}, ${property.address.city}, ${property.address.state} ${property.address.zip}`
    : 'this property'

  return (
    <PageTemplate noHeader={noHeader}>
      <PropertyProvider property={property}>
        <PropertyDetailsProvider property={property}>
          <CurbPropertyDetailLayout
            property={property}
            similarProperties={similarProperties}
            marketStats={marketStats}
            transactionHistory={transactionHistory}
            nearbyPlaces={nearbyPlaces}
            soldSimilars={soldSimilars}
          />
        </PropertyDetailsProvider>
      </PropertyProvider>

      {/* Show registration modal for non-authenticated users */}
      {!user && registrationMounted && (
        <PropertyRegistrationDialog
          open={shouldShowRegistration}
          onClose={dismissRegistration}
          isRequired={isRequiredRegistration}
          propertyAddress={propertyAddress}
        />
      )}
    </PageTemplate>
  )
}

export default PropertyPageTemplate

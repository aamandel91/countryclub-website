import React from 'react'
import type { Metadata } from 'next'

// Direct import: the '@templates' barrel re-exports every page template
// (property, dashboard, ...), whose static imports would otherwise land in
// the homepage bundle.
import PageTemplate from '@/components/templates/PageTemplate'
import { siteSettings } from '@/configs/defaults/site-settings'
import { tenant } from '@/configs/tenant.config'
import HomePageContent from '@pages/home'
import StructuredData from '@shared/StructuredData'

import { fetchFeaturedClubStats } from 'services/clubStats'
import {
  breadcrumbSchema,
  organizationSchema,
  websiteSearchSchema
} from 'utils/structuredData'

// NOTE: when the `rootPage` feature is set to 'estimate', middleware.ts
// rewrites '/' to the estimate route before this module is ever hit — the
// estimate page then serves its own content and metadata. Keeping the
// estimate page out of this module's import graph matters: importing it here
// (even behind `await import()`) registers its entire client bundle
// (recharts, date pickers, the property templates, ...) on the homepage.
export const generateMetadata = async (): Promise<Metadata> => {
  return {
    title:
      siteSettings.metaTitle ||
      `${tenant.brand.siteName} - Find Your Dream Home in Florida`,
    description:
      siteSettings.metaDescription ||
      'Discover thousands of properties and connect with experienced real estate agents across Florida.',
    keywords: siteSettings.metaKeywords || undefined,
    alternates: {
      canonical: '/'
    }
  }
}

const HomePage = async () => {
  const orgSchema = organizationSchema()
  const breadcrumbs = breadcrumbSchema([
    { name: 'Home', url: tenant.brand.siteUrl }
  ])
  const siteSearch = websiteSearchSchema()

  // Club-first homepage: fetch featured-club stats server-side (cached 60s,
  // always resolves). Other tenants skip the fetch entirely.
  const clubStats =
    tenant.homepage?.variant === 'clubFirst'
      ? await fetchFeaturedClubStats()
      : undefined

  return (
    <>
      <StructuredData data={orgSchema} />
      <StructuredData data={breadcrumbs} />
      <StructuredData data={siteSearch} />
      <PageTemplate>
        <HomePageContent clubStats={clubStats} />
      </PageTemplate>
    </>
  )
}

export default HomePage

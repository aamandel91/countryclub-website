import React from 'react'
import { type Metadata } from 'next'

import { Box, Button, Typography } from '@mui/material'

import StaticPageTemplate from '@/components/templates/StaticPageTemplate'
import { tenant } from '@/configs/tenant.config'
import StructuredData from '@shared/StructuredData'

import { breadcrumbSchema } from 'utils/structuredData'

const title = 'Compare South Florida Country Clubs'
const url = `${tenant.brand.siteUrl}/compare-clubs`
const description =
  'Compare South Florida country clubs side by side — membership costs, equity requirements, amenities, and real estate — across Broward, Palm Beach, Miami-Dade, and the Treasure Coast.'

export const metadata: Metadata = {
  title,
  description,
  robots: { index: true, follow: true },
  alternates: { canonical: url },
  openGraph: {
    type: 'website',
    title: `${title} | ${tenant.brand.siteName}`,
    description,
    url,
    siteName: tenant.brand.siteName
  },
  twitter: {
    card: 'summary',
    title: `${title} | ${tenant.brand.siteName}`,
    description
  }
}

const CompareClubsPage = () => {
  return (
    <StaticPageTemplate title={title}>
      <StructuredData
        data={breadcrumbSchema([
          { name: 'Home', url: tenant.brand.siteUrl },
          { name: title, url }
        ])}
      />

      <Typography variant="body1" sx={{ mb: 4 }}>
        No two country clubs are alike — and neither are their price tags.
        Initiation fees, equity requirements, annual dues, amenities, and home
        values vary widely between clubs, even within the same county. This page
        will let you compare clubs side by side so you can shortlist the
        communities that fit your budget and lifestyle before you ever tour a
        home.
      </Typography>

      <Typography variant="h5" component="h2" sx={{ mb: 2 }}>
        What you&apos;ll be able to compare
      </Typography>
      <Typography variant="body1" component="div" sx={{ mb: 4 }}>
        <ul>
          <li>
            Membership type — equity vs. non-equity, mandatory vs. optional
          </li>
          <li>
            Initiation fees, annual dues, and food &amp; beverage minimums
          </li>
          <li>Golf, racquet sports, fitness, dining, and social amenities</li>
          <li>Active listings, median home price, and price per square foot</li>
        </ul>
      </Typography>

      <Typography variant="body1" sx={{ mb: 3 }}>
        The full comparison tool is on its way. Until then, we&apos;re happy to
        run a personalized comparison for the clubs on your shortlist —
        including current fee schedules we track across Broward, Palm Beach,
        Miami-Dade, and the Treasure Coast.
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Button variant="contained" href="/contact">
          Request a Club Comparison
        </Button>
        <Button variant="outlined" href="/membership-guide">
          Read the Membership Guide
        </Button>
      </Box>
    </StaticPageTemplate>
  )
}

export default CompareClubsPage

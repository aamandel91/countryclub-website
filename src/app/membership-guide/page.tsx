import React from 'react'
import { type Metadata } from 'next'

import { Box, Button, Typography } from '@mui/material'

import StaticPageTemplate from '@/components/templates/StaticPageTemplate'
import { tenant } from '@/configs/tenant.config'
import StructuredData from '@shared/StructuredData'

import { breadcrumbSchema } from 'utils/structuredData'

const title = 'Country Club Membership Guide'
const url = `${tenant.brand.siteUrl}/membership-guide`
const description =
  'Understand South Florida country club membership before you buy: equity vs. non-equity memberships, mandatory fees and dues, and how to choose the right club for your lifestyle.'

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

const MembershipGuidePage = () => {
  return (
    <StaticPageTemplate title={title}>
      <StructuredData
        data={breadcrumbSchema([
          { name: 'Home', url: tenant.brand.siteUrl },
          { name: title, url }
        ])}
      />

      <Typography variant="body1" sx={{ mb: 4 }}>
        Buying a home in a country club community is really two purchases: the
        home and the membership. Every club structures membership differently,
        and the details — equity requirements, initiation fees, mandatory dues —
        often matter more to your total cost of ownership than the price of the
        house itself. This guide covers what every buyer should understand
        before falling in love with a property.
      </Typography>

      <Typography
        variant="h5"
        component="h2"
        id="equity-vs-non-equity"
        sx={{ mb: 2, scrollMarginTop: '96px' }}
      >
        Equity vs. Non-Equity Membership
      </Typography>
      <Typography variant="body1" sx={{ mb: 4 }}>
        At an equity club, members buy an ownership stake — typically a
        five-to-six-figure contribution, a portion of which may be refundable
        when you leave. Non-equity clubs charge an initiation fee with no
        ownership stake and usually no refund, but a lower cost of entry. Some
        South Florida communities make membership mandatory with the home
        purchase; others make it optional. Which structure fits you depends on
        how long you plan to stay and how you value the refund potential.
      </Typography>

      <Typography
        variant="h5"
        component="h2"
        id="mandatory-fees"
        sx={{ mb: 2, scrollMarginTop: '96px' }}
      >
        Mandatory Fees Explained
      </Typography>
      <Typography variant="body1" sx={{ mb: 4 }}>
        Beyond the initiation or equity contribution, expect annual dues, food
        and beverage minimums, capital assessments for club improvements, and
        HOA fees on top. In mandatory-membership communities these costs are a
        condition of ownership — they belong in your budget from day one. We
        help buyers get the full fee schedule from each club before making an
        offer.
      </Typography>

      <Typography
        variant="h5"
        component="h2"
        id="how-to-choose"
        sx={{ mb: 2, scrollMarginTop: '96px' }}
      >
        How to Choose the Right Club
      </Typography>
      <Typography variant="body1" sx={{ mb: 4 }}>
        Golf-first or social-first? Family-oriented or adult-focused? Formal or
        come-as-you-are? The right club is a lifestyle match, not just a real
        estate decision. Waitlists, guest policies, dining, fitness, racquet
        sports, and the culture of the membership all differ club to club —
        across Broward, Palm Beach, Miami-Dade, and the Treasure Coast.
      </Typography>

      <Typography variant="body1" sx={{ mb: 3 }}>
        We&apos;re expanding this guide with detailed cost breakdowns and
        club-by-club comparisons. In the meantime, talk to us directly — we live
        and breathe these communities.
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <Button variant="contained" href="/contact">
          Ask Us About a Club
        </Button>
        <Button variant="outlined" href="/search/gallery">
          Search Club Homes
        </Button>
      </Box>
    </StaticPageTemplate>
  )
}

export default MembershipGuidePage

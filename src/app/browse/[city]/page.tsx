/**
 * /browse/[city] (roadmap T11) — HTML sitemap directory for one city:
 * every community, property-type page, and ZIP code, server-rendered.
 * Unfiltered by score (see /browse) — this is the crawl path for Tier 2
 * pages that are excluded from sitemaps and the PDP link mesh.
 */

import { notFound } from 'next/navigation'
import type { Metadata } from 'next'

import { Box, Container, Grid, Link, Typography } from '@mui/material'

import { subTypes } from '@configs/page-generation'
import PageTemplate from '@/components/templates/PageTemplate'
import { tenant } from '@/configs/tenant.config'

import {
  fetchCityNeighborhoods,
  fetchZipCodesForCity
} from 'services/pageGeneration'
import { slugToDisplayName } from 'utils/templateEngine'

export const revalidate = 3600

interface BrowseCityProps {
  params: Promise<{ city: string }>
}

const slugify = (text: string) => text.toLowerCase().replace(/\s+/g, '-')

export async function generateMetadata(
  props: BrowseCityProps
): Promise<Metadata> {
  const { city } = await props.params
  const cityName = slugToDisplayName(city)
  return {
    title: `Browse ${cityName} Communities, Property Types & ZIP Codes`,
    description: `Every ${cityName} community, property type, and ZIP code on ${tenant.brand.siteName}.`,
    alternates: { canonical: `${tenant.brand.siteUrl}/browse/${city}` }
  }
}

export default async function BrowseCityPage(props: BrowseCityProps) {
  const { city } = await props.params
  const cityName = slugToDisplayName(city)

  const [neighborhoods, zips] = await Promise.all([
    fetchCityNeighborhoods(cityName),
    fetchZipCodesForCity(cityName).catch(() => [] as string[])
  ])

  if (neighborhoods.length === 0 && zips.length === 0) {
    notFound()
  }

  const sortedNeighborhoods = [...neighborhoods].sort(
    (a, b) => (b.activeCount ?? 0) - (a.activeCount ?? 0)
  )

  return (
    <PageTemplate>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Typography sx={{ fontSize: 13.5, mb: 1 }}>
          <Link href="/browse" underline="hover">
            Browse
          </Link>{' '}
          / {cityName}
        </Typography>
        <Typography
          component="h1"
          sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 800, mb: 1 }}
        >
          Browse {cityName} Real Estate
        </Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 15, mb: 4 }}>
          Every {cityName} community, property type, and ZIP code.{' '}
          <Link href={`/${city}`} underline="hover">
            See all {cityName} homes for sale
          </Link>
          .
        </Typography>

        <Grid container spacing={4}>
          <Grid item xs={12} md={5}>
            <Typography
              component="h2"
              sx={{ fontSize: 17, fontWeight: 700, mb: 1.5 }}
            >
              Communities in {cityName}
            </Typography>
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {sortedNeighborhoods.map((n) => (
                <Box component="li" key={n.name} sx={{ mb: 0.75 }}>
                  <Link
                    href={`/${city}/${slugify(n.name)}`}
                    underline="hover"
                    sx={{ fontSize: 14, fontWeight: 500 }}
                  >
                    {n.name}
                  </Link>
                  {n.activeCount > 0 && (
                    <Typography
                      component="span"
                      sx={{ fontSize: 12.5, color: 'text.secondary', ml: 0.75 }}
                    >
                      {n.activeCount.toLocaleString('en-US')} listings
                    </Typography>
                  )}
                </Box>
              ))}
              {sortedNeighborhoods.length === 0 && (
                <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
                  No communities found.
                </Typography>
              )}
            </Box>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Typography
              component="h2"
              sx={{ fontSize: 17, fontWeight: 700, mb: 1.5 }}
            >
              {cityName} Property Types
            </Typography>
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {subTypes.map((st) => (
                <Box component="li" key={st.slug} sx={{ mb: 0.75 }}>
                  <Link
                    href={`/${city}/${st.slug}`}
                    underline="hover"
                    sx={{ fontSize: 14, fontWeight: 500 }}
                  >
                    {cityName} {st.label}
                  </Link>
                </Box>
              ))}
            </Box>
          </Grid>

          <Grid item xs={12} sm={6} md={3}>
            <Typography
              component="h2"
              sx={{ fontSize: 17, fontWeight: 700, mb: 1.5 }}
            >
              {cityName} ZIP Codes
            </Typography>
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {zips.map((zip) => (
                <Box component="li" key={zip} sx={{ mb: 0.75 }}>
                  <Link
                    href={`/${city}/${zip}`}
                    underline="hover"
                    sx={{ fontSize: 14, fontWeight: 500 }}
                  >
                    {zip}
                  </Link>
                </Box>
              ))}
              {zips.length === 0 && (
                <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
                  No ZIP codes found.
                </Typography>
              )}
            </Box>
          </Grid>
        </Grid>
      </Container>
    </PageTemplate>
  )
}

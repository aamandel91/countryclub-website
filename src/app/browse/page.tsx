/**
 * /browse (roadmap T11) — HTML sitemap directory: every county and city,
 * server-rendered so a crawler following only <a href> reaches every area
 * page from here. Deliberately unfiltered by score: per T62 this directory
 * is the discovery layer for pages that are demoted everywhere else.
 */

import type { Metadata } from 'next'

import { Box, Container, Grid, Link, Typography } from '@mui/material'

import { targetCounties } from '@configs/page-generation'
import PageTemplate from '@/components/templates/PageTemplate'
import { tenant } from '@/configs/tenant.config'

import { fetchCountyCities } from 'services/pageGeneration'

export const revalidate = 3600

export const metadata: Metadata = {
  title: 'Browse Homes by City & County',
  description: `Browse every city and county ${tenant.brand.siteName} covers, with live listing counts.`,
  alternates: { canonical: `${tenant.brand.siteUrl}/browse` }
}

const slugify = (text: string) => text.toLowerCase().replace(/\s+/g, '-')

export default async function BrowsePage() {
  const counties = await Promise.all(
    targetCounties.map(async (county) => ({
      county,
      cities: (await fetchCountyCities(county))
        .filter((c) => c.name)
        .sort((a, b) => (b.activeCount ?? 0) - (a.activeCount ?? 0))
    }))
  )

  return (
    <PageTemplate>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Typography
          component="h1"
          sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 800, mb: 1 }}
        >
          Browse Homes by City & County
        </Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 15, mb: 4 }}>
          Every area we cover, with live listing counts. Pick a city to see
          its communities, property types, and ZIP codes.
        </Typography>

        <Grid container spacing={4}>
          {counties.map(({ county, cities }) => (
            <Grid item xs={12} sm={6} md={4} key={county}>
              <Typography
                component="h2"
                sx={{ fontSize: 17, fontWeight: 700, mb: 1.5 }}
              >
                {county} County
              </Typography>
              <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {cities.map((city) => (
                  <Box component="li" key={city.name} sx={{ mb: 0.75 }}>
                    <Link
                      href={`/browse/${slugify(city.name)}`}
                      underline="hover"
                      sx={{ fontSize: 14, fontWeight: 500 }}
                    >
                      {city.name}
                    </Link>
                    {city.activeCount > 0 && (
                      <Typography
                        component="span"
                        sx={{ fontSize: 12.5, color: 'text.secondary', ml: 0.75 }}
                      >
                        {city.activeCount.toLocaleString('en-US')} listings
                      </Typography>
                    )}
                  </Box>
                ))}
                {cities.length === 0 && (
                  <Typography sx={{ fontSize: 13.5, color: 'text.secondary' }}>
                    No active listings right now.
                  </Typography>
                )}
              </Box>
            </Grid>
          ))}
        </Grid>

        <Box sx={{ mt: 5, display: 'flex', gap: 3, flexWrap: 'wrap' }}>
          <Link href="/newest-listings" underline="hover" sx={{ fontWeight: 600 }}>
            Newest Listings
          </Link>
          <Link href="/recently-reduced" underline="hover" sx={{ fontWeight: 600 }}>
            Recently Reduced Homes
          </Link>
          <Link href="/open-houses" underline="hover" sx={{ fontWeight: 600 }}>
            Open Houses This Week
          </Link>
        </Box>
      </Container>
    </PageTemplate>
  )
}

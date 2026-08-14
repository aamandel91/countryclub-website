/**
 * /newest-listings (roadmap T11) — every active listing, newest first,
 * paginated 48 per page with real <a href="?page=N"> pagination so a
 * crawler can reach the whole inventory. robots.txt carves ?page= out of
 * the parameter block for exactly this route pattern.
 */

import React from 'react'
import type { Metadata } from 'next'

import { Box, Container, Grid, Link, Typography } from '@mui/material'

import searchConfig from '@configs/search'
import PageTemplate from '@/components/templates/PageTemplate'
import { tenant } from '@/configs/tenant.config'
import { PropertyCard } from '@shared/Property'

import type { Property } from 'services/API'
import APISearchCSR from 'services/API/APISearchCSR'
import { CARD_FIELDS } from 'services/freshness'

const PER_PAGE = 48

interface NewestListingsProps {
  searchParams: Promise<{ page?: string }>
}

const parsePage = (raw: string | undefined): number => {
  const n = parseInt(raw || '1', 10)
  return isNaN(n) || n < 1 ? 1 : n
}

export async function generateMetadata(
  props: NewestListingsProps
): Promise<Metadata> {
  const { page: rawPage } = await props.searchParams
  const page = parsePage(rawPage)
  const suffix = page > 1 ? ` — Page ${page}` : ''
  return {
    title: `Newest Homes for Sale${suffix}`,
    description: `The newest homes for sale, updated throughout the day on ${tenant.brand.siteName}.`,
    alternates: {
      canonical:
        page > 1
          ? `${tenant.brand.siteUrl}/newest-listings?page=${page}`
          : `${tenant.brand.siteUrl}/newest-listings`
    }
  }
}

export default async function NewestListingsPage(props: NewestListingsProps) {
  const { page: rawPage } = await props.searchParams
  const page = parsePage(rawPage)

  let listings: Property[] = []
  let numPages = 1
  let count = 0
  try {
    const result = await APISearchCSR.searchListings({
      boardId: searchConfig.defaultBoardId,
      status: 'A',
      sortBy: 'createdOnDesc',
      resultsPerPage: PER_PAGE,
      pageNum: page,
      hasImages: true,
      // Slim card fields — the full search field list pushes 48-listing
      // responses past Next's 2MB data-cache limit.
      listings: true,
      fields: CARD_FIELDS
    } as any)
    listings = (result?.listings as Property[]) || []
    numPages = Number(result?.numPages) || 1
    count = Number(result?.count) || 0
  } catch {
    /* render empty state */
  }

  // Windowed pagination anchors: first, last, and pages around the current.
  const pageLinks = [
    ...new Set(
      [1, page - 2, page - 1, page, page + 1, page + 2, numPages].filter(
        (p) => p >= 1 && p <= numPages
      )
    )
  ].sort((a, b) => a - b)

  const hrefFor = (p: number) =>
    p === 1 ? '/newest-listings' : `/newest-listings?page=${p}`

  return (
    <PageTemplate>
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Typography
          component="h1"
          sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 800, mb: 1 }}
        >
          Newest Homes for Sale
        </Typography>
        <Typography sx={{ color: 'text.secondary', fontSize: 15, mb: 3 }}>
          {count > 0
            ? `${count.toLocaleString('en-US')} active listings, newest first.`
            : 'Active listings, newest first.'}
          {page > 1 ? ` Page ${page} of ${numPages.toLocaleString('en-US')}.` : ''}
        </Typography>

        {listings.length === 0 ? (
          <Typography sx={{ color: 'text.secondary', py: 6 }}>
            No listings found for this page.
          </Typography>
        ) : (
          <Grid container spacing={2}>
            {listings.map((property) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={property.mlsNumber}>
                <PropertyCard property={property} />
              </Grid>
            ))}
          </Grid>
        )}

        {numPages > 1 && (
          <Box
            component="nav"
            aria-label="Pagination"
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              flexWrap: 'wrap',
              mt: 4
            }}
          >
            {page > 1 && (
              <Link href={hrefFor(page - 1)} underline="hover" sx={{ fontWeight: 600 }}>
                ← Previous
              </Link>
            )}
            {pageLinks.map((p, i) => (
              <React.Fragment key={p}>
                {i > 0 && pageLinks[i - 1] < p - 1 && (
                  <Typography component="span" sx={{ color: 'text.secondary' }}>
                    …
                  </Typography>
                )}
                {p === page ? (
                  <Typography component="span" sx={{ fontWeight: 800 }}>
                    {p}
                  </Typography>
                ) : (
                  <Link href={hrefFor(p)} underline="hover">
                    {p}
                  </Link>
                )}
              </React.Fragment>
            ))}
            {page < numPages && (
              <Link href={hrefFor(page + 1)} underline="hover" sx={{ fontWeight: 600 }}>
                Next →
              </Link>
            )}
          </Box>
        )}
      </Container>
    </PageTemplate>
  )
}

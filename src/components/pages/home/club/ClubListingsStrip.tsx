'use client'

import { useEffect, useState } from 'react'

import { Box, Button, Container, Grid, Typography } from '@mui/material'

import { PropertyCard } from '@shared/Property'

import { type ApiQueryParams, type Property } from 'services/API'
import SearchService from 'services/Search'

// Live IDX strip of club-area homes. Same keyword convention the rest of the
// site uses for club inventory (ExploreLifestyles' country club tile).
const CLUB_LISTING_FILTERS: Partial<ApiQueryParams> = {
  class: 'residential',
  keywords: 'country club',
  minPrice: 200_000,
  resultsPerPage: 8
}

const ClubListingsStrip = () => {
  const [listings, setListings] = useState<Property[]>([])

  useEffect(() => {
    SearchService.fetchListings(CLUB_LISTING_FILTERS)
      .then((response) => {
        if (response) setListings(response.listings)
      })
      .catch((error) => {
        console.error('ClubListingsStrip::Error fetching data', error)
      })
  }, [])

  if (listings.length === 0) return null

  return (
    <Box sx={{ py: { xs: 6, md: 8 }, bgcolor: '#fff' }}>
      <Container maxWidth="lg">
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            gap: 2,
            mb: 4
          }}
        >
          <Typography
            variant="h2"
            sx={{
              color: '#b19a55',
              fontSize: { xs: '1.5rem', sm: '2rem' },
              fontWeight: 400
            }}
          >
            Newest Club Community Listings
          </Typography>
          <Button
            href="/search/gallery?keywords=country+club"
            sx={{
              color: '#8d7b44',
              fontSize: '13px',
              letterSpacing: '1px',
              textTransform: 'uppercase'
            }}
          >
            View All →
          </Button>
        </Box>
        <Grid container spacing={3}>
          {listings.map((property, index) => (
            <Grid
              item
              xs={12}
              sm={6}
              md={3}
              key={`${property.mlsNumber}-${index}`}
            >
              <PropertyCard property={property} openInNewTab={false} />
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  )
}

export default ClubListingsStrip

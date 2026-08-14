'use client'

import React from 'react'

import { Box, Chip, Container, Grid, Typography } from '@mui/material'

import PageTemplate from '@/components/templates/PageTemplate'
import { PropertyCard } from '@shared/Property'

import type { Property } from 'services/API'

export interface FreshnessCard {
  property: Property
  badge?: string
}

interface FreshnessPageViewProps {
  title: string
  intro: string
  refreshedAt: string
  cards: FreshnessCard[]
  emptyMessage: string
}

// Shared shell for the T49 freshness pages (/recently-reduced, /open-houses):
// server-fetched cards with a visible refresh timestamp.
const FreshnessPageView: React.FC<FreshnessPageViewProps> = ({
  title,
  intro,
  refreshedAt,
  cards,
  emptyMessage
}) => (
  <PageTemplate>
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Typography
        component="h1"
        sx={{ fontSize: { xs: 26, md: 32 }, fontWeight: 800, mb: 1 }}
      >
        {title}
      </Typography>
      <Typography sx={{ color: 'text.secondary', fontSize: 15, mb: 0.5 }}>
        {intro}
      </Typography>
      <Typography sx={{ color: 'text.secondary', fontSize: 13, mb: 3 }}>
        Updated {refreshedAt}. Listings refresh throughout the day.
      </Typography>

      {cards.length === 0 ? (
        <Typography sx={{ color: 'text.secondary', py: 6 }}>
          {emptyMessage}
        </Typography>
      ) : (
        <Grid container spacing={2}>
          {cards.map(({ property, badge }) => (
            <Grid item xs={12} sm={6} md={4} lg={3} key={property.mlsNumber}>
              <Box sx={{ position: 'relative' }}>
                {badge && (
                  <Chip
                    label={badge}
                    size="small"
                    sx={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      zIndex: 2,
                      bgcolor: '#FDF0E3',
                      color: '#B45309',
                      fontWeight: 700,
                      fontSize: 11
                    }}
                  />
                )}
                <PropertyCard property={property} />
              </Box>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  </PageTemplate>
)

export default FreshnessPageView

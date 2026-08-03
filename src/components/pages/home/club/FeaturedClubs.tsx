'use client'

import Link from 'next/link'

import { Box, Button, Chip, Container, Grid, Typography } from '@mui/material'

import {
  clubSearchHref,
  type ClubStatsMap,
  FEATURED_CLUBS
} from '@/configs/clubs'

const formatPrice = (n: number) => '$' + Math.round(n).toLocaleString('en-US')

const StatRow = ({ label, value }: { label: string; value: string }) => (
  <Box sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
    <Typography sx={{ fontSize: '13px', color: '#888' }}>{label}</Typography>
    <Typography sx={{ fontSize: '13px', fontWeight: 600, color: '#333' }}>
      {value}
    </Typography>
  </Box>
)

// 6–8 club cards with live quick stats (server-fetched, passed down as
// props). A club whose stats came back empty still renders — the stats rows
// just hide — so a Repliers hiccup can't blank the section.
const FeaturedClubs = ({ stats }: { stats?: ClubStatsMap }) => (
  <Box sx={{ py: { xs: 6, md: 10 }, bgcolor: '#f7f5f0' }}>
    <Container maxWidth="lg">
      <Typography
        variant="h2"
        sx={{
          textAlign: 'center',
          fontSize: { xs: '24px', sm: '32px', md: '42px' },
          fontWeight: 200,
          letterSpacing: { xs: '3px', md: '6px' },
          textTransform: 'uppercase',
          color: '#333',
          mb: 1.5
        }}
      >
        Featured Clubs
      </Typography>
      <Typography
        sx={{ textAlign: 'center', color: '#777', mb: { xs: 4, md: 6 } }}
      >
        Live market snapshots from the communities we know best.
      </Typography>

      <Grid container spacing={3}>
        {FEATURED_CLUBS.map((club) => {
          const s = stats?.[club.slug]

          return (
            <Grid item xs={12} sm={6} md={3} key={club.slug}>
              <Box
                sx={{
                  bgcolor: '#fff',
                  border: '1px solid #e5e0d5',
                  borderRadius: '8px',
                  p: 2.5,
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  transition: 'box-shadow 0.2s ease',
                  '&:hover': { boxShadow: '0 6px 18px rgba(0,0,0,0.08)' }
                }}
              >
                <Chip
                  label={`${club.county} County`}
                  size="small"
                  sx={{
                    alignSelf: 'flex-start',
                    bgcolor: club.county === 'Broward' ? '#C4A96E' : '#eee9dd',
                    color: club.county === 'Broward' ? '#0F1621' : '#6b5f3e',
                    fontWeight: 600,
                    fontSize: '11px',
                    mb: 1.5
                  }}
                />
                <Typography
                  sx={{
                    fontSize: '18px',
                    fontWeight: 700,
                    color: '#0F1621',
                    lineHeight: 1.3
                  }}
                >
                  {club.name}
                </Typography>
                <Typography sx={{ fontSize: '13px', color: '#999', mb: 1.5 }}>
                  {club.city}, FL
                </Typography>

                <Box sx={{ flexGrow: 1 }}>
                  {s && s.count > 0 && (
                    <StatRow label="Active Listings" value={String(s.count)} />
                  )}
                  {s && s.med > 0 && (
                    <StatRow label="Median Price" value={formatPrice(s.med)} />
                  )}
                  {s && s.ppsf > 0 && (
                    <StatRow
                      label="Sold $/SqFt (12 mo)"
                      value={formatPrice(s.ppsf)}
                    />
                  )}
                </Box>

                {/* prefetch={false}: search-route links must not pull the
                    map/search bundle during homepage load. */}
                <Button
                  component={Link}
                  href={clubSearchHref(club)}
                  prefetch={false}
                  variant="outlined"
                  fullWidth
                  sx={{
                    mt: 2,
                    color: '#8d7b44',
                    borderColor: '#C4A96E',
                    fontSize: '12px',
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                    '&:hover': {
                      borderColor: '#8d7b44',
                      bgcolor: 'rgba(196,169,110,0.08)'
                    }
                  }}
                >
                  See Homes
                </Button>
              </Box>
            </Grid>
          )
        })}
      </Grid>
    </Container>
  </Box>
)

export default FeaturedClubs

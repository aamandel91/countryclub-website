'use client'

import Link from 'next/link'

import { Box, Button, Typography } from '@mui/material'

import { CLUBS } from '@/configs/clubs'

// Broward first and double-width: Broward country clubs are the competitive
// whitespace (the main competitor is Palm Beach-centric), so it gets the
// visual prominence. Hrefs mirror the "Clubs by Area" nav dropdown.
const COUNTY_TILES = [
  {
    key: 'broward',
    county: 'Broward' as const,
    label: 'Broward County',
    tagline: 'Our Specialty',
    gradient: 'linear-gradient(135deg, #1a3a4a 0%, #b19a55 140%)',
    href: '/search?county=Broward%20County',
    wide: true
  },
  {
    key: 'palm-beach',
    county: 'Palm Beach' as const,
    label: 'Palm Beach County',
    gradient: 'linear-gradient(135deg, #0F1621 0%, #1a3a4a 100%)',
    href: '/search?county=Palm%20Beach%20County',
    wide: false
  },
  {
    key: 'miami-dade',
    county: 'Miami-Dade' as const,
    label: 'Miami-Dade',
    gradient: 'linear-gradient(135deg, #2c5364 0%, #0F1621 100%)',
    href: '/search?county=Miami-Dade%20County',
    wide: false
  },
  {
    key: 'treasure-coast',
    county: 'Treasure Coast' as const,
    label: 'Treasure Coast',
    gradient: 'linear-gradient(135deg, #203a43 0%, #0F1621 100%)',
    href: '/search?county=Martin%20County',
    wide: false
  }
]

const CountyTiles = () => (
  <Box sx={{ py: { xs: 6, md: 10 }, bgcolor: '#fff' }}>
    <Typography
      variant="h2"
      sx={{
        textAlign: 'center',
        fontSize: { xs: '24px', sm: '32px', md: '42px' },
        fontWeight: 200,
        letterSpacing: { xs: '3px', md: '6px' },
        textTransform: 'uppercase',
        color: '#333',
        mb: { xs: 4, md: 6 }
      }}
    >
      Clubs by Area
    </Typography>

    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          sm: 'repeat(2, 1fr)',
          md: 'repeat(5, 1fr)'
        },
        gap: '2px'
      }}
    >
      {COUNTY_TILES.map((tile) => {
        const clubCount = CLUBS.filter((c) => c.county === tile.county).length

        return (
          // prefetch={false}: these point at the /search route, whose JS
          // bundle (mapbox-gl, search UI) is the largest in the app —
          // viewport prefetch would download it during homepage load.
          <Link
            key={tile.key}
            href={tile.href}
            prefetch={false}
            style={{ textDecoration: 'none' }}
          >
            <Box
              sx={{
                height: { xs: '200px', sm: '240px', md: '300px' },
                background: tile.gradient,
                position: 'relative',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                px: 2,
                gridColumn: {
                  sm: tile.wide ? 'span 2' : 'span 1',
                  md: tile.wide ? 'span 2' : 'span 1'
                },
                '&::before': {
                  content: '""',
                  position: 'absolute',
                  inset: 0,
                  bgcolor: 'rgba(0,0,0,0.35)',
                  zIndex: 1
                }
              }}
            >
              {tile.tagline && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    bgcolor: '#C4A96E',
                    color: '#0F1621',
                    px: 1.5,
                    py: 0.5,
                    borderRadius: 1,
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '1px',
                    textTransform: 'uppercase',
                    zIndex: 3
                  }}
                >
                  {tile.tagline}
                </Box>
              )}
              <Typography
                sx={{
                  color: '#fff',
                  fontSize: { xs: '20px', md: tile.wide ? '32px' : '24px' },
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  textAlign: 'center',
                  zIndex: 2,
                  mb: 1
                }}
              >
                {tile.label}
              </Typography>
              <Typography
                sx={{
                  color: 'rgba(255,255,255,0.8)',
                  fontSize: '13px',
                  letterSpacing: '1px',
                  textTransform: 'uppercase',
                  zIndex: 2,
                  mb: 2.5
                }}
              >
                {clubCount} Club Communit{clubCount === 1 ? 'y' : 'ies'}
              </Typography>
              <Button
                variant="outlined"
                sx={{
                  color: '#fff',
                  borderColor: '#fff',
                  fontSize: '12px',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  px: 3,
                  py: 1,
                  zIndex: 2,
                  borderRadius: '30px',
                  '&:hover': {
                    borderColor: '#fff',
                    bgcolor: 'rgba(255,255,255,0.15)'
                  }
                }}
              >
                Browse Clubs
              </Button>
            </Box>
          </Link>
        )
      })}
    </Box>
  </Box>
)

export default CountyTiles

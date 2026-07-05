'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import SearchIcon from '@mui/icons-material/Search'
import { Autocomplete, Box, TextField, Typography } from '@mui/material'

import { tenant } from '@/configs/tenant.config'
import { CLUBS, clubSearchHref, type Club } from '@/configs/clubs'

// Search-first hero: club-name autocomplete over the local club registry.
// No API round-trip — the registry is small and shipping it keeps the search
// instant and restricted to actual clubs.
const ClubHero = () => {
  const router = useRouter()
  const [heroImageUrl, setHeroImageUrl] = useState('')

  useEffect(() => {
    fetch('/api/admin/site-settings')
      .then((res) => res.json())
      .then((data) => {
        if (data?.heroImageUrl) setHeroImageUrl(data.heroImageUrl)
      })
      .catch(() => {
        // keep gradient fallback
      })
  }, [])

  const handleSelect = (club: Club | null) => {
    if (club) router.push(clubSearchHref(club))
  }

  const heroBackground = heroImageUrl
    ? 'none'
    : tenant.visualIdentity.heroImages.homepageGradient

  return (
    <Box
      sx={{
        minHeight: '480px',
        background: heroBackground,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        px: { xs: 2, md: 4 },
        py: { xs: 6, md: 8 },
        overflow: 'hidden'
      }}
    >
      {heroImageUrl && (
        <>
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `url(${heroImageUrl})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              zIndex: 0
            }}
          />
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              bgcolor: 'rgba(15, 22, 33, 0.65)',
              zIndex: 1
            }}
          />
        </>
      )}

      <Typography
        variant="h1"
        sx={{
          color: '#fff',
          fontSize: { xs: '30px', md: '46px' },
          fontWeight: 300,
          textAlign: 'center',
          maxWidth: '900px',
          mb: 1.5,
          zIndex: 2
        }}
      >
        South Florida&apos;s Country Club Home Specialists
      </Typography>

      <Typography
        sx={{
          color: 'rgba(255,255,255,0.85)',
          fontSize: { xs: '15px', md: '17px' },
          letterSpacing: '1px',
          textTransform: 'uppercase',
          textAlign: 'center',
          mb: 4,
          zIndex: 2
        }}
      >
        Broward &amp; Palm Beach
      </Typography>

      <Box
        sx={{
          width: '100%',
          maxWidth: '640px',
          bgcolor: '#fff',
          borderRadius: '6px',
          zIndex: 2
        }}
      >
        <Autocomplete<Club>
          options={CLUBS}
          groupBy={(club) => `${club.county} County Clubs`}
          getOptionLabel={(club) => club.name}
          isOptionEqualToValue={(a, b) => a.slug === b.slug}
          onChange={(_e, club) => handleSelect(club)}
          renderOption={(props, club) => (
            <Box component="li" {...props} key={club.slug}>
              <Box>
                <Typography sx={{ fontSize: '15px' }}>{club.name}</Typography>
                <Typography sx={{ fontSize: '12px', color: '#888' }}>
                  {club.city}
                </Typography>
              </Box>
            </Box>
          )}
          renderInput={(params) => (
            <TextField
              {...params}
              placeholder="Find your club…"
              InputProps={{
                ...params.InputProps,
                startAdornment: (
                  <SearchIcon sx={{ color: '#b19a55', ml: 1, mr: 0.5 }} />
                )
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: '6px',
                  py: 0.5,
                  '& fieldset': { border: 'none' }
                }
              }}
            />
          )}
        />
      </Box>

      <Typography sx={{ color: 'rgba(255,255,255,0.7)', mt: 2.5, zIndex: 2 }}>
        Not sure which club fits?{' '}
        <Box
          component="a"
          href="/membership-guide"
          sx={{
            color: '#C4A96E',
            textDecoration: 'underline',
            '&:hover': { color: '#fff' }
          }}
        >
          Start with our Membership Guide
        </Box>
      </Typography>
    </Box>
  )
}

export default ClubHero

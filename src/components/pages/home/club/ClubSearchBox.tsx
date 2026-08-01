'use client'

import { useRouter } from 'next/navigation'

import SearchIcon from '@mui/icons-material/Search'
import { Autocomplete, Box, TextField, Typography } from '@mui/material'

import { type Club, CLUBS, clubSearchHref } from '@/configs/clubs'

// Search-first hero input: club-name autocomplete over the local club
// registry. No API round-trip — the registry is small and shipping it keeps
// the search instant and restricted to actual clubs. Split out of ClubHero
// so the MUI Autocomplete/Popper machinery loads as its own chunk (see
// ClubHero's dynamic import) instead of inside the homepage's critical JS.
const ClubSearchBox = () => {
  const router = useRouter()

  const handleSelect = (club: Club | null) => {
    if (club) router.push(clubSearchHref(club))
  }

  return (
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
  )
}

export default ClubSearchBox

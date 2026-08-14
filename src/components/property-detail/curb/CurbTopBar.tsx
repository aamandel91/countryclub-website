'use client'

import React from 'react'
import { useRouter } from 'next/navigation'

import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import { Box, Container, Link, Typography } from '@mui/material'

import { curb } from './tokens'

interface CurbTopBarProps {
  address: string
}

// Slim sticky utility bar above the hero: back to search + current address.
const CurbTopBar: React.FC<CurbTopBarProps> = ({ address }) => {
  const router = useRouter()

  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault()
    if (window.history.length > 1) {
      router.back()
    } else {
      router.push('/search')
    }
  }

  return (
    <Box
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 30,
        bgcolor: curb.bg,
        borderBottom: `1px solid ${curb.border}`
      }}
    >
      <Container maxWidth="xl">
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'auto 1fr', md: '1fr auto 1fr' },
            alignItems: 'center',
            gap: 2,
            py: 1.25
          }}
        >
          <Link
            href="/search"
            onClick={handleBack}
            underline="none"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.25,
              color: curb.ink,
              fontSize: 14,
              fontWeight: 600,
              justifySelf: 'start',
              '&:hover': { color: curb.accent }
            }}
          >
            <ChevronLeftIcon sx={{ fontSize: 18 }} />
            Back to search
          </Link>
          <Typography
            sx={{
              color: curb.ink,
              fontSize: 14,
              fontWeight: 600,
              textAlign: { xs: 'right', md: 'center' },
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {address}
          </Typography>
          <Box sx={{ display: { xs: 'none', md: 'block' } }} />
        </Box>
      </Container>
    </Box>
  )
}

export default CurbTopBar

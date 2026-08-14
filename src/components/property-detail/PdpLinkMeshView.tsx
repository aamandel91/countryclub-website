'use client'

import React from 'react'
import NextLink from 'next/link'

import { Box, Container, Link, Typography } from '@mui/material'

export interface MeshLink {
  label: string
  href: string
  count: number
  median?: string
}

interface PdpLinkMeshViewProps {
  county?: string
  city: string
  cities: MeshLink[]
  searches: MeshLink[]
  communities: MeshLink[]
}

const LinkBlock = ({ title, links }: { title: string; links: MeshLink[] }) => {
  if (links.length === 0) return null
  return (
    <Box>
      <Typography
        component="h2"
        sx={{ fontSize: 15, fontWeight: 700, color: '#171717', mb: 1.5 }}
      >
        {title}
      </Typography>
      <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {links.map((link) => (
          <Box component="li" key={link.href} sx={{ mb: 1 }}>
            <Link
              component={NextLink}
              href={link.href}
              underline="hover"
              sx={{ fontSize: 13.5, color: '#444', fontWeight: 500 }}
            >
              {link.label}
            </Link>
            <Typography
              component="span"
              sx={{ fontSize: 12.5, color: '#8A8A8A', ml: 0.75 }}
            >
              {link.count.toLocaleString('en-US')} listings
              {link.median ? ` · ${link.median} median` : ''}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  )
}

// Presentational half of the PDP footer link mesh (T5 + T47).
const PdpLinkMeshView: React.FC<PdpLinkMeshViewProps> = ({
  county,
  city,
  cities,
  searches,
  communities
}) => (
  <Box
    component="nav"
    aria-label="Browse related areas"
    sx={{ bgcolor: '#F9F7F6', borderTop: '1px solid #E8E8E8', py: 5 }}
  >
    <Container maxWidth="xl">
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
          gap: 4
        }}
      >
        <LinkBlock
          title={county ? `Cities in ${county} County` : 'Nearby Cities'}
          links={cities}
        />
        <LinkBlock title={`Popular Searches in ${city}`} links={searches} />
        <LinkBlock title={`Communities in ${city}`} links={communities} />
      </Box>
      <Box
        sx={{
          mt: 3,
          pt: 2,
          borderTop: '1px solid #E8E8E8',
          display: 'flex',
          gap: 3,
          flexWrap: 'wrap'
        }}
      >
        {[
          { label: 'Recently Reduced Homes', href: '/recently-reduced' },
          { label: 'Open Houses This Week', href: '/open-houses' }
        ].map((link) => (
          <Link
            key={link.href}
            component={NextLink}
            href={link.href}
            underline="hover"
            sx={{ fontSize: 13.5, color: '#444', fontWeight: 600 }}
          >
            {link.label}
          </Link>
        ))}
      </Box>
    </Container>
  </Box>
)

export default PdpLinkMeshView

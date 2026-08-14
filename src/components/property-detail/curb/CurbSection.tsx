'use client'

import React from 'react'

import { Box, Typography } from '@mui/material'

import { curb } from './tokens'

interface CurbSectionProps {
  id: string
  eyebrow: string
  title: React.ReactNode
  subtitle?: React.ReactNode
  children: React.ReactNode
  // When true the body renders directly on the page background instead of
  // inside a white card (for sections that bring their own card styling).
  bare?: boolean
}

const CurbSection = React.forwardRef<HTMLDivElement, CurbSectionProps>(
  ({ id, eyebrow, title, subtitle, children, bare = false }, ref) => (
    <Box
      id={id}
      ref={ref}
      component="section"
      sx={{ scrollMarginTop: { xs: 120, md: 140 } }}
    >
      <Typography
        component="div"
        sx={{
          color: curb.accent,
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          mb: 0.75
        }}
      >
        {eyebrow}
      </Typography>
      <Typography
        component="h2"
        sx={{
          color: curb.ink,
          fontSize: 21,
          fontWeight: 800,
          lineHeight: 1.3,
          mb: subtitle ? 0.5 : 2
        }}
      >
        {title}
      </Typography>
      {subtitle && (
        <Typography sx={{ color: curb.muted, fontSize: 15, mb: 2 }}>
          {subtitle}
        </Typography>
      )}
      {bare ? (
        children
      ) : (
        <Box
          sx={{
            bgcolor: curb.paper,
            border: `1px solid ${curb.border}`,
            borderRadius: `${curb.radiusLg}px`,
            p: { xs: 2, md: 3 }
          }}
        >
          {children}
        </Box>
      )}
    </Box>
  )
)

CurbSection.displayName = 'CurbSection'

export default CurbSection

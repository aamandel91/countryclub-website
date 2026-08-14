'use client'

import React from 'react'

import { Box, Chip, Link, Typography } from '@mui/material'

import { type Property } from 'services/API'

import { curb, formatUsd, formatUsdCompact, parseNum } from './tokens'

interface CurbListingHeaderProps {
  property: Property
  address: { street: string; city: string; state: string; zip: string }
}

const scrollToCalculator = (e: React.MouseEvent) => {
  e.preventDefault()
  document
    .getElementById('calculator')
    ?.scrollIntoView({ behavior: 'smooth' })
}

// Price + badges row, big beds/baths/sqft/acres numbers, and fact chips —
// the block directly under the hero.
const CurbListingHeader: React.FC<CurbListingHeaderProps> = ({
  property,
  address
}) => {
  const price = parseNum(property.listPrice)
  const originalPrice = parseNum(property.originalPrice)
  const reduction = originalPrice > price ? originalPrice - price : 0

  const beds = parseNum(property.details?.numBedrooms)
  const baths = parseNum(property.details?.numBathrooms)
  const sqft = parseNum(property.details?.sqft)
  const acres = property.lot?.acres ? Number(property.lot.acres) : 0
  const yearBuilt = property.details?.yearBuilt
  const pricePerSqft = price && sqft ? Math.round(price / sqft) : 0

  // Est. monthly payment: 20% down, 30yr fixed at 6.5%, plus taxes.
  const monthlyEstimate = (() => {
    if (!price) return null
    const loan = price * 0.8
    const r = 0.065 / 12
    const n = 360
    const pi = (loan * (r * Math.pow(1 + r, n))) / (Math.pow(1 + r, n) - 1)
    const tax = (property.taxes?.annualAmount ?? 0) / 12
    return Math.round((pi + tax) / 100) * 100
  })()

  const fullAddress = `${address.street}, ${address.city}, ${address.state} ${address.zip}`

  const stats: Array<{ value: string; label: string }> = [
    ...(beds ? [{ value: String(beds), label: 'BEDS' }] : []),
    ...(baths ? [{ value: String(baths), label: 'BATHS' }] : []),
    ...(sqft
      ? [{ value: new Intl.NumberFormat('en-US').format(sqft), label: 'SQFT' }]
      : []),
    ...(acres
      ? [{ value: String(Math.round(acres * 100) / 100), label: 'ACRES' }]
      : [])
  ]

  const factChips: string[] = [
    property.details?.propertyType || '',
    yearBuilt ? `Built in ${yearBuilt}` : '',
    acres ? `${Math.round(acres * 100) / 100} Acre Lot` : '',
    sqft ? `${new Intl.NumberFormat('en-US').format(sqft)} sqft` : '',
    pricePerSqft ? `$${new Intl.NumberFormat('en-US').format(pricePerSqft)}/sqft` : ''
  ].filter(Boolean)

  return (
    <Box sx={{ pt: 3 }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 2
        }}
      >
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Typography
              component="h1"
              sx={{ fontSize: { xs: 26, md: 30 }, fontWeight: 700, color: curb.ink }}
            >
              {formatUsd(price)}
            </Typography>
            {reduction > 0 && (
              <Chip
                label={`REDUCED ${formatUsdCompact(reduction)}`}
                size="small"
                sx={{
                  bgcolor: curb.amberSoft,
                  color: curb.amber,
                  fontWeight: 700,
                  fontSize: 11,
                  letterSpacing: '0.04em',
                  borderRadius: `${curb.radius}px`
                }}
              />
            )}
          </Box>
          <Typography sx={{ color: curb.ink, fontSize: 15, mt: 0.5 }}>
            {fullAddress}
          </Typography>
        </Box>

        {monthlyEstimate && (
          <Box
            sx={{
              bgcolor: curb.paper,
              border: `1px solid ${curb.border}`,
              borderRadius: `${curb.radius}px`,
              px: 2,
              py: 1.25,
              textAlign: 'right'
            }}
          >
            <Typography sx={{ fontSize: 13.5, color: curb.muted }}>
              Est. Mortgage{' '}
              <Box component="span" sx={{ color: curb.ink, fontWeight: 700 }}>
                {formatUsd(monthlyEstimate)}/mo
              </Box>
            </Typography>
            <Link
              href="#calculator"
              onClick={scrollToCalculator}
              underline="hover"
              sx={{ color: curb.accent, fontSize: 12.5, fontWeight: 600 }}
            >
              Payment Calculator →
            </Link>
          </Box>
        )}
      </Box>

      {/* Big stat numbers */}
      {stats.length > 0 && (
        <Box sx={{ display: 'flex', gap: { xs: 3, md: 5 }, mt: 2.5 }}>
          {stats.map((stat) => (
            <Box key={stat.label}>
              <Typography
                sx={{
                  fontSize: { xs: 24, md: 28 },
                  fontWeight: 800,
                  color: curb.ink,
                  lineHeight: 1.1
                }}
              >
                {stat.value}
              </Typography>
              <Typography
                sx={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: curb.faint,
                  letterSpacing: '0.08em'
                }}
              >
                {stat.label}
              </Typography>
            </Box>
          ))}
        </Box>
      )}

      {/* Fact chips */}
      {factChips.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 2.5 }}>
          {factChips.map((label) => (
            <Chip
              key={label}
              label={label}
              size="small"
              sx={{
                bgcolor: curb.paper,
                border: `1px solid ${curb.border}`,
                color: curb.ink,
                fontSize: 12.5,
                fontWeight: 500,
                borderRadius: `${curb.radius}px`
              }}
            />
          ))}
        </Box>
      )}
    </Box>
  )
}

export default CurbListingHeader

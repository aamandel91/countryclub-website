'use client'

import React from 'react'
import Image from 'next/image'
import NextLink from 'next/link'

import { Box, Chip, Typography } from '@mui/material'

import { type Property } from 'services/API'
import { generateStaticPropertyUrl } from 'utils/propertyUrls'
import { getCDNPath } from 'utils/urls'

import CurbSection from './CurbSection'
import { curb, formatUsd, parseNum } from './tokens'

interface CurbSoldSimilarsProps {
  properties: Property[]
  addressLabel: string
}

// Roadmap T9: server-fetched recent solds in the same city and price band,
// rendered as cards with sold prices, linking to their sold PDPs.
const CurbSoldSimilars: React.FC<CurbSoldSimilarsProps> = ({
  properties,
  addressLabel
}) => {
  if (properties.length === 0) return null

  return (
    <CurbSection
      id="sold-nearby"
      eyebrow="Recently Sold"
      title={`Sold homes similar to ${addressLabel}`}
      bare
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: '1fr 1fr',
            md: '1fr 1fr 1fr'
          },
          gap: 2
        }}
      >
        {properties.map((listing) => {
          const address = listing.address || {}
          const street = [
            address.streetNumber,
            address.streetName,
            address.streetSuffix
          ]
            .filter(Boolean)
            .join(' ')
          const soldPrice = parseNum(listing.soldPrice)
          const soldDate = listing.soldDate
            ? new Date(listing.soldDate).toLocaleDateString('en-US', {
                month: 'short',
                year: 'numeric'
              })
            : null
          const beds = parseNum(listing.details?.numBedrooms)
          const baths = parseNum(listing.details?.numBathrooms)
          const sqft = parseNum(listing.details?.sqft)
          const imgUrl = listing.images?.[0]
            ? listing.images[0].startsWith('http')
              ? listing.images[0]
              : getCDNPath(listing.images[0], 'medium')
            : null

          return (
            <Box
              key={listing.mlsNumber}
              component={NextLink}
              href={generateStaticPropertyUrl(address)}
              sx={{
                textDecoration: 'none',
                bgcolor: curb.paper,
                border: `1px solid ${curb.border}`,
                borderRadius: `${curb.radiusLg}px`,
                overflow: 'hidden',
                display: 'block',
                transition: 'box-shadow 0.2s',
                '&:hover': { boxShadow: '0 4px 16px rgba(0,0,0,0.08)' }
              }}
            >
              <Box sx={{ position: 'relative', height: 150 }}>
                {imgUrl ? (
                  <Image
                    src={imgUrl}
                    alt={`Photo of ${street}`}
                    fill
                    style={{ objectFit: 'cover' }}
                    sizes="(max-width: 600px) 100vw, 33vw"
                  />
                ) : (
                  <Box sx={{ height: '100%', bgcolor: 'grey.200' }} />
                )}
                <Chip
                  label={soldDate ? `SOLD ${soldDate.toUpperCase()}` : 'SOLD'}
                  size="small"
                  sx={{
                    position: 'absolute',
                    top: 10,
                    left: 10,
                    bgcolor: curb.greenSoft,
                    color: curb.green,
                    fontWeight: 700,
                    fontSize: 10.5,
                    letterSpacing: '0.04em',
                    borderRadius: `${curb.radius}px`,
                    height: 22
                  }}
                />
              </Box>
              <Box sx={{ p: 1.5 }}>
                <Typography
                  sx={{ fontSize: 17, fontWeight: 800, color: curb.ink }}
                >
                  {soldPrice ? formatUsd(soldPrice) : '—'}
                </Typography>
                <Typography
                  sx={{
                    fontSize: 13,
                    color: curb.muted,
                    mt: 0.25,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {street}, {address.city}
                </Typography>
                {(beds || baths || sqft) && (
                  <Typography
                    sx={{ fontSize: 12.5, color: curb.faint, mt: 0.5 }}
                  >
                    {[
                      beds ? `${beds} bd` : '',
                      baths ? `${baths} ba` : '',
                      sqft
                        ? `${new Intl.NumberFormat('en-US').format(sqft)} sqft`
                        : ''
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Typography>
                )}
              </Box>
            </Box>
          )
        })}
      </Box>
    </CurbSection>
  )
}

export default CurbSoldSimilars

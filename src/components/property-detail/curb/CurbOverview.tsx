'use client'

import React, { useState } from 'react'

import { Box, Button, Typography } from '@mui/material'

import { type Property } from 'services/API'

import CurbSection from './CurbSection'
import { curb } from './tokens'

interface CurbOverviewProps {
  property: Property
}

// "About this home": listing description with a Show More clamp, plus the
// MLS freshness line and listing brokerage attribution.
const CurbOverview: React.FC<CurbOverviewProps> = ({ property }) => {
  const [expanded, setExpanded] = useState(false)
  const description = property.details?.description || ''
  const isLong = description.length > 700

  const updatedOn = property.updatedOn || property.timestamps?.idxUpdated
  const updatedDisplay = updatedOn
    ? new Date(updatedOn).toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric'
      })
    : null

  const brokerage = property.office?.brokerageName

  return (
    <CurbSection id="overview" eyebrow="Overview" title="About this home">
      {description ? (
        <>
          <Typography
            sx={{
              color: curb.ink,
              fontSize: 15,
              lineHeight: 1.7,
              whiteSpace: 'pre-line',
              ...(isLong && !expanded
                ? {
                    display: '-webkit-box',
                    WebkitLineClamp: 8,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }
                : {})
            }}
          >
            {description}
          </Typography>
          {isLong && (
            <Button
              onClick={() => setExpanded((v) => !v)}
              sx={{
                mt: 1,
                p: 0,
                minWidth: 0,
                color: curb.accent,
                fontWeight: 600,
                fontSize: 14,
                '&:hover': { bgcolor: 'transparent', color: curb.accentDark }
              }}
            >
              {expanded ? 'Show Less' : 'Show More'}
            </Button>
          )}
        </>
      ) : (
        <Typography sx={{ color: curb.muted, fontSize: 15 }}>
          No description provided for this listing.
        </Typography>
      )}

      <Box
        sx={{
          mt: 2.5,
          pt: 2,
          borderTop: `1px solid ${curb.border}`,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.5
        }}
      >
        <Typography sx={{ color: curb.faint, fontSize: 12.5 }}>
          Listings checked every few minutes. MLS# {property.mlsNumber}
          {updatedDisplay ? ` was Last Updated: ${updatedDisplay}.` : '.'}
        </Typography>
        {brokerage && (
          <Typography
            sx={{ color: curb.muted, fontSize: 12.5, fontWeight: 600 }}
          >
            Listed by {brokerage}
          </Typography>
        )}
      </Box>
    </CurbSection>
  )
}

export default CurbOverview

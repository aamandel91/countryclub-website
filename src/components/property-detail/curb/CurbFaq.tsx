'use client'

import React from 'react'

import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Typography
} from '@mui/material'

import { type Property } from 'services/API'

import CurbSection from './CurbSection'
import { curb, formatUsd, formatUsdCompact, parseNum } from './tokens'

interface MarketStatsLike {
  averagePrice?: number | null
  medianPrice?: number | null
  totalActiveListings?: number | null
  averageDaysOnMarket?: number | null
}

interface CurbFaqProps {
  property: Property
  marketStats?: MarketStatsLike | null
}

// Data-generated FAQ accordion for the listing.
const CurbFaq: React.FC<CurbFaqProps> = ({ property, marketStats }) => {
  const street = `${[
    property.address?.streetNumber,
    property.address?.streetName,
    property.address?.streetSuffix
  ]
    .filter(Boolean)
    .join(' ')}`
  const city = property.address?.city
  const neighborhood = property.address?.neighborhood
  const areaName = neighborhood || city || 'the area'

  const price = parseNum(property.listPrice)
  const beds = parseNum(property.details?.numBedrooms)
  const baths = parseNum(property.details?.numBathrooms)
  const sqft = parseNum(property.details?.sqft)
  const acres = property.lot?.acres
  const yearBuilt = property.details?.yearBuilt
  const propertyType = property.details?.propertyType
  const pricePerSqft = price && sqft ? Math.round(price / sqft) : 0

  const faqs: Array<{ q: string; a: string }> = []

  if (price) {
    const parts = [
      beds ? `${beds} bedrooms` : '',
      baths ? `${baths} bathrooms` : '',
      sqft ? `${new Intl.NumberFormat('en-US').format(sqft)} square feet` : '',
      acres ? `${acres} acres` : ''
    ].filter(Boolean)
    faqs.push({
      q: `How much is ${street}?`,
      a: `${street} is listed for ${formatUsd(price)}.${
        parts.length ? ` It features ${parts.join(', ')}.` : ''
      }${yearBuilt ? ` Built in ${yearBuilt}.` : ''}`
    })
  }

  if (city) {
    faqs.push({
      q: `What neighborhood is ${street} in?`,
      a: neighborhood
        ? `${street} is located in the ${neighborhood} neighborhood of ${city}, ${property.address?.state}.`
        : `${street} is located in ${city}, ${property.address?.state}.`
    })
  }

  if (price && marketStats?.medianPrice) {
    const median = marketStats.medianPrice
    const pctDiff = Math.round(((price - median) / median) * 100)
    const direction = pctDiff >= 0 ? 'higher' : 'lower'
    faqs.push({
      q: `How does ${street} compare to other homes in ${areaName}?`,
      a: `The asking price of ${formatUsd(price)} is ${Math.abs(pctDiff)}% ${direction} than the median home price of ${formatUsdCompact(median)} in ${areaName}.${
        pricePerSqft
          ? ` This home is priced at $${new Intl.NumberFormat('en-US').format(pricePerSqft)} per square foot.`
          : ''
      }${
        marketStats.averageDaysOnMarket
          ? ` Homes in ${areaName} average ${Math.round(marketStats.averageDaysOnMarket)} days on market.`
          : ''
      }`
    })
  }

  if (yearBuilt || acres || propertyType) {
    faqs.push({
      q: `What are the details of ${street}?`,
      a: `${street}${yearBuilt ? ` was built in ${yearBuilt}` : ''}${
        acres ? `${yearBuilt ? ' and' : ''} sits on ${acres} acres of land` : ''
      }${
        propertyType
          ? `${yearBuilt || acres ? ', and' : ''} is a ${propertyType.toLowerCase()} style home`
          : ''
      }.`
    })
  }

  if (faqs.length === 0) return null

  return (
    <CurbSection
      id="faq"
      eyebrow="Good to Know"
      title="Frequently asked questions"
    >
      {faqs.map(({ q, a }, i) => (
        <Accordion
          key={i}
          disableGutters
          elevation={0}
          sx={{
            bgcolor: 'transparent',
            borderBottom:
              i < faqs.length - 1 ? `1px solid ${curb.border}` : 'none',
            '&:before': { display: 'none' }
          }}
        >
          <AccordionSummary
            expandIcon={<ExpandMoreIcon sx={{ color: curb.muted }} />}
            sx={{ px: 0, minHeight: 52 }}
          >
            <Typography sx={{ fontSize: 15, fontWeight: 600, color: curb.ink }}>
              {q}
            </Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ px: 0, pt: 0 }}>
            <Typography
              sx={{ fontSize: 14.5, color: curb.muted, lineHeight: 1.65 }}
            >
              {a}
            </Typography>
          </AccordionDetails>
        </Accordion>
      ))}
    </CurbSection>
  )
}

export default CurbFaq

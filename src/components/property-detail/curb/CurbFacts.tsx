'use client'

import React from 'react'

import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Link,
  Typography
} from '@mui/material'

import { type Property } from 'services/API'
import { usePropertyDetails } from 'providers/PropertyDetailsProvider'

import CurbSection from './CurbSection'
import { curb, formatUsd, parseNum } from './tokens'

interface CurbFactsProps {
  property: Property
  // Street address woven into the H2 (roadmap T8).
  addressLabel?: string
}

type FactPair = { label: string; value: string; href?: string }

const FactGroup = ({ title, facts }: { title: string; facts: FactPair[] }) => {
  if (facts.length === 0) return null
  return (
    <Box sx={{ mb: 3, '&:last-of-type': { mb: 0 } }}>
      <Typography
        sx={{ fontSize: 15, fontWeight: 700, color: curb.ink, mb: 1 }}
      >
        {title}
      </Typography>
      <Box>
        {facts.map(({ label, value, href }) => (
          <Box
            key={label}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              gap: 2,
              py: 0.9,
              borderBottom: `1px solid ${curb.border}`,
              '&:last-of-type': { borderBottom: 'none' }
            }}
          >
            <Typography sx={{ fontSize: 14, color: curb.muted }}>
              {label}
            </Typography>
            {href ? (
              <Link
                href={href}
                underline="hover"
                sx={{
                  fontSize: 14,
                  color: curb.accent,
                  fontWeight: 500,
                  textAlign: 'right'
                }}
              >
                {value}
              </Link>
            ) : (
              <Typography
                sx={{
                  fontSize: 14,
                  color: curb.ink,
                  fontWeight: 500,
                  textAlign: 'right'
                }}
              >
                {value}
              </Typography>
            )}
          </Box>
        ))}
      </Box>
    </Box>
  )
}

const pair = (label: string, value: unknown): FactPair | null => {
  if (value === undefined || value === null || value === '' || value === '0')
    return null
  return { label, value: String(value) }
}

const compact = (items: Array<FactPair | null>): FactPair[] =>
  items.filter((f): f is FactPair => f !== null)

// "Facts & features": grouped key facts + accordions for the long-tail
// resolver sections (rooms, interior, exterior, utilities...).
const CurbFacts: React.FC<CurbFactsProps> = ({ property, addressLabel }) => {
  const detailSections = usePropertyDetails()

  const price = parseNum(property.listPrice)
  const originalPrice = parseNum(property.originalPrice)
  const sqft = parseNum(property.details?.sqft)
  const hoa = property.condominium?.fees?.maintenance
    ? parseNum(property.condominium.fees.maintenance)
    : parseNum(property.condominium?.maintenance as string | number | undefined)

  const listDateDisplay = property.listDate
    ? new Date(property.listDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })
    : null

  const overview = compact([
    pair('Property Type', property.details?.propertyType),
    pair('Style', property.details?.style),
    pair('Year Built', property.details?.yearBuilt),
    sqft
      ? pair('Square Feet', new Intl.NumberFormat('en-US').format(sqft))
      : null,
    pair('Bedrooms', property.details?.numBedrooms),
    pair('Bathrooms', property.details?.numBathrooms),
    pair('Garage Spaces', property.details?.numGarageSpaces),
    pair('Parking Spaces', property.details?.numParkingSpaces)
  ])

  const statusLabel =
    property.status === 'A'
      ? 'Active'
      : property.status === 'U'
        ? 'Off Market'
        : property.status

  const financials = compact([
    pair('Current Status', statusLabel),
    listDateDisplay ? pair('List Date', listDateDisplay) : null,
    price ? pair('Current List Price', formatUsd(price)) : null,
    originalPrice && originalPrice !== price
      ? pair('Original List Price', formatUsd(originalPrice))
      : null,
    pair('Days on Market', property.daysOnMarket),
    hoa ? pair('HOA Fees', `${formatUsd(hoa)}/mo`) : null,
    property.taxes?.annualAmount
      ? pair('Tax Amount', formatUsd(property.taxes.annualAmount))
      : null,
    pair('Tax Year', property.taxes?.assessmentYear)
  ])

  const slugify = (text: string) => text.toLowerCase().replace(/\s+/g, '-')
  const citySlug = property.address?.city
    ? slugify(property.address.city)
    : null

  // Roadmap T4: City / ZIP / Community values link to their area pages so
  // every PDP distributes authority into the clean-URL routes.
  const location = compact([
    pair('County', property.address?.district),
    property.address?.city && citySlug
      ? { label: 'City', value: property.address.city, href: `/${citySlug}` }
      : null,
    property.address?.zip && citySlug
      ? {
          label: 'Zip Code',
          value: property.address.zip,
          href: `/${citySlug}/${property.address.zip}`
        }
      : null,
    property.address?.neighborhood && citySlug
      ? {
          label: 'Neighborhood',
          value: property.address.neighborhood,
          href: `/${citySlug}/${slugify(property.address.neighborhood)}`
        }
      : null,
    pair(
      'Street Address',
      `${[
        property.address?.streetNumber,
        property.address?.streetName,
        property.address?.streetSuffix
      ]
        .filter(Boolean)
        .join(' ')}, ${property.address?.city}, ${property.address?.state} ${property.address?.zip}`
    ),
    pair('Zoning', property.details?.zoning)
  ])

  const lot = compact([
    property.lot?.acres ? pair('Lot Size', `${property.lot.acres} Acres`) : null,
    pair('Lot Depth', property.lot?.depth),
    pair('Lot Frontage', property.lot?.width),
    pair('Water Source', property.details?.waterSource),
    pair('Sewer', property.details?.sewer)
  ])

  // Long-tail accordions from the class-specific resolver, skipping groups
  // already covered above.
  const accordionSections: Array<{ title: string; key: string }> = [
    { title: 'Rooms', key: 'rooms' },
    { title: 'Interior Features', key: 'features' },
    { title: 'Appliances', key: 'appliances' },
    { title: 'Exterior Features', key: 'exterior' },
    { title: 'Utilities', key: 'utilities' }
  ]

  return (
    <CurbSection
      id="details"
      eyebrow="The Details"
      title={
        addressLabel
          ? `Facts & features of ${addressLabel}`
          : 'Facts & features'
      }
    >
      <FactGroup title="Overview" facts={overview} />
      <FactGroup title="Financials" facts={financials} />
      <FactGroup title="Location" facts={location} />
      <FactGroup title="Lot & Utilities" facts={lot} />

      <Box sx={{ mt: 1 }}>
        {accordionSections.map(({ title, key }) => {
          const groups =
            detailSections[key as keyof typeof detailSections] || []
          const rows: FactPair[] = groups.flatMap((group) =>
            group.items
              .filter(
                (item) =>
                  item.value !== undefined &&
                  item.value !== null &&
                  String(item.value).trim() !== ''
              )
              .map((item) => ({
                label: item.label || group.title || title,
                value: String(item.value)
              }))
          )
          if (rows.length === 0) return null
          return (
            <Accordion
              key={key}
              disableGutters
              elevation={0}
              sx={{
                bgcolor: 'transparent',
                border: 'none',
                borderTop: `1px solid ${curb.border}`,
                '&:before': { display: 'none' }
              }}
            >
              <AccordionSummary
                expandIcon={<ExpandMoreIcon sx={{ color: curb.muted }} />}
                sx={{ px: 0, minHeight: 48 }}
              >
                <Typography
                  sx={{ fontSize: 15, fontWeight: 700, color: curb.ink }}
                >
                  {title}
                </Typography>
              </AccordionSummary>
              <AccordionDetails sx={{ px: 0, pt: 0 }}>
                {rows.map(({ label, value }, i) => (
                  <Box
                    key={`${label}-${i}`}
                    sx={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 2,
                      py: 0.9,
                      borderBottom: `1px solid ${curb.border}`,
                      '&:last-of-type': { borderBottom: 'none' }
                    }}
                  >
                    <Typography sx={{ fontSize: 14, color: curb.muted }}>
                      {label}
                    </Typography>
                    <Typography
                      sx={{
                        fontSize: 14,
                        color: curb.ink,
                        fontWeight: 500,
                        textAlign: 'right'
                      }}
                    >
                      {value}
                    </Typography>
                  </Box>
                ))}
              </AccordionDetails>
            </Accordion>
          )
        })}
      </Box>
    </CurbSection>
  )
}

export default CurbFacts

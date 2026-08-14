import dayjs from 'dayjs'

import propsConfig from '@configs/properties'
import { tenant } from '@/configs/tenant.config'

import { type Property, type PropertyAddress } from 'services/API'

import { capitalize, joinNonEmpty } from '../strings'
import { getCDNPath } from '../urls'

import { sanitizeScrubbed, sanitizeStreetNumber } from './sanitizers'
import { getSeoTitle, getSeoUrl } from './seo'
import { scrubbed } from '.'

export const formatShortAddress = (
  address: Partial<PropertyAddress>,
  removeScrubbed: boolean = false
) => {
  const {
    unitNumber,
    streetNumber,
    streetName,
    streetSuffix,
    streetDirection
  } = address
  const sanitizedUnit = unitNumber?.replaceAll(/(#|APT)/g, '').trim()
  const formattedUnit =
    sanitizedUnit && sanitizedUnit !== streetNumber ? `#${sanitizedUnit} -` : ''

  return joinNonEmpty(
    [
      // special case for unitNumber
      removeScrubbed && scrubbed(unitNumber) ? '' : formattedUnit,
      sanitizeStreetNumber(streetNumber || ''),
      capitalize(streetName?.toLowerCase()),
      capitalize(streetSuffix?.toLowerCase()),
      streetDirection?.toUpperCase() || ''
    ].map((value) => (removeScrubbed ? sanitizeScrubbed(value) : value)),
    ' '
  )
}

export const formatFullAddress = (
  address: Partial<PropertyAddress>,
  removeScrubbed: boolean = false
): string => {
  const { city, state, zip } = address
  return joinNonEmpty(
    [
      formatShortAddress(address, removeScrubbed),
      capitalize(city?.toLowerCase()),
      capitalize(state),
      scrubbed(zip) ? zip : String(zip || '').toUpperCase()
    ].map((value) => (removeScrubbed ? sanitizeScrubbed(value || '') : value)),
    ', '
  ).replace(/\s+/g, ' ')
}

// Roadmap T7 meta-description formula for active listings: address + photo
// count + key facts + list date + price. Returns null when the listing lacks
// the data (caller falls back to the MLS description).
export const formatListingMetaDescription = (
  property: Property
): string | null => {
  if (!['a', 'active'].includes((property.status || '').toLowerCase())) {
    return null
  }
  const address = formatFullAddress(property.address || {}, true)
  const price = property.listPrice ? parseFloat(property.listPrice) : 0
  if (!address || !price) return null

  const facts = [
    property.details?.numBedrooms && `${property.details.numBedrooms} bed`,
    property.details?.numBathrooms && `${property.details.numBathrooms} bath`,
    property.details?.sqft &&
      `${Number(property.details.sqft).toLocaleString('en-US')} sqft`
  ]
    .filter(Boolean)
    .join(', ')
  if (!facts) return null

  const photoCount = property.images?.length || 0
  const listDate = property.listDate
    ? new Date(property.listDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      })
    : null

  return `${address} - ${tenant.brand.siteName} has ${photoCount} photos of this ${facts} home${listDate ? ` listed on ${listDate}` : ''} for $${Math.round(price).toLocaleString('en-US')}.`
}

export const formatMetadata = (property: Property, host?: string | null) => {
  const {
    details: { description },
    images
  } = property

  const metaTitle = getSeoTitle(property)
  const metaDescription =
    formatListingMetaDescription(property) ||
    (scrubbed(description) ? propsConfig.scrubbedDescriptionLabel : description)
  const ogImage = images?.[0] ? getCDNPath(images[0], 'large') : undefined

  return {
    // getSeoTitle already ends with the brand name; absolute keeps the root
    // layout's "%s | {brand}" template from appending it a second time.
    title: { absolute: metaTitle },
    description: metaDescription,
    openGraph: {
      title: metaTitle,
      description: metaDescription,
      url: host + getSeoUrl(property),
      type: 'website' as const,
      ...(ogImage && {
        images: [{ url: ogImage, width: 1200, height: 630 }]
      })
    },
    twitter: {
      card: 'summary_large_image' as const,
      title: metaTitle,
      description: metaDescription,
      ...(ogImage && { images: [ogImage] })
    }
  }
}

export const formatAreaName = (area: string) =>
  capitalize(area).replace(/\//g, ' / ').replace(/\s+/g, ' ')

export const formatMultiLineText = (text: string) => {
  const trimmedText = text.replace('<-more->', ' ').replace(/\r/g, '').trim()
  const paragraphDivider = trimmedText.includes('\n\n') ? '\n\n' : '\n'
  return trimmedText
    .split(paragraphDivider)
    .map((p) => `<p style="margin: 16px 0">${p}</p>`)
    .join('')
    .replace(/\s+/g, ' ')
}

export const formatRawData = (raw: string | undefined) => {
  return !raw || !raw.trim()
    ? ''
    : String(raw)
        .trim()
        .replace(/\r/g, '')
        .replace(/\n\n/g, '<br />')
        .replace(/,/g, ', ')
        .replace(/\//g, ' / ')
        .replace(/\s+/g, ' ')
}

export const formatOpenHouseTimeRange = (start: string, end: string) => {
  const startDate = dayjs(start).format('ddd, MMM D, ')

  const startTime =
    dayjs(start).format('h') +
    (dayjs(start).minute() ? `:${dayjs(start).minute()}` : '')
  const endTime =
    dayjs(end).format('h') +
    (dayjs(end).minute() ? `:${dayjs(end).minute()}` : '')

  const startTimeSuffix = dayjs(start).format('A')
  const endTimeSuffix = dayjs(end).format('A')

  return `${startDate}${
    startTime !== endTime
      ? `${startTime}${startTimeSuffix !== endTimeSuffix ? startTimeSuffix : ''}-`
      : ''
  }${endTime}${endTimeSuffix}`
}

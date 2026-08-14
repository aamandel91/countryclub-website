'use client'

import React from 'react'

import {
  Box,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography
} from '@mui/material'

import {
  type HistoryItemType,
  type ListingLastStatus,
  listingLastStatusMapping,
  type Property
} from 'services/API'

import CurbSection from './CurbSection'
import { curb, formatUsd, parseNum } from './tokens'

interface CurbHistoryTableProps {
  property: Property
  transactionHistory?: HistoryItemType[]
  // Street address woven into the H2 (roadmap T8).
  addressLabel?: string
}

interface HistoryRow {
  date: Date | null
  mlsNumber: string
  details: string
  price: number
  statusLabel: string
  statusKind: 'sold' | 'active' | 'change' | 'ended'
}

const statusKindOf = (
  lastStatus: ListingLastStatus | undefined
): HistoryRow['statusKind'] => {
  if (!lastStatus) return 'active'
  if (lastStatus === 'Sld' || lastStatus === 'Lsd') return 'sold'
  if (lastStatus === 'Pc' || lastStatus === 'Ext') return 'change'
  if (['Sus', 'Exp', 'Ter', 'Dft'].includes(lastStatus)) return 'ended'
  return 'active'
}

const statusPillSx = (kind: HistoryRow['statusKind']) => {
  switch (kind) {
    case 'sold':
      return { bgcolor: curb.greenSoft, color: curb.green }
    case 'change':
      return { bgcolor: curb.amberSoft, color: curb.amber }
    case 'ended':
      return { bgcolor: '#EFEFEF', color: curb.muted }
    default:
      return { bgcolor: curb.accentSoft, color: curb.accent }
  }
}

const daysBetween = (a: Date, b: Date): number =>
  Math.max(0, Math.round((b.getTime() - a.getTime()) / 86_400_000))

// MLS feeds use ancient placeholder dates (e.g. 1900-01-01) for unknowns.
const isPlausibleDate = (d: Date | null): d is Date =>
  d !== null && !isNaN(d.getTime()) && d.getFullYear() >= 1950

// "Price & listing history" table: one row per listing event, newest first.
const CurbHistoryTable: React.FC<CurbHistoryTableProps> = ({
  property,
  transactionHistory,
  addressLabel
}) => {
  const items: HistoryItemType[] =
    transactionHistory && transactionHistory.length > 0
      ? transactionHistory
      : property.history || []

  const rows: HistoryRow[] = []

  // Current listing as the top row.
  const currentPrice = parseNum(property.listPrice)
  const originalPrice = parseNum(property.originalPrice)
  if (property.listDate && currentPrice) {
    const listDate = new Date(property.listDate)
    if (originalPrice > currentPrice) {
      rows.push({
        date: property.timestamps?.idxUpdated
          ? new Date(property.timestamps.idxUpdated)
          : listDate,
        mlsNumber: property.mlsNumber,
        details: `Price Reduced ${formatUsd(currentPrice - originalPrice)}`,
        price: currentPrice,
        statusLabel: 'PRICE CHANGE',
        statusKind: 'change'
      })
    }
    rows.push({
      date: listDate,
      mlsNumber: property.mlsNumber,
      details: 'Listed for sale',
      price: originalPrice || currentPrice,
      statusLabel:
        property.status === 'A' ? 'ACTIVE' : 'LISTED',
      statusKind: 'active'
    })
  }

  for (const item of items) {
    if (item.mlsNumber === property.mlsNumber) continue
    const rawListDate = item.listDate ? new Date(item.listDate) : null
    const rawSoldDate = item.soldDate ? new Date(item.soldDate) : null
    const rawEndedDate = item.timestamps?.terminatedDate
      ? new Date(item.timestamps.terminatedDate)
      : item.timestamps?.unavailableDate
        ? new Date(item.timestamps.unavailableDate)
        : null
    const listDate = isPlausibleDate(rawListDate) ? rawListDate : null
    const soldDate = isPlausibleDate(rawSoldDate) ? rawSoldDate : null
    const endedDate = isPlausibleDate(rawEndedDate) ? rawEndedDate : null
    const kind = statusKindOf(item.lastStatus)
    const eventDate = soldDate || endedDate || listDate
    // Scrubbed/placeholder rows without a price carry no information.
    if (!item.soldPrice && !parseNum(item.listPrice)) continue
    if (!eventDate) continue
    const daysActive =
      listDate && eventDate ? daysBetween(listDate, eventDate) : null

    const label =
      listingLastStatusMapping[item.lastStatus]?.toUpperCase() || 'LISTED'

    rows.push({
      date: eventDate,
      mlsNumber: item.mlsNumber,
      details:
        kind === 'sold'
          ? `Sold${daysActive !== null ? ` - ${daysActive} Days` : ''}`
          : kind === 'ended'
            ? `${listingLastStatusMapping[item.lastStatus] || 'Ended'}${daysActive !== null ? ` - ${daysActive} Days` : ''}`
            : 'Listed for sale',
      price: item.soldPrice ?? parseNum(item.listPrice),
      statusLabel: kind === 'sold' ? 'SOLD' : label,
      statusKind: kind
    })
  }

  rows.sort((a, b) => (b.date?.getTime() ?? 0) - (a.date?.getTime() ?? 0))

  if (rows.length === 0) return null

  const headSx = {
    color: curb.faint,
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase' as const,
    borderBottom: `1px solid ${curb.border}`,
    py: 1,
    px: 1.5
  }

  const cellSx = {
    fontSize: 14,
    color: curb.ink,
    borderBottom: `1px solid ${curb.border}`,
    py: 1.5,
    px: 1.5
  }

  return (
    <CurbSection
      id="history"
      eyebrow="Listing History"
      title={
        addressLabel
          ? `Price & listing history for ${addressLabel}`
          : 'Price & listing history'
      }
    >
      <Box sx={{ overflowX: 'auto' }}>
        <Table size="small" sx={{ minWidth: 560 }}>
          <TableHead>
            <TableRow>
              <TableCell sx={headSx}>Date</TableCell>
              <TableCell sx={headSx}>MLS #</TableCell>
              <TableCell sx={headSx}>Details</TableCell>
              <TableCell sx={headSx}>Price</TableCell>
              <TableCell sx={headSx}>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((row, i) => (
              <TableRow key={`${row.mlsNumber}-${i}`}>
                <TableCell sx={cellSx}>
                  {row.date
                    ? row.date.toLocaleDateString('en-US', {
                        month: '2-digit',
                        day: '2-digit',
                        year: 'numeric'
                      })
                    : '—'}
                </TableCell>
                <TableCell sx={{ ...cellSx, color: curb.muted }}>
                  {row.mlsNumber}
                </TableCell>
                <TableCell sx={cellSx}>{row.details}</TableCell>
                <TableCell sx={{ ...cellSx, fontWeight: 600 }}>
                  {row.price ? formatUsd(row.price) : '—'}
                </TableCell>
                <TableCell sx={cellSx}>
                  <Chip
                    label={row.statusLabel}
                    size="small"
                    sx={{
                      ...statusPillSx(row.statusKind),
                      fontWeight: 700,
                      fontSize: 10.5,
                      letterSpacing: '0.04em',
                      borderRadius: `${curb.radius}px`,
                      height: 22
                    }}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Box>
      <Typography sx={{ color: curb.faint, fontSize: 12, mt: 1.5 }}>
        History shown reflects MLS listing events for this address and may not
        include off-market transfers.
      </Typography>
    </CurbSection>
  )
}

export default CurbHistoryTable

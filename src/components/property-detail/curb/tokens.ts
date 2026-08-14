// Design tokens for the Curbscout-style property details page.
export const curb = {
  bg: '#F9F7F6',
  paper: '#FFFFFF',
  ink: '#171717',
  muted: '#6B6B6B',
  faint: '#8A8A8A',
  border: '#E8E8E8',
  accent: '#E46349',
  accentDark: '#C74B32',
  accentSoft: 'rgba(228, 99, 73, 0.08)',
  green: '#1B7F4B',
  greenSoft: '#E6F4EC',
  amber: '#B45309',
  amberSoft: '#FDF0E3',
  radius: 6,
  radiusLg: 12,
  font: 'Inter, "Inter Fallback", system-ui, -apple-system, sans-serif'
} as const

export const formatUsd = (value: number): string =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value)

// $14,950,000 -> "$14.9M", $325,000 -> "$325K"
export const formatUsdCompact = (value: number): string => {
  if (value >= 1_000_000) {
    const millions = value / 1_000_000
    const rounded =
      millions >= 100 ? Math.round(millions) : Math.round(millions * 100) / 100
    return `$${String(rounded).replace(/\.0+$/, '')}M`
  }
  if (value >= 1_000) return `$${Math.round(value / 1_000)}K`
  return formatUsd(value)
}

export const parseNum = (value: number | string | undefined | null): number => {
  if (value === undefined || value === null) return 0
  const num = typeof value === 'number' ? value : parseFloat(value)
  return isNaN(num) ? 0 : num
}

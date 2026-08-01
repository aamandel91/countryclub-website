#!/usr/bin/env node
/**
 * CI guard against bundle-size regressions.
 *
 * Reads .next/app-build-manifest.json (requires a completed `next build`),
 * computes each budgeted route's first-load JS — the union of the route's
 * chunk files and the root layout's — as gzipped bytes, and fails if any
 * route exceeds its budget.
 *
 * Budgets are set ~10% above the post-optimization actuals. If you trip this
 * check, you almost certainly imported something heavy (a barrel re-export,
 * mapbox/recharts/date-pickers, a form stack) into a hot route — run
 * `ANALYZE=1 npm run build` and inspect .next/stats.json, or compare the
 * per-route "First Load JS" column in the build output against main.
 */
import { existsSync, readFileSync, statSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import path from 'node:path'

// gzipped-bytes budgets per app-router page key, ~10% above the
// post-optimization actuals (327 / 377 / 378 / 373 / 403 KB).
const BUDGETS = {
  '/page': 360_000,
  '/homes/[slug]/page': 425_000,
  '/homedetails/[slug]/page': 425_000,
  '/[...slugs]/page': 420_000,
  '/city/[state]/[city]/page': 455_000
}

const manifestPath = path.join('.next', 'app-build-manifest.json')
if (!existsSync(manifestPath)) {
  console.error(
    'check-bundle-budget: .next/app-build-manifest.json not found — run `next build` first.'
  )
  process.exit(2)
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const layoutFiles = manifest.pages['/layout'] ?? []

const gzSizeCache = new Map()
const gzSize = (file) => {
  if (gzSizeCache.has(file)) return gzSizeCache.get(file)
  const p = path.join('.next', file)
  let size = 0
  if (existsSync(p) && statSync(p).isFile()) {
    size = gzipSync(readFileSync(p), { level: 9 }).length
  }
  gzSizeCache.set(file, size)
  return size
}

let failed = false
for (const [route, budget] of Object.entries(BUDGETS)) {
  const routeFiles = manifest.pages[route]
  if (!routeFiles) {
    console.warn(`~ ${route}: not found in manifest (route removed/renamed?)`)
    continue
  }
  const files = [...new Set([...routeFiles, ...layoutFiles])].filter((f) =>
    f.endsWith('.js')
  )
  const total = files.reduce((sum, f) => sum + gzSize(f), 0)
  const pct = ((total / budget) * 100).toFixed(0)
  const label = `${route}: ${(total / 1024).toFixed(0)}KB gz of ${(budget / 1024).toFixed(0)}KB budget (${pct}%)`
  if (total > budget) {
    console.error(`✗ ${label}`)
    failed = true
  } else {
    console.log(`✓ ${label}`)
  }
}

if (failed) {
  console.error(
    '\nBundle budget exceeded. See the header comment of scripts/check-bundle-budget.mjs for how to diagnose.'
  )
  process.exit(1)
}

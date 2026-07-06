import { NextResponse } from 'next/server'

import { loadSidebarConfig } from '@/utils/sidebarConfig'

/**
 * Public read of the sidebar widget config. The site sidebars call this to
 * decide which widgets render per page type; writes stay behind the
 * authenticated /api/admin/sidebar-config endpoint.
 */
export async function GET() {
  const config = await loadSidebarConfig()
  return NextResponse.json(config, {
    headers: { 'Cache-Control': 'public, max-age=300' }
  })
}

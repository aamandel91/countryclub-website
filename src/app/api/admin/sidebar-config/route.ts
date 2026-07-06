import { NextResponse } from 'next/server'

import { requireAdmin } from '@/utils/adminAuth'
import { loadSidebarConfig, saveSidebarConfig } from '@/utils/sidebarConfig'
import type { SidebarConfig } from '@/configs/defaults/sidebar-config'

export async function GET(request: Request) {
  const denied = await requireAdmin(request)
  if (denied) return denied

  // Falls back to code defaults when nothing has been saved yet, so the
  // admin editor always opens with the current live configuration.
  const config = await loadSidebarConfig()
  return NextResponse.json(config)
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request)
  if (denied) return denied

  try {
    const body = (await request.json()) as SidebarConfig
    await saveSidebarConfig(body)
    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json(
      { error: 'Failed to save config' },
      { status: 500 }
    )
  }
}

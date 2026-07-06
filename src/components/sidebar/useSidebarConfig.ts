'use client'

import { useEffect, useState } from 'react'

import {
  defaultSidebarConfig,
  type SidebarConfig,
  type SidebarPageType
} from '@/configs/defaults/sidebar-config'

// Fetched once per page load and shared across every sidebar on the page.
let cache: SidebarConfig | undefined
let pending: Promise<SidebarConfig> | null = null

async function loadConfig(): Promise<SidebarConfig> {
  try {
    const res = await fetch('/api/sidebar-config')
    if (!res.ok) return defaultSidebarConfig
    return (await res.json()) as SidebarConfig
  } catch {
    return defaultSidebarConfig
  }
}

/**
 * Resolves the admin-managed sidebar config for a page type. Returns the code
 * defaults immediately (so the sidebar renders without a flash) and swaps in
 * saved overrides once fetched.
 */
export function useSidebarConfig(pageType: SidebarPageType): {
  widgets: string[]
  enabled: boolean
  settings: SidebarConfig['widgetSettings']
} {
  const [config, setConfig] = useState<SidebarConfig>(
    cache ?? defaultSidebarConfig
  )

  useEffect(() => {
    if (cache) {
      setConfig(cache)
      return
    }
    pending = pending || loadConfig()
    pending.then((result) => {
      cache = result
      setConfig(result)
    })
  }, [])

  const page = config.pageTypes[pageType] ?? defaultSidebarConfig.pageTypes[pageType]
  return {
    widgets: page.widgets,
    enabled: page.enabled,
    settings: config.widgetSettings
  }
}

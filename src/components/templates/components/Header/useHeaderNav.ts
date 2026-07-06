import { useEffect, useState } from 'react'

import { tenant, type TenantNavItem } from '@/configs/tenant.config'
import APINavigation from '@/services/API/APINavigation'

// Fetched once per page load and shared by Header + MobileMenu.
let cache: TenantNavItem[] | null | undefined
let pending: Promise<TenantNavItem[] | null> | null = null

async function loadAdminNav(): Promise<TenantNavItem[] | null> {
  try {
    const { items } = await APINavigation.getItems({
      position: 'header',
      is_visible: true
    })
    if (!items?.length) return null
    return items.map((item) =>
      item.type === 'dropdown' || item.type === 'mega_menu'
        ? {
            label: item.label,
            children: (item.dropdown_items || []).map((d) => ({
              label: d.label,
              href: d.url
            }))
          }
        : { label: item.label, href: item.url || '/' }
    )
  } catch {
    return null
  }
}

/**
 * Header menu items. Admin-managed items (Navigation Builder, position
 * "header") take precedence; the tenant-config menu renders immediately as
 * the fallback so the header never flashes empty and still works when no
 * items exist in the database.
 */
export function useHeaderNav(): TenantNavItem[] | null {
  const [items, setItems] = useState<TenantNavItem[] | null>(
    cache ?? tenant.navigation?.header ?? null
  )

  useEffect(() => {
    if (cache !== undefined) {
      if (cache) setItems(cache)
      return
    }
    pending = pending || loadAdminNav()
    pending.then((result) => {
      cache = result
      if (result) setItems(result)
    })
  }, [])

  return items
}

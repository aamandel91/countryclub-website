'use client'

import React from 'react'

import type { SidebarPageType } from '@/configs/defaults/sidebar-config'

import Sidebar from './Sidebar'
import { useSidebarConfig } from './useSidebarConfig'
import { renderWidgets } from './widgetRegistry'

interface CitySidebarProps {
  city: string
  neighborhood?: string
  // Which admin page-type config drives this sidebar. Area pages share the
  // CitySidebar assembly but map to distinct config entries.
  pageType?: Extract<
    SidebarPageType,
    'city' | 'neighborhood' | 'subtype' | 'zip'
  >
}

export default function CitySidebar({
  city,
  neighborhood,
  pageType = 'city'
}: CitySidebarProps) {
  const { widgets, enabled, settings } = useSidebarConfig(pageType)
  if (!enabled) return null
  return (
    <Sidebar
      widgets={renderWidgets(widgets, { city, neighborhood, settings })}
    />
  )
}

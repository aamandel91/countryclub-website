'use client'

import React from 'react'

import Sidebar from './Sidebar'
import { useSidebarConfig } from './useSidebarConfig'
import { renderWidgets } from './widgetRegistry'

interface InfoPageSidebarProps {
  pageType?: 'about' | 'contact'
}

export default function InfoPageSidebar({
  pageType = 'about'
}: InfoPageSidebarProps) {
  const { widgets, enabled, settings } = useSidebarConfig(pageType)
  if (!enabled) return null
  return <Sidebar widgets={renderWidgets(widgets, { settings })} />
}

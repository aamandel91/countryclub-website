'use client'

import React from 'react'

import Sidebar from './Sidebar'
import { useSidebarConfig } from './useSidebarConfig'
import { renderWidgets } from './widgetRegistry'

export default function SellPageSidebar() {
  const { widgets, enabled, settings } = useSidebarConfig('sell')
  if (!enabled) return null
  return <Sidebar widgets={renderWidgets(widgets, { settings })} />
}

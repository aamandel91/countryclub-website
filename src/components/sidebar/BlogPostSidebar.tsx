'use client'

import React from 'react'

import Sidebar from './Sidebar'
import { useSidebarConfig } from './useSidebarConfig'
import { renderWidgets } from './widgetRegistry'

export default function BlogPostSidebar() {
  const { widgets, enabled, settings } = useSidebarConfig('blog')
  if (!enabled) return null
  return <Sidebar widgets={renderWidgets(widgets, { settings })} />
}

import React from 'react'

import type { SidebarWidgetSettings } from '@/configs/defaults/sidebar-config'

import BlogArchives from './BlogArchives'
import BlogCategories from './BlogCategories'
import BlogTags from './BlogTags'
import BrowseByType from './BrowseByType'
import BuyerResources from './BuyerResources'
import HowsTheMarket from './HowsTheMarket'
import PopularSearches from './PopularSearches'
import ReadyToChat from './ReadyToChat'
import RecentBlogs from './RecentBlogs'
import SearchWidget from './SearchWidget'
import SellerResources from './SellerResources'
import TodaysListings from './TodaysListings'

export interface WidgetContext {
  city?: string
  neighborhood?: string
  settings: SidebarWidgetSettings
}

// Maps a widget name (as stored in the sidebar config) to its element.
// Unknown names return null so a stale config entry is skipped rather than
// crashing the sidebar.
const REGISTRY: Record<
  string,
  (key: string, ctx: WidgetContext) => React.ReactNode
> = {
  SearchWidget: (key) => <SearchWidget key={key} />,
  HowsTheMarket: (key, ctx) => (
    <HowsTheMarket key={key} city={ctx.city ?? ''} neighborhood={ctx.neighborhood} />
  ),
  BrowseByType: (key, ctx) => <BrowseByType key={key} city={ctx.city ?? ''} />,
  PopularSearches: (key, ctx) => (
    <PopularSearches key={key} city={ctx.city ?? ''} />
  ),
  RecentBlogs: (key, ctx) => <RecentBlogs key={key} city={ctx.city} />,
  TodaysListings: (key) => <TodaysListings key={key} />,
  BlogCategories: (key) => <BlogCategories key={key} />,
  BlogArchives: (key) => <BlogArchives key={key} />,
  BlogTags: (key) => <BlogTags key={key} />,
  ReadyToChat: (key, ctx) => (
    <ReadyToChat key={key} {...ctx.settings.ReadyToChat} />
  ),
  SellerResources: (key, ctx) => (
    <SellerResources key={key} links={ctx.settings.SellerResources?.links} />
  ),
  BuyerResources: (key, ctx) => (
    <BuyerResources key={key} links={ctx.settings.BuyerResources?.links} />
  )
}

export function renderWidgets(
  widgetNames: string[],
  ctx: WidgetContext
): React.ReactNode[] {
  return widgetNames
    .map((name) => REGISTRY[name]?.(name, ctx))
    .filter((node): node is React.ReactNode => node != null)
}

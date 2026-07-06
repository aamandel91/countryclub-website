/**
 * Sidebar widget configuration — default (code) source of truth.
 *
 * The Sidebar Widgets admin panel saves overrides to data/sidebar-config.json;
 * the public site reads the merged result from /api/sidebar-config, falling
 * back to these defaults when nothing is saved. Keep this in sync with the
 * widgets that actually exist in src/components/sidebar.
 */

export const SIDEBAR_PAGE_TYPES = [
  'city',
  'neighborhood',
  'subtype',
  'zip',
  'sell',
  'about',
  'contact',
  'blog'
] as const

export type SidebarPageType = (typeof SIDEBAR_PAGE_TYPES)[number]

export interface SidebarPageConfig {
  widgets: string[]
  enabled: boolean
}

export interface SidebarWidgetSettings {
  ReadyToChat?: {
    headline: string
    subtext: string
    buttonText: string
    buttonLink: string
  }
  SellerResources?: {
    links: Array<{ label: string; href: string }>
  }
  BuyerResources?: {
    links: Array<{ label: string; href: string }>
  }
}

export interface SidebarConfig {
  pageTypes: Record<SidebarPageType, SidebarPageConfig>
  widgetSettings: SidebarWidgetSettings
}

const areaWidgets = [
  'SearchWidget',
  'HowsTheMarket',
  'BrowseByType',
  'PopularSearches',
  'RecentBlogs'
]

export const defaultSidebarConfig: SidebarConfig = {
  pageTypes: {
    city: { widgets: areaWidgets, enabled: true },
    neighborhood: { widgets: areaWidgets, enabled: true },
    subtype: { widgets: areaWidgets, enabled: true },
    zip: { widgets: areaWidgets, enabled: true },
    sell: {
      widgets: [
        'SearchWidget',
        'ReadyToChat',
        'SellerResources',
        'BuyerResources',
        'RecentBlogs'
      ],
      enabled: true
    },
    about: {
      widgets: ['SearchWidget', 'TodaysListings', 'RecentBlogs'],
      enabled: true
    },
    contact: {
      widgets: ['SearchWidget', 'TodaysListings', 'RecentBlogs'],
      enabled: true
    },
    blog: {
      widgets: [
        'BlogCategories',
        'BlogArchives',
        'BlogTags',
        'SearchWidget',
        'TodaysListings'
      ],
      enabled: true
    }
  },
  widgetSettings: {
    ReadyToChat: {
      headline: 'Ready to Chat?',
      subtext: 'Schedule a free consultation with our team.',
      buttonText: 'SCHEDULE A CALL',
      buttonLink: '/contact'
    },
    SellerResources: {
      links: [
        { label: 'Free Market Analysis', href: '/sell#sell-form' },
        { label: 'Marketing Your Home', href: '/sell' },
        { label: 'Pricing Your Home', href: '/sell' },
        { label: 'Adding Value', href: '/sell' },
        { label: 'Showing Your Home', href: '/sell' }
      ]
    },
    BuyerResources: {
      links: [
        { label: 'Mortgage Calculator', href: '/search/gallery' },
        { label: 'First Time Buyers', href: '/search/gallery' },
        { label: 'Making an Offer', href: '/contact' },
        { label: 'What Are Closing Costs?', href: '/contact' }
      ]
    }
  }
}

import React, { type ComponentType, Suspense } from 'react'
import { type Metadata, type Viewport } from 'next'
import { Montserrat } from 'next/font/google'
import Script from 'next/script'
import { getLocale, getMessages } from 'next-intl/server'

import { GlobalStyles } from '@mui/material'

const montserrat = Montserrat({
  subsets: ['latin'],
  // 'optional': if the webfont isn't ready within ~100ms, the page keeps the
  // fallback for that visit instead of repainting later — the late font swap
  // was registering as a second, later LCP paint on mobile.
  display: 'optional',
  variable: '--font-montserrat'
})

import content from '@configs/content'
import globalStyles from '@configs/theme/global'
import TrackingInline from '@templates/TrackingInline'
import GoogleTagManager, {
  GoogleTagManagerNoscript
} from '@/components/analytics/GoogleTagManager'
import GTMPageView from '@/components/analytics/GTMPageView'
import RemarketingPixels from '@/components/analytics/RemarketingPixels'
import SureSendPixel from '@/components/analytics/SureSendPixel'
import AgentSubdomainSEO from '@/components/shared/AgentSubdomainSEO'
import { tenant } from '@/configs/tenant.config'

import { APISearch } from 'services/API'
import { fetchFeatureOptions } from 'utils/features'

import 'styles/globals.css'

import Providers from './_providers'

const gbInitMode = process.env.NEXT_PUBLIC_GROWTHBOOK_INIT || 'ssg'

export const metadata: Metadata = {
  // Absolute base URL so Open Graph / Twitter images and relative
  // metadata URLs resolve correctly for social sharing and crawlers.
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_DOMAIN || tenant.brand.siteUrl
  ),
  ...content.siteMetadata
}

export const viewport: Viewport = {
  themeColor: 'white',
  width: 'device-width',
  initialScale: 1
  // interactiveWidget: 'resizes-visual'
}

export type ProviderComponent = [ComponentType<any>, object?]

const Layout = async ({ children }: { children: React.ReactNode }) => {
  const { features, options } = await fetchFeatureOptions(gbInitMode)

  const locations = features.search
    ? await APISearch.fetchLocations({
        next: { tags: ['locations'], revalidate: 86400 }
      })
    : null

  const locale = await getLocale()
  const messages = await getMessages()

  return (
    <html lang={locale} className={montserrat.variable}>
      <head>
        <GoogleTagManager />
        {/* Preconnect to third-party origins so the browser can warm up DNS,
            TLS, and TCP handshakes in parallel with HTML parsing. Saves
            ~100-300ms on first paint for any page that calls these origins. */}
        <link rel="preconnect" href="https://cdn.repliers.io" />
        <link rel="preconnect" href="https://csr-api.repliers.io" />
        {/* Origins used later or only on some pages (mapbox on map pages, GTM
            after hydration) get the cheaper dns-prefetch instead of holding
            open early connections the first paint never uses. */}
        <link rel="dns-prefetch" href="https://api.mapbox.com" />
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <meta
          name="format-detection"
          content="telephone=no, date=no, email=no, address=no"
        />
        {/* NOTE: When Spanish content is published, add hreflang alternate tags here:
            <link rel="alternate" hreflang="en-US" href={`${siteUrl}${pathname}`} />
            <link rel="alternate" hreflang="es-US" href={`${siteUrl}/es${pathname}`} />
            <link rel="alternate" hreflang="x-default" href={`${siteUrl}${pathname}`} />
            Tracked in docs/cleanup/deferred-items.md. */}
      </head>
      <body suppressHydrationWarning>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js')})}"
          }}
        />
        <GoogleTagManagerNoscript />
        <Suspense>
          <GTMPageView />
        </Suspense>
        <TrackingInline />
        <RemarketingPixels />
        <SureSendPixel />
        {/* UserWay accessibility widget (free tier — no account needed).
            Adds a floating button (bottom-left, data-position="6") for users
            to adjust font size, contrast, screen reader, dyslexia-friendly
            font, etc. Required by the Accessibility Statement.
            To upgrade to paid tier: get an account at userway.org and set
            NEXT_PUBLIC_USERWAY_ACCOUNT_ID env var. */}
        <Script
          id="userway-widget"
          src="https://cdn.userway.org/widget.js"
          data-account={process.env.NEXT_PUBLIC_USERWAY_ACCOUNT_ID || ''}
          data-position="6"
          strategy="lazyOnload"
        />
        <GlobalStyles styles={globalStyles} />
        <Providers
          locale={locale}
          messages={messages}
          features={features}
          featureOptions={options}
          locations={locations}
        >
          <AgentSubdomainSEO />
          {children}
        </Providers>
      </body>
    </html>
  )
}

export default Layout

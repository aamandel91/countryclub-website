'use client'

import dynamic from 'next/dynamic'

import { Box } from '@mui/material'

import type { ClubStatsMap } from '@/configs/clubs'

import ClubHero from './ClubHero'
import CountyTiles from './CountyTiles'

// Below-the-fold sections load as separate chunks after hydration. They are
// still server-rendered (ssr defaults to true), so SEO content and the
// painted page are identical — only the hydration JS arrives later, keeping
// it out of the critical path that Lighthouse mobile scores against.
const FeaturedClubs = dynamic(() => import('./FeaturedClubs'))
const MembershipEducation = dynamic(() => import('./MembershipEducation'))
const ClubListingsStrip = dynamic(() => import('./ClubListingsStrip'))
const ClubMatchQuiz = dynamic(() => import('./ClubMatchQuiz'))
const HomeValueWidget = dynamic(() => import('../components/HomeValueWidget'))

// Club-first homepage for the country club brand. Section order mirrors how
// club buyers shop: club → area → market data → membership education →
// inventory → lead capture → seller re-engagement.
const ClubHomePageContent = ({ clubStats }: { clubStats?: ClubStatsMap }) => (
  <Box>
    <ClubHero />
    <CountyTiles />
    <FeaturedClubs stats={clubStats} />
    <MembershipEducation />
    <ClubListingsStrip />
    <ClubMatchQuiz />
    <HomeValueWidget
      title="Own in a Country Club Community?"
      subtitle="Get your home's value and see what buyers are paying in your club right now"
    />
  </Box>
)

export default ClubHomePageContent

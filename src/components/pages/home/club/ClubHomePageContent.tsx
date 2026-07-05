'use client'

import { Box } from '@mui/material'

import type { ClubStatsMap } from '@/configs/clubs'

import HomeValueWidget from '../components/HomeValueWidget'

import ClubHero from './ClubHero'
import ClubListingsStrip from './ClubListingsStrip'
import ClubMatchQuiz from './ClubMatchQuiz'
import CountyTiles from './CountyTiles'
import FeaturedClubs from './FeaturedClubs'
import MembershipEducation from './MembershipEducation'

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

'use client'

import { Box } from '@mui/material'

import { tenant } from '@/configs/tenant.config'
import type { ClubStatsMap } from '@/configs/clubs'

import ExploreLifestyles from './components/ExploreLifestyles'

import BlogSection from './components/BlogSection'
import CTACards from './components/CTACards'
import ExploreListings from './components/ExploreListings'
import HeroSection from './components/HeroSection'
import HomeValueWidget from './components/HomeValueWidget'
import SEOContentBlock from './components/SEOContentBlock'
import ClubHomePageContent from './club/ClubHomePageContent'

// Tenants with the club-first homepage variant get the country-club layout;
// everyone else renders the original section stack unchanged.
const HomePageContent = ({ clubStats }: { clubStats?: ClubStatsMap }) => {
  if (tenant.homepage?.variant === 'clubFirst') {
    return <ClubHomePageContent clubStats={clubStats} />
  }

  return (
    <Box>
      <HeroSection />
      <ExploreListings />
      <CTACards />
      <ExploreLifestyles />
      <HomeValueWidget />
      <BlogSection />
      <SEOContentBlock />
    </Box>
  )
}

export default HomePageContent

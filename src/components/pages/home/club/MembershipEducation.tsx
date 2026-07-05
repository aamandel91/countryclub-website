'use client'

import Link from 'next/link'

import { Box, Button, Container, Typography } from '@mui/material'

// Membership costs and structures are the #1 buyer anxiety — this block
// surfaces the education content instead of burying it in a nav link.
// Anchors match the section ids on /membership-guide.
const EDUCATION_CARDS = [
  {
    title: 'Equity vs. Non-Equity',
    description:
      'Ownership stake or initiation fee? What each structure means for your cost of entry — and what you get back when you leave.',
    href: '/membership-guide#equity-vs-non-equity'
  },
  {
    title: 'Mandatory Fees Explained',
    description:
      'Initiation, annual dues, food minimums, capital assessments, HOA. The real cost of ownership, itemized before you offer.',
    href: '/membership-guide#mandatory-fees'
  },
  {
    title: 'How to Choose a Club',
    description:
      'Golf-first or social-first? Family or adult-focused? Matching the culture of a club to your lifestyle, not just the house.',
    href: '/membership-guide#how-to-choose'
  }
]

const MembershipEducation = () => (
  <Box sx={{ py: { xs: 6, md: 10 }, bgcolor: '#0F1621' }}>
    <Container maxWidth="lg">
      <Typography
        variant="h2"
        sx={{
          textAlign: 'center',
          fontSize: { xs: '24px', sm: '32px', md: '42px' },
          fontWeight: 200,
          letterSpacing: { xs: '3px', md: '6px' },
          textTransform: 'uppercase',
          color: '#fff',
          mb: 1.5
        }}
      >
        Understanding Country Club Membership
      </Typography>
      <Typography
        sx={{
          textAlign: 'center',
          color: 'rgba(255,255,255,0.7)',
          mb: { xs: 4, md: 6 },
          maxWidth: 640,
          mx: 'auto'
        }}
      >
        Buying in a club community is two purchases: the home and the
        membership. Know both before you fall in love with a property.
      </Typography>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
          gap: 3
        }}
      >
        {EDUCATION_CARDS.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            style={{ textDecoration: 'none' }}
          >
            <Box
              sx={{
                border: '1px solid rgba(196,169,110,0.35)',
                borderRadius: '8px',
                p: 4,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                transition: 'border-color 0.2s ease, background 0.2s ease',
                '&:hover': {
                  borderColor: '#C4A96E',
                  bgcolor: 'rgba(196,169,110,0.06)'
                }
              }}
            >
              <Typography
                variant="h3"
                sx={{
                  color: '#C4A96E',
                  fontSize: '20px',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  mb: 2
                }}
              >
                {card.title}
              </Typography>
              <Typography
                sx={{
                  color: 'rgba(255,255,255,0.8)',
                  fontSize: '14px',
                  lineHeight: 1.7,
                  mb: 3,
                  flexGrow: 1
                }}
              >
                {card.description}
              </Typography>
              <Button
                variant="outlined"
                sx={{
                  color: '#fff',
                  borderColor: '#fff',
                  fontSize: '12px',
                  letterSpacing: '2px',
                  textTransform: 'uppercase',
                  px: 3,
                  py: 1,
                  borderRadius: '30px',
                  '&:hover': {
                    borderColor: '#C4A96E',
                    color: '#C4A96E',
                    bgcolor: 'transparent'
                  }
                }}
              >
                Read the Guide
              </Button>
            </Box>
          </Link>
        ))}
      </Box>
    </Container>
  </Box>
)

export default MembershipEducation

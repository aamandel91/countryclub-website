'use client'

import React from 'react'

import FavoriteIcon from '@mui/icons-material/Favorite'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import GavelIcon from '@mui/icons-material/Gavel'
import IosShareIcon from '@mui/icons-material/IosShare'
import { Box, Button, Typography } from '@mui/material'

import PropertyContactForm, {
  type ContactFormData
} from '../PropertyContactForm'

import { curb } from './tokens'

interface SidebarAgent {
  name?: string
  phone?: string
  email?: string
  photo?: string
  license?: string
}

interface CurbSidebarProps {
  propertyAddress: string
  agent?: SidebarAgent
  isSaved: boolean
  showOffer: boolean
  onSave: () => void
  onShare: () => void
  onStartOffer: () => void
  onSubmit: (data: ContactFormData) => Promise<void>
}

// Sticky right-rail card: quick actions + tour/question CTAs + contact form.
const CurbSidebar: React.FC<CurbSidebarProps> = ({
  propertyAddress,
  agent,
  isSaved,
  showOffer,
  onSave,
  onShare,
  onStartOffer,
  onSubmit
}) => {
  const scrollToContact = () => {
    document
      .getElementById('sidebar-contact-form')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const iconActionSx = {
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    gap: 0.5,
    color: curb.ink,
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 500,
    px: 1,
    '&:hover': { color: curb.accent }
  }

  return (
    <Box
      sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      data-testid="curb-sidebar"
    >
      <Box
        sx={{
          bgcolor: curb.paper,
          border: `1px solid ${curb.border}`,
          borderRadius: `${curb.radiusLg}px`,
          p: 2.5
        }}
      >
        {/* Quick actions */}
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            gap: 3,
            pb: 2,
            borderBottom: `1px solid ${curb.border}`,
            mb: 2
          }}
        >
          <Box onClick={onSave} sx={iconActionSx} role="button" tabIndex={0}>
            {isSaved ? (
              <FavoriteIcon sx={{ fontSize: 20, color: curb.accent }} />
            ) : (
              <FavoriteBorderIcon sx={{ fontSize: 20 }} />
            )}
            Save
          </Box>
          <Box onClick={onShare} sx={iconActionSx} role="button" tabIndex={0}>
            <IosShareIcon sx={{ fontSize: 20 }} />
            Share
          </Box>
          {showOffer && (
            <Box
              onClick={onStartOffer}
              sx={iconActionSx}
              role="button"
              tabIndex={0}
            >
              <GavelIcon sx={{ fontSize: 20 }} />
              Offer
            </Box>
          )}
        </Box>

        <Button
          fullWidth
          variant="contained"
          onClick={scrollToContact}
          sx={{
            bgcolor: curb.accent,
            color: '#FAFAFA',
            fontSize: 15,
            fontWeight: 600,
            py: 1.25,
            borderRadius: `${curb.radius}px`,
            boxShadow: 'none',
            '&:hover': { bgcolor: curb.accentDark, boxShadow: 'none' }
          }}
        >
          Request a Tour
        </Button>
        <Button
          fullWidth
          variant="outlined"
          onClick={scrollToContact}
          sx={{
            mt: 1,
            color: curb.ink,
            fontSize: 15,
            fontWeight: 600,
            py: 1.25,
            borderRadius: `${curb.radius}px`,
            borderColor: '#BFBFBF',
            '&:hover': { borderColor: curb.ink, bgcolor: curb.bg }
          }}
        >
          Ask a Question
        </Button>
        <Typography
          sx={{
            textAlign: 'center',
            color: curb.faint,
            fontSize: 12,
            mt: 1.5
          }}
        >
          Tour it in person or via video chat — it&apos;s free, with no
          obligation.
        </Typography>
      </Box>

      <Box id="sidebar-contact-form">
        <PropertyContactForm
          propertyAddress={propertyAddress}
          agent={agent}
          onSubmit={onSubmit}
        />
      </Box>
    </Box>
  )
}

export default CurbSidebar

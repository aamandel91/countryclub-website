'use client'

import React from 'react'

import { Box, Container } from '@mui/material'

// Direct import: the '@shared/Dialogs' barrel re-exports every dialog in the
// app (property, gallery, filters, ...), dragging the full listing page and
// mapbox-gl runtime into every page that renders through the templates barrel.
import ProfileDialog from '@shared/Dialogs/ProfileDialog'

import { DashboardMenu, DashboardProfile } from './components'

const DashboardHeader = () => {
  return (
    <Box sx={{ boxShadow: 1 }}>
      <Container maxWidth="lg" sx={{ pt: { xs: 2, sm: 3 }, pb: 1 }}>
        <DashboardProfile />
        <ProfileDialog />
      </Container>
      <Container maxWidth="lg" sx={{ pb: { sm: 1 } }}>
        <DashboardMenu />
      </Container>
    </Box>
  )
}

export default DashboardHeader

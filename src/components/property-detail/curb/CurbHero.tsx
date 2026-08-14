'use client'

import React, { useState } from 'react'
import dynamic from 'next/dynamic'
import Image from 'next/image'

import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import CloseIcon from '@mui/icons-material/Close'
import GridViewIcon from '@mui/icons-material/GridView'
import MapIcon from '@mui/icons-material/Map'
import NavigateNextIcon from '@mui/icons-material/NavigateNext'
import PhotoLibraryIcon from '@mui/icons-material/PhotoLibrary'
import StreetviewIcon from '@mui/icons-material/Streetview'
import {
  Box,
  Breadcrumbs,
  Button,
  Dialog,
  IconButton,
  Link,
  Skeleton,
  Typography
} from '@mui/material'

import { type Property } from 'services/API'

import { curb } from './tokens'

const PropertyLocation = dynamic(() => import('../PropertyLocation'), {
  ssr: false,
  loading: () => (
    <Skeleton
      variant="rectangular"
      sx={{ height: { xs: 260, md: 440 }, borderRadius: `${curb.radiusLg}px` }}
    />
  )
})

interface CurbHeroProps {
  property: Property
  photos: string[]
  address: { street: string; city: string; state: string; zip: string }
  statusBadge?: string
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/\s+/g, '-')
}

// Breadcrumb row + Photos/Map/Street toggles + photo mosaic hero with lightbox.
const CurbHero: React.FC<CurbHeroProps> = ({
  property,
  photos,
  address,
  statusBadge
}) => {
  const [mode, setMode] = useState<'photos' | 'map'>('photos')
  const [lightboxOpen, setLightboxOpen] = useState(false)
  const [photoIndex, setPhotoIndex] = useState(0)

  const neighborhood = property.address?.neighborhood
  const fullAddress = `${address.street}, ${address.city}, ${address.state} ${address.zip}`
  const lat = property.map?.latitude || 0
  const lng = property.map?.longitude || 0

  const openLightbox = (index: number) => {
    setPhotoIndex(index)
    setLightboxOpen(true)
  }

  const nextPhoto = () => setPhotoIndex((p) => (p + 1) % photos.length)
  const prevPhoto = () =>
    setPhotoIndex((p) => (p - 1 + photos.length) % photos.length)

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight') nextPhoto()
    if (e.key === 'ArrowLeft') prevPhoto()
    if (e.key === 'Escape') setLightboxOpen(false)
  }

  const streetViewUrl =
    lat && lng
      ? `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`
      : undefined

  const toggleSx = (active: boolean) => ({
    px: 1.5,
    py: 0.5,
    minWidth: 0,
    fontSize: 13,
    fontWeight: 600,
    borderRadius: `${curb.radius}px`,
    color: active ? '#FAFAFA' : curb.ink,
    bgcolor: active ? curb.accent : curb.paper,
    border: `1px solid ${active ? curb.accent : curb.border}`,
    '&:hover': {
      bgcolor: active ? curb.accentDark : curb.bg,
      border: `1px solid ${active ? curb.accentDark : curb.border}`
    }
  })

  const tiles = photos.slice(1, 5)

  return (
    <>
      {/* Breadcrumbs + media toggles */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 1,
          py: 1.5
        }}
      >
        <Breadcrumbs
          separator={
            <NavigateNextIcon sx={{ fontSize: 16, color: curb.faint }} />
          }
          aria-label="breadcrumb"
          sx={{ '& .MuiBreadcrumbs-separator': { mx: 0.75 } }}
        >
          {address.city && (
            <Link
              underline="hover"
              href={`/${slugify(address.city)}`}
              sx={{ color: curb.muted, fontSize: 13.5 }}
            >
              {address.city}
            </Link>
          )}
          {address.zip && address.city && (
            <Link
              underline="hover"
              href={`/${slugify(address.city)}/${address.zip}`}
              sx={{ color: curb.muted, fontSize: 13.5 }}
            >
              {address.zip}
            </Link>
          )}
          {neighborhood && address.city && (
            <Link
              underline="hover"
              href={`/${slugify(address.city)}/${slugify(neighborhood)}`}
              sx={{ color: curb.muted, fontSize: 13.5 }}
            >
              {neighborhood}
            </Link>
          )}
          <Typography
            sx={{ color: curb.ink, fontSize: 13.5, fontWeight: 600 }}
          >
            {fullAddress}
          </Typography>
        </Breadcrumbs>

        <Box sx={{ display: 'flex', gap: 0.75 }}>
          <Button
            size="small"
            startIcon={<GridViewIcon sx={{ fontSize: '16px !important' }} />}
            onClick={() => setMode('photos')}
            sx={toggleSx(mode === 'photos')}
          >
            Photos
          </Button>
          <Button
            size="small"
            startIcon={<MapIcon sx={{ fontSize: '16px !important' }} />}
            onClick={() => setMode('map')}
            sx={toggleSx(mode === 'map')}
          >
            Map
          </Button>
          {streetViewUrl && (
            <Button
              size="small"
              startIcon={
                <StreetviewIcon sx={{ fontSize: '16px !important' }} />
              }
              component="a"
              href={streetViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              sx={toggleSx(false)}
            >
              Street
            </Button>
          )}
        </Box>
      </Box>

      {/* Hero media */}
      {mode === 'map' ? (
        <Box
          sx={{
            borderRadius: `${curb.radiusLg}px`,
            overflow: 'hidden',
            border: `1px solid ${curb.border}`
          }}
        >
          <PropertyLocation
            address={address}
            coordinates={{ latitude: lat, longitude: lng }}
            neighborhood={neighborhood}
            county={property.address?.district}
            schoolDistrict={undefined}
          />
        </Box>
      ) : photos.length === 0 ? (
        <Box
          sx={{
            height: { xs: 260, md: 440 },
            bgcolor: 'grey.200',
            borderRadius: `${curb.radiusLg}px`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <Typography color="text.secondary">No photos available</Typography>
        </Box>
      ) : (
        <Box
          sx={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: {
              xs: '1fr',
              md: tiles.length >= 2 ? '1fr 1fr' : '1fr'
            },
            gap: 1,
            borderRadius: `${curb.radiusLg}px`,
            overflow: 'hidden'
          }}
        >
          {/* Main photo */}
          <Box
            onClick={() => openLightbox(0)}
            sx={{
              position: 'relative',
              height: { xs: 260, sm: 340, md: 440 },
              cursor: 'pointer',
              overflow: 'hidden',
              '&:hover img': { transform: 'scale(1.02)' }
            }}
          >
            <Image
              src={photos[0]}
              alt={`Main photo of ${fullAddress}`}
              fill
              priority
              style={{ objectFit: 'cover', transition: 'transform 0.3s' }}
              sizes="(max-width: 900px) 100vw, 50vw"
            />
            {statusBadge && (
              <Box
                sx={{
                  position: 'absolute',
                  top: 12,
                  left: 12,
                  bgcolor: 'rgba(23, 23, 23, 0.85)',
                  color: '#FAFAFA',
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: '0.06em',
                  px: 1,
                  py: 0.5,
                  borderRadius: `${curb.radius - 2}px`
                }}
              >
                {statusBadge}
              </Box>
            )}
            <Button
              size="small"
              startIcon={
                <PhotoLibraryIcon sx={{ fontSize: '16px !important' }} />
              }
              onClick={(e) => {
                e.stopPropagation()
                openLightbox(0)
              }}
              sx={{
                position: 'absolute',
                bottom: 12,
                left: 12,
                bgcolor: 'rgba(23, 23, 23, 0.75)',
                color: '#FAFAFA',
                fontSize: 12.5,
                fontWeight: 600,
                px: 1.25,
                '&:hover': { bgcolor: 'rgba(23, 23, 23, 0.9)' }
              }}
            >
              See all {photos.length} photos
            </Button>
          </Box>

          {/* 2x2 tile grid */}
          {tiles.length >= 2 && (
            <Box
              sx={{
                display: { xs: 'none', md: 'grid' },
                gridTemplateColumns: '1fr 1fr',
                gridTemplateRows: '1fr 1fr',
                gap: 1,
                height: 440
              }}
            >
              {tiles.map((url, i) => (
                <Box
                  key={i}
                  onClick={() => openLightbox(i + 1)}
                  sx={{
                    position: 'relative',
                    cursor: 'pointer',
                    overflow: 'hidden',
                    '&:hover img': { transform: 'scale(1.03)' }
                  }}
                >
                  <Image
                    src={url}
                    alt={`Photo ${i + 2} of ${fullAddress}`}
                    fill
                    style={{ objectFit: 'cover', transition: 'transform 0.3s' }}
                    sizes="25vw"
                  />
                  {i === tiles.length - 1 && photos.length > 5 && (
                    <Box
                      onClick={(e) => {
                        e.stopPropagation()
                        openLightbox(5)
                      }}
                      sx={{
                        position: 'absolute',
                        inset: 0,
                        bgcolor: 'rgba(23, 23, 23, 0.45)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      <Typography
                        sx={{ color: '#FAFAFA', fontSize: 14, fontWeight: 700 }}
                      >
                        +{photos.length - 5} photos
                      </Typography>
                    </Box>
                  )}
                </Box>
              ))}
            </Box>
          )}
        </Box>
      )}

      {/* Lightbox */}
      <Dialog
        open={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        maxWidth={false}
        fullScreen
        PaperProps={{ sx: { bgcolor: 'black' } }}
      >
        <Box
          onKeyDown={handleKeyDown}
          tabIndex={0}
          sx={{
            position: 'relative',
            width: '100vw',
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            outline: 'none'
          }}
        >
          <IconButton
            onClick={() => setLightboxOpen(false)}
            aria-label="Close photo viewer"
            sx={{
              position: 'absolute',
              top: 16,
              right: 16,
              color: 'white',
              bgcolor: 'rgba(0,0,0,0.5)',
              zIndex: 2,
              '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' }
            }}
          >
            <CloseIcon />
          </IconButton>

          <Typography
            sx={{
              position: 'absolute',
              top: 24,
              left: '50%',
              transform: 'translateX(-50%)',
              color: 'white',
              bgcolor: 'rgba(0,0,0,0.5)',
              px: 2,
              py: 0.5,
              borderRadius: 1,
              fontSize: 14,
              zIndex: 2
            }}
          >
            {photoIndex + 1} / {photos.length}
          </Typography>

          {photoIndex > 0 && (
            <IconButton
              onClick={prevPhoto}
              aria-label="Previous photo"
              sx={{
                position: 'absolute',
                left: 16,
                color: 'white',
                bgcolor: 'rgba(0,0,0,0.5)',
                zIndex: 2,
                '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' }
              }}
            >
              <ChevronLeftIcon fontSize="large" />
            </IconButton>
          )}

          <Box
            sx={{
              position: 'relative',
              width: '90%',
              height: '90%'
            }}
          >
            <Image
              src={photos[photoIndex]}
              alt={`Photo ${photoIndex + 1} of ${fullAddress}`}
              fill
              style={{ objectFit: 'contain' }}
              sizes="90vw"
            />
          </Box>

          {photoIndex < photos.length - 1 && (
            <IconButton
              onClick={nextPhoto}
              aria-label="Next photo"
              sx={{
                position: 'absolute',
                right: 16,
                color: 'white',
                bgcolor: 'rgba(0,0,0,0.5)',
                zIndex: 2,
                '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' }
              }}
            >
              <ChevronRightIcon fontSize="large" />
            </IconButton>
          )}
        </Box>
      </Dialog>
    </>
  )
}

export default CurbHero

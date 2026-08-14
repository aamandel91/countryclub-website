'use client'

import React, { useEffect, useRef, useState } from 'react'

import { Box } from '@mui/material'

import { curb } from './tokens'

export interface CurbNavSection {
  id: string
  label: string
}

interface CurbSectionNavProps {
  sections: CurbNavSection[]
}

// Sticky in-page section nav with scroll-spy, sitting below the top bar.
const CurbSectionNav: React.FC<CurbSectionNavProps> = ({ sections }) => {
  const [activeId, setActiveId] = useState(sections[0]?.id)
  const isScrollingRef = useRef(false)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (isScrollingRef.current) return
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id)
          }
        }
      },
      { rootMargin: '-140px 0px -60% 0px', threshold: 0 }
    )

    const timer = setTimeout(() => {
      sections.forEach(({ id }) => {
        const el = document.getElementById(id)
        if (el) observer.observe(el)
      })
    }, 300)

    return () => {
      clearTimeout(timer)
      observer.disconnect()
    }
  }, [sections])

  const handleClick = (id: string) => {
    setActiveId(id)
    const el = document.getElementById(id)
    if (el) {
      isScrollingRef.current = true
      el.scrollIntoView({ behavior: 'smooth' })
      setTimeout(() => {
        isScrollingRef.current = false
      }, 800)
    }
  }

  return (
    <Box
      sx={{
        position: 'sticky',
        top: { xs: 46, md: 47 },
        zIndex: 20,
        bgcolor: curb.bg,
        borderBottom: `1px solid ${curb.border}`,
        mb: 3,
        mx: { xs: -2, md: 0 },
        px: { xs: 2, md: 0 }
      }}
    >
      <Box
        sx={{
          display: 'flex',
          gap: 0.5,
          overflowX: 'auto',
          scrollbarWidth: 'none',
          '&::-webkit-scrollbar': { display: 'none' }
        }}
      >
        {sections.map(({ id, label }) => {
          const active = id === activeId
          return (
            <Box
              key={id}
              onClick={() => handleClick(id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') handleClick(id)
              }}
              sx={{
                whiteSpace: 'nowrap',
                px: 1.5,
                py: 1.5,
                fontSize: 13.5,
                fontWeight: active ? 700 : 500,
                color: active ? curb.ink : curb.muted,
                cursor: 'pointer',
                borderBottom: active
                  ? `2px solid ${curb.accent}`
                  : '2px solid transparent',
                '&:hover': { color: curb.ink }
              }}
            >
              {label}
            </Box>
          )
        })}
      </Box>
    </Box>
  )
}

export default CurbSectionNav

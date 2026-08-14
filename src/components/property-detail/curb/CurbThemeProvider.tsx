'use client'

import React, { useMemo } from 'react'
import { Inter } from 'next/font/google'

import { createTheme, ThemeProvider, useTheme } from '@mui/material/styles'

import { curb } from './tokens'

const inter = Inter({ subsets: ['latin'], display: 'swap' })

// Re-skins every MUI component rendered inside the PDP (including reused
// sections like the mortgage calculator) to the Curbscout look: Inter,
// warm off-white surfaces, coral accent, 6px radii.
const CurbThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const outer = useTheme()

  const theme = useMemo(() => {
    const fontFamily = `${inter.style.fontFamily}, system-ui, -apple-system, sans-serif`
    return createTheme(outer, {
      palette: {
        primary: {
          main: curb.accent,
          dark: curb.accentDark,
          contrastText: '#FAFAFA'
        },
        background: { default: curb.bg, paper: curb.paper },
        text: { primary: curb.ink, secondary: curb.muted },
        divider: curb.border
      },
      shape: { borderRadius: curb.radius },
      typography: {
        fontFamily,
        h1: { fontFamily },
        h2: { fontFamily },
        h3: { fontFamily },
        h4: { fontFamily },
        h5: { fontFamily },
        h6: { fontFamily },
        subtitle1: { fontFamily },
        subtitle2: { fontFamily },
        body1: { fontFamily },
        body2: { fontFamily },
        button: { fontFamily, textTransform: 'none' as const },
        caption: { fontFamily },
        overline: { fontFamily }
      },
      components: {
        MuiButton: {
          styleOverrides: {
            root: {
              borderRadius: curb.radius,
              textTransform: 'none' as const,
              fontWeight: 600,
              boxShadow: 'none'
            }
          }
        },
        MuiPaper: {
          styleOverrides: {
            root: {
              backgroundImage: 'none'
            }
          }
        }
      }
    })
  }, [outer])

  return (
    <ThemeProvider theme={theme}>
      <div className={inter.className}>{children}</div>
    </ThemeProvider>
  )
}

export default CurbThemeProvider

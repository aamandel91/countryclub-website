'use client'

import dynamic from 'next/dynamic'

import { Skeleton } from '@mui/material'

// The autosuggestion pulls the whole search stack (SearchService, APISearch,
// map utils, query parsing) into whatever bundle imports it — and the Header
// renders on every page. Loading it client-side keeps that stack out of the
// initial JS; the rounded skeleton below is the same one Autosuggestion
// itself shows before hydration, so the visual behavior is unchanged.
const Autosuggestion = dynamic(
  () => import('./Autosuggestion/Autosuggestion'),
  {
    ssr: false,
    loading: () => (
      <Skeleton variant="rounded" sx={{ height: 48 }} width="100%" />
    )
  }
)

export default Autosuggestion

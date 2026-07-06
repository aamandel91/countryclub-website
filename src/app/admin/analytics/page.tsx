'use client'

import React, { useEffect, useState } from 'react'

import ArticleIcon from '@mui/icons-material/Article'
import ContactMail from '@mui/icons-material/ContactMail'
import DescriptionIcon from '@mui/icons-material/Description'
import TravelExploreIcon from '@mui/icons-material/TravelExplore'
import {
  Alert,
  Box,
  CircularProgress,
  Container,
  Grid,
  Paper,
  Typography
} from '@mui/material'

import { useOrganization } from '@/providers/OrganizationProvider'

import { getTokenSync } from 'utils/tokens'

const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/api`

async function fetchBackend(path: string) {
  const token = getTokenSync()
  const headers: Record<string, string> = {}
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${API_URL}${path}`, { headers })
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}

interface StatCardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  color: string
}

function StatCard({ title, value, icon, color }: StatCardProps) {
  return (
    <Paper sx={{ p: 3 }}>
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start'
        }}
      >
        <Box>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            {title}
          </Typography>
          <Typography variant="h4" component="div">
            {value}
          </Typography>
        </Box>
        <Box
          sx={{
            bgcolor: color,
            borderRadius: 2,
            p: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          {icon}
        </Box>
      </Box>
    </Paper>
  )
}

interface BreakdownProps {
  title: string
  rows: Array<[string, number]>
  emptyText: string
}

function Breakdown({ title, rows, emptyText }: BreakdownProps) {
  return (
    <Paper sx={{ p: 3, height: '100%' }}>
      <Typography variant="h6" gutterBottom>
        {title}
      </Typography>
      <Box sx={{ mt: 2 }}>
        {rows.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            {emptyText}
          </Typography>
        )}
        {rows.map(([label, count]) => (
          <Box
            key={label}
            sx={{
              display: 'flex',
              justifyContent: 'space-between',
              py: 1,
              borderBottom: '1px solid',
              borderColor: 'divider'
            }}
          >
            <Typography>{label}</Typography>
            <Typography fontWeight="bold">{count}</Typography>
          </Box>
        ))}
      </Box>
    </Paper>
  )
}

interface WebsiteStats {
  crmTotal: number
  crmThisWeek: number
  crmBySource: Record<string, number>
  blogsPublished: number
  blogsDraft: number
  pagesPublished: number
  pagesDraft: number
  indexTotal: number
  indexIndexed: number
  indexByStatus: Record<string, number>
}

export default function AnalyticsPage() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<WebsiteStats | null>(null)
  const { organization } = useOrganization()

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        setError(null)

        const [crmRes, blogsRes, pagesRes, indexRes] =
          await Promise.allSettled([
            fetch('/api/suresend/admin/leads').then((r) => r.json()),
            fetchBackend('/blogs/admin/all'),
            fetchBackend('/content-pages'),
            fetch('/api/admin/property-index').then((r) => r.json())
          ])

        const result: WebsiteStats = {
          crmTotal: 0,
          crmThisWeek: 0,
          crmBySource: {},
          blogsPublished: 0,
          blogsDraft: 0,
          pagesPublished: 0,
          pagesDraft: 0,
          indexTotal: 0,
          indexIndexed: 0,
          indexByStatus: {}
        }

        if (crmRes.status === 'fulfilled' && crmRes.value?.stats) {
          result.crmTotal = crmRes.value.stats.total || 0
          result.crmThisWeek = crmRes.value.stats.thisWeek || 0
          result.crmBySource = crmRes.value.stats.bySource || {}
        }

        if (blogsRes.status === 'fulfilled') {
          const blogs = Array.isArray(blogsRes.value)
            ? blogsRes.value
            : blogsRes.value?.blogs || []
          result.blogsPublished = blogs.filter(
            (b: any) => b.status === 'published'
          ).length
          result.blogsDraft = blogs.length - result.blogsPublished
        }

        if (pagesRes.status === 'fulfilled') {
          const pages = Array.isArray(pagesRes.value)
            ? pagesRes.value
            : pagesRes.value?.pages || []
          result.pagesPublished = pages.filter(
            (p: any) => p.status === 'published'
          ).length
          result.pagesDraft = pages.length - result.pagesPublished
        }

        if (indexRes.status === 'fulfilled') {
          const entries = indexRes.value?.entries || []
          result.indexTotal = entries.length
          result.indexIndexed = entries.filter((e: any) =>
            String(e.indexDirective).startsWith('index')
          ).length
          for (const e of entries) {
            result.indexByStatus[e.status] =
              (result.indexByStatus[e.status] || 0) + 1
          }
        }

        setStats(result)
      } catch (err: any) {
        setError(err?.message || 'Failed to load statistics')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [])

  if (loading) {
    return (
      <Container maxWidth="xl">
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            minHeight: '60vh'
          }}
        >
          <CircularProgress />
        </Box>
      </Container>
    )
  }

  const crmSourceRows = Object.entries(stats?.crmBySource || {}).sort(
    (a, b) => b[1] - a[1]
  )
  const indexStatusRows = Object.entries(stats?.indexByStatus || {}).sort(
    (a, b) => b[1] - a[1]
  )

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Website Analytics
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {organization?.name ? `${organization.name} — ` : ''}
          Lead capture, content, and SEO coverage. Traffic and pageview
          analytics live in Google Analytics (via Tag Manager).
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Key Metrics */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="CRM Contacts"
            value={stats?.crmTotal || 0}
            icon={<ContactMail sx={{ color: 'white' }} />}
            color="primary.main"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="New This Week"
            value={stats?.crmThisWeek || 0}
            icon={<ContactMail sx={{ color: 'white' }} />}
            color="info.main"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Published Content"
            value={(stats?.blogsPublished || 0) + (stats?.pagesPublished || 0)}
            icon={<ArticleIcon sx={{ color: 'white' }} />}
            color="success.main"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Indexed Property Pages"
            value={`${stats?.indexIndexed || 0} / ${stats?.indexTotal || 0}`}
            icon={<TravelExploreIcon sx={{ color: 'white' }} />}
            color="warning.main"
          />
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid item xs={12} md={4}>
          <Breakdown
            title="Lead Capture by Source (last 100)"
            rows={crmSourceRows}
            emptyText="No contacts captured yet."
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 3, height: '100%' }}>
            <Typography variant="h6" gutterBottom>
              Content
            </Typography>
            <Box sx={{ mt: 2 }}>
              {[
                ['Published blog posts', stats?.blogsPublished || 0],
                ['Draft blog posts', stats?.blogsDraft || 0],
                ['Published pages', stats?.pagesPublished || 0],
                ['Draft pages', stats?.pagesDraft || 0]
              ].map(([label, count]) => (
                <Box
                  key={label as string}
                  sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    py: 1,
                    borderBottom: '1px solid',
                    borderColor: 'divider'
                  }}
                >
                  <Typography>
                    <DescriptionIcon
                      sx={{ fontSize: 16, mr: 1, verticalAlign: 'middle' }}
                    />
                    {label}
                  </Typography>
                  <Typography fontWeight="bold">{count}</Typography>
                </Box>
              ))}
            </Box>
          </Paper>
        </Grid>
        <Grid item xs={12} md={4}>
          <Breakdown
            title="Property Index by Status"
            rows={indexStatusRows as Array<[string, number]>}
            emptyText="Property index is empty — run a backfill from Property Index."
          />
        </Grid>
      </Grid>
    </Container>
  )
}

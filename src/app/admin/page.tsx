'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

import AddIcon from '@mui/icons-material/Add'
import ArticleIcon from '@mui/icons-material/Article'
import DescriptionIcon from '@mui/icons-material/Description'
import PageGenIcon from '@mui/icons-material/DynamicFeed'
import EditIcon from '@mui/icons-material/Edit'
import HouseIcon from '@mui/icons-material/House'
import PeopleIcon from '@mui/icons-material/People'
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Grid,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Paper,
  Typography
} from '@mui/material'

import { useOrganization } from '@/providers/OrganizationProvider'

import { getTokenSync } from 'utils/tokens'

const GOLD = '#C4A96E'

interface StatCardProps {
  title: string
  value: React.ReactNode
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
          <Typography variant="h4" component="div" fontWeight={700}>
            {value}
          </Typography>
        </Box>
        <Box
          sx={{
            bgcolor: `${color}20`,
            borderRadius: 2,
            p: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color
          }}
        >
          {icon}
        </Box>
      </Box>
    </Paper>
  )
}

interface QuickActionProps {
  title: string
  description: string
  icon: React.ReactNode
  href: string
}

function QuickAction({ title, description, icon, href }: QuickActionProps) {
  const router = useRouter()
  return (
    <Card variant="outlined">
      <CardActionArea onClick={() => router.push(href)} sx={{ p: 2 }}>
        <CardContent
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
            p: 0,
            '&:last-child': { pb: 0 }
          }}
        >
          <Box
            sx={{
              bgcolor: `${GOLD}15`,
              borderRadius: 2,
              p: 1.5,
              display: 'flex',
              color: GOLD
            }}
          >
            {icon}
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={600}>
              {title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {description}
            </Typography>
          </Box>
        </CardContent>
      </CardActionArea>
    </Card>
  )
}

interface ActivityItem {
  text: string
  when: string // ISO timestamp
  kind: 'blog' | 'page'
}

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 60) return `${Math.max(minutes, 1)} minutes ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.floor(hours / 24)
  if (days < 31) return `${days} day${days === 1 ? '' : 's'} ago`
  return new Date(iso).toLocaleDateString()
}

const API_URL = `${process.env.NEXT_PUBLIC_API_URL}/api`

async function fetchWithAuth(path: string) {
  const token = getTokenSync()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${API_URL}${path}`, { headers })
  if (!res.ok) throw new Error(`${res.status}`)
  return res.json()
}

interface DashboardStats {
  pages: number | null
  blogs: number | null
  crmContacts: number | null
  users: number | null
}

export default function AdminDashboard() {
  const { organization } = useOrganization()
  const [stats, setStats] = useState<DashboardStats>({
    pages: null,
    blogs: null,
    crmContacts: null,
    users: null
  })
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadStats() {
      const results: DashboardStats = {
        pages: null,
        blogs: null,
        crmContacts: null,
        users: null
      }

      const [pagesRes, blogsRes, crmRes, usersRes] = await Promise.allSettled([
        fetchWithAuth('/content-pages'),
        fetchWithAuth('/blogs/admin/all'),
        fetch('/api/suresend/admin/leads').then((r) => {
          if (!r.ok) throw new Error(`${r.status}`)
          return r.json()
        }),
        fetchWithAuth('/admin/users')
      ])

      const recent: ActivityItem[] = []

      if (pagesRes.status === 'fulfilled') {
        const data = pagesRes.value
        const pages = Array.isArray(data) ? data : (data?.pages ?? [])
        results.pages = Array.isArray(data)
          ? data.length
          : (data?.pages?.length ?? data?.total ?? 0)
        for (const p of pages) {
          const when = p.updated_at || p.created_at
          if (!when) continue
          recent.push({
            text: `Page ${p.status === 'published' ? 'published' : 'updated'}: "${p.title}"`,
            when,
            kind: 'page'
          })
        }
      }
      if (blogsRes.status === 'fulfilled') {
        const data = blogsRes.value
        const blogs = Array.isArray(data) ? data : (data?.blogs ?? [])
        results.blogs = Array.isArray(data)
          ? data.length
          : (data?.blogs?.length ?? data?.total ?? 0)
        for (const b of blogs) {
          const when = b.updated_at || b.published_at || b.created_at
          if (!when) continue
          recent.push({
            text: `Blog post ${b.status === 'published' ? 'published' : 'updated'}: "${b.title}"`,
            when,
            kind: 'blog'
          })
        }
      }
      if (crmRes.status === 'fulfilled') {
        results.crmContacts = crmRes.value?.stats?.total ?? 0
      }
      if (usersRes.status === 'fulfilled') {
        const data = usersRes.value
        results.users = Array.isArray(data) ? data.length : 0
      }

      recent.sort(
        (a, b) => new Date(b.when).getTime() - new Date(a.when).getTime()
      )

      setActivity(recent.slice(0, 6))
      setStats(results)
      setLoading(false)
    }

    loadStats()
  }, [])

  const formatStat = (value: number | null): string | React.ReactNode => {
    if (loading) return '...'
    if (value === null) return '\u2013'
    return value.toString()
  }

  return (
    <Box>
      <Typography variant="h4" fontWeight={700} gutterBottom>
        Welcome{organization?.name ? ` to ${organization.name}` : ''}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
        Manage your website content, leads, and settings from one place.
      </Typography>

      {/* Stats Row */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Pages"
            value={formatStat(stats.pages)}
            icon={<DescriptionIcon />}
            color={GOLD}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Total Blog Posts"
            value={formatStat(stats.blogs)}
            icon={<ArticleIcon />}
            color={GOLD}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="CRM Contacts"
            value={formatStat(stats.crmContacts)}
            icon={<PeopleIcon />}
            color={GOLD}
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Admin Users"
            value={formatStat(stats.users)}
            icon={<HouseIcon />}
            color={GOLD}
          />
        </Grid>
      </Grid>

      {/* Quick Actions */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Quick Actions
      </Typography>
      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <QuickAction
            title="Create New Page"
            description="Add a new content page"
            icon={<AddIcon />}
            href="/admin/content-pages"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <QuickAction
            title="Write Blog Post"
            description="Create a new blog article"
            icon={<ArticleIcon />}
            href="/admin/blog/new"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <QuickAction
            title="Generate Pages"
            description="Bulk create location pages"
            icon={<PageGenIcon />}
            href="/admin/page-generator"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <QuickAction
            title="Open CRM"
            description="See recent contacts and follow-ups"
            icon={<PeopleIcon />}
            href="/admin/crm"
          />
        </Grid>
      </Grid>

      {/* Recent Activity */}
      <Typography variant="h6" fontWeight={600} sx={{ mb: 2 }}>
        Recent Activity
      </Typography>
      <Paper variant="outlined">
        <List>
          {activity.length === 0 && (
            <ListItem>
              <ListItemText
                primary={loading ? 'Loading…' : 'No recent activity yet'}
                secondary={
                  loading
                    ? undefined
                    : 'Publish a page or blog post and it will show up here.'
                }
              />
            </ListItem>
          )}
          {activity.map((item, index) => (
            <ListItem key={index} divider={index < activity.length - 1}>
              <ListItemIcon sx={{ minWidth: 40, color: 'text.secondary' }}>
                {item.kind === 'blog' ? (
                  <ArticleIcon fontSize="small" />
                ) : (
                  <EditIcon fontSize="small" />
                )}
              </ListItemIcon>
              <ListItemText primary={item.text} secondary={timeAgo(item.when)} />
            </ListItem>
          ))}
        </List>
      </Paper>
    </Box>
  )
}

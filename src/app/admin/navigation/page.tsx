'use client'

/**
 * Navigation Builder.
 *
 * Manages the database-backed site menus. Items with position HEADER drive
 * the live site header (desktop + mobile): the Header components load them
 * from /api/navigation and fall back to the tenant-config menu
 * (src/configs/tenants/countryclub.ts) while no header items exist here.
 *
 * "Import Site Menu" seeds this list from that tenant-config menu so editing
 * starts from the current live nav. Dropdown items carry one level of child
 * links, edited via "Dropdown Links" in the item dialog.
 */

import React, { useEffect, useState } from 'react'

import AddIcon from '@mui/icons-material/Add'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import CopyIcon from '@mui/icons-material/ContentCopy'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import ImportIcon from '@mui/icons-material/Input'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography
} from '@mui/material'

import { tenant } from '@/configs/tenant.config'
import APINavigation, {
  type CreateNavigationItemInput,
  type NavigationItem
} from '@/services/API/APINavigation'

const POSITIONS = ['header', 'left', 'right', 'mobile', 'footer']
const NAV_TYPES = ['internal', 'external', 'dropdown', 'mega_menu']

export default function NavigationPage() {
  const [items, setItems] = useState<NavigationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filters
  const [positionFilter, setPositionFilter] = useState<string>('header')

  // Dialog
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<NavigationItem | null>(null)
  const [formData, setFormData] = useState<CreateNavigationItemInput>({
    label: '',
    type: 'internal',
    position: 'header',
    url: '',
    is_visible: true,
    open_new_tab: false
  })

  useEffect(() => {
    fetchItems()
  }, [positionFilter])

  const fetchItems = async () => {
    try {
      setLoading(true)
      setError(null)

      const filters: any = {}
      if (positionFilter) filters.position = positionFilter

      const response = await APINavigation.getItems(filters)
      setItems(response.items)
    } catch (err: any) {
      setError(err?.message || 'Failed to load navigation items')
    } finally {
      setLoading(false)
    }
  }

  const handleOpenDialog = (item?: NavigationItem) => {
    if (item) {
      setEditingItem(item)
      setFormData({
        label: item.label,
        type: item.type,
        position: item.position,
        url: item.url || '',
        page_id: item.page_id || undefined,
        icon: item.icon || undefined,
        dropdown_items: item.dropdown_items,
        mega_menu_config: item.mega_menu_config || undefined,
        is_visible: item.is_visible,
        open_new_tab: item.open_new_tab
      })
    } else {
      setEditingItem(null)
      setFormData({
        label: '',
        type: 'internal',
        position: positionFilter || 'header',
        url: '',
        is_visible: true,
        open_new_tab: false
      })
    }
    setDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setDialogOpen(false)
    setEditingItem(null)
  }

  const handleSaveItem = async () => {
    try {
      if (editingItem) {
        await APINavigation.updateItem(editingItem.id, formData)
      } else {
        await APINavigation.createItem(formData)
      }
      handleCloseDialog()
      fetchItems()
    } catch (err: any) {
      alert(err?.message || 'Failed to save navigation item')
    }
  }

  const handleDeleteItem = async (id: string, label: string) => {
    if (!confirm(`Are you sure you want to delete "${label}"?`)) return

    try {
      await APINavigation.deleteItem(id)
      fetchItems()
    } catch (err: any) {
      alert('Failed to delete navigation item')
    }
  }

  const handleToggleVisibility = async (id: string) => {
    try {
      await APINavigation.toggleVisibility(id)
      fetchItems()
    } catch (err: any) {
      alert('Failed to toggle visibility')
    }
  }

  const handleDuplicateItem = async (id: string) => {
    try {
      await APINavigation.duplicateItem(id)
      fetchItems()
    } catch (err: any) {
      alert('Failed to duplicate navigation item')
    }
  }

  // Move an item up/down within the current position and persist the order.
  const handleMove = async (index: number, direction: -1 | 1) => {
    const target = index + direction
    if (target < 0 || target >= items.length) return
    const reordered = [...items]
    const [moved] = reordered.splice(index, 1)
    reordered.splice(target, 0, moved)
    setItems(reordered)
    try {
      await APINavigation.reorderItems(
        positionFilter,
        reordered.map((i) => i.id)
      )
    } catch (err: any) {
      setError('Failed to save new order')
      fetchItems()
    }
  }

  // Seed the current position from the tenant-config header menu so editing
  // starts from what's live on the site today.
  const handleImportSiteMenu = async () => {
    const menu = tenant.navigation?.header
    if (!menu?.length) {
      alert('No tenant-config header menu found to import.')
      return
    }
    if (
      !confirm(
        `Import ${menu.length} items from the site's tenant-config menu into "${positionFilter}"? Existing items are kept; duplicates may result.`
      )
    )
      return
    try {
      setLoading(true)
      let order = items.length
      for (const item of menu) {
        const isDropdown = !!item.children?.length
        await APINavigation.createItem({
          label: item.label,
          type: isDropdown ? 'dropdown' : 'internal',
          position: positionFilter,
          url: isDropdown ? undefined : item.href || '/',
          dropdown_items: isDropdown
            ? item.children!.map((c) => ({
                label: c.label,
                url: c.href,
                page_id: null,
                open_new_tab: false
              }))
            : undefined,
          is_visible: true,
          open_new_tab: false,
          order_index: order++
        })
      }
      await fetchItems()
    } catch (err: any) {
      setError(err?.message || 'Failed to import site menu')
      setLoading(false)
    }
  }

  const isDropdownType =
    formData.type === 'dropdown' || formData.type === 'mega_menu'

  const updateDropdownItem = (
    idx: number,
    field: 'label' | 'url',
    value: string
  ) => {
    const next = [...(formData.dropdown_items || [])]
    next[idx] = { ...next[idx], [field]: value }
    setFormData({ ...formData, dropdown_items: next })
  }

  const addDropdownItem = () => {
    setFormData({
      ...formData,
      dropdown_items: [
        ...(formData.dropdown_items || []),
        { label: '', url: '', page_id: null, open_new_tab: false }
      ]
    })
  }

  const removeDropdownItem = (idx: number) => {
    const next = [...(formData.dropdown_items || [])]
    next.splice(idx, 1)
    setFormData({ ...formData, dropdown_items: next })
  }

  return (
    <Container maxWidth="xl">
      <Box sx={{ mb: 4 }}>
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          mb={3}
        >
          <Typography variant="h4" component="h1">
            Navigation Builder
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              startIcon={<ImportIcon />}
              onClick={handleImportSiteMenu}
            >
              Import Site Menu
            </Button>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
            >
              Add Item
            </Button>
          </Stack>
        </Stack>

        {positionFilter === 'header' && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Items here drive the live site header. While this list is empty, the
            site falls back to the built-in tenant menu — use{' '}
            <strong>Import Site Menu</strong> to start from that menu, then edit.
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {/* Position Filter */}
        <Paper sx={{ p: 2, mb: 3 }}>
          <Stack direction="row" spacing={2} alignItems="center">
            <FormControl size="small" sx={{ minWidth: 200 }}>
              <InputLabel>Navigation Position</InputLabel>
              <Select
                value={positionFilter}
                label="Navigation Position"
                onChange={(e) => setPositionFilter(e.target.value)}
              >
                {POSITIONS.map((pos) => (
                  <MenuItem key={pos} value={pos}>
                    {pos.toUpperCase()}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Typography variant="body2" color="text.secondary">
              Use the arrows to reorder items within this position.
            </Typography>
          </Stack>
        </Paper>

        {/* Table */}
        <TableContainer component={Paper}>
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell width={90}>Order</TableCell>
                  <TableCell>Label</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>URL / Links</TableCell>
                  <TableCell>Visible</TableCell>
                  <TableCell align="right">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center">
                      <Typography color="text.secondary" sx={{ py: 4 }}>
                        No navigation items found for this position
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item, index) => (
                    <TableRow key={item.id} hover>
                      <TableCell>
                        <IconButton
                          size="small"
                          disabled={index === 0}
                          onClick={() => handleMove(index, -1)}
                        >
                          <ArrowUpwardIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          disabled={index === items.length - 1}
                          onClick={() => handleMove(index, 1)}
                        >
                          <ArrowDownwardIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="medium">
                          {item.label}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={item.type.toUpperCase()}
                          size="small"
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="text.secondary">
                          {item.type === 'dropdown' ||
                          item.type === 'mega_menu'
                            ? `${item.dropdown_items?.length || 0} link${
                                item.dropdown_items?.length === 1 ? '' : 's'
                              }`
                            : item.url || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {item.is_visible ? (
                          <Chip label="Visible" size="small" color="success" />
                        ) : (
                          <Chip label="Hidden" size="small" color="default" />
                        )}
                      </TableCell>
                      <TableCell align="right">
                        <IconButton
                          size="small"
                          onClick={() => handleOpenDialog(item)}
                        >
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleToggleVisibility(item.id)}
                        >
                          {item.is_visible ? (
                            <VisibilityOffIcon fontSize="small" />
                          ) : (
                            <VisibilityIcon fontSize="small" />
                          )}
                        </IconButton>
                        <IconButton
                          size="small"
                          onClick={() => handleDuplicateItem(item.id)}
                        >
                          <CopyIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => handleDeleteItem(item.id, item.label)}
                        >
                          <DeleteIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </TableContainer>
      </Box>

      {/* Create/Edit Dialog */}
      <Dialog
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editingItem ? 'Edit Navigation Item' : 'Add Navigation Item'}
        </DialogTitle>
        <DialogContent>
          <Stack spacing={3} sx={{ mt: 2 }}>
            <TextField
              label="Label"
              fullWidth
              value={formData.label}
              onChange={(e) =>
                setFormData({ ...formData, label: e.target.value })
              }
            />

            <FormControl fullWidth>
              <InputLabel>Type</InputLabel>
              <Select
                value={formData.type}
                label="Type"
                onChange={(e) =>
                  setFormData({ ...formData, type: e.target.value })
                }
              >
                {NAV_TYPES.map((type) => (
                  <MenuItem key={type} value={type}>
                    {type.replace('_', ' ').toUpperCase()}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {!isDropdownType && (
              <TextField
                label="URL"
                fullWidth
                value={formData.url}
                onChange={(e) =>
                  setFormData({ ...formData, url: e.target.value })
                }
                placeholder="/page-slug or https://example.com"
              />
            )}

            {isDropdownType && (
              <Box>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  mb={1}
                >
                  <Typography variant="subtitle2">Dropdown Links</Typography>
                  <Button
                    size="small"
                    startIcon={<AddIcon />}
                    onClick={addDropdownItem}
                  >
                    Add Link
                  </Button>
                </Stack>
                {(formData.dropdown_items || []).length === 0 && (
                  <Typography variant="body2" color="text.secondary">
                    No links yet. Add child links that appear under this menu.
                  </Typography>
                )}
                <Stack spacing={1}>
                  {(formData.dropdown_items || []).map((child, idx) => (
                    <Stack key={idx} direction="row" spacing={1}>
                      <TextField
                        label="Label"
                        size="small"
                        value={child.label}
                        onChange={(e) =>
                          updateDropdownItem(idx, 'label', e.target.value)
                        }
                        sx={{ flex: 1 }}
                      />
                      <TextField
                        label="URL"
                        size="small"
                        value={child.url}
                        onChange={(e) =>
                          updateDropdownItem(idx, 'url', e.target.value)
                        }
                        sx={{ flex: 1 }}
                      />
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => removeDropdownItem(idx)}
                      >
                        <DeleteIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  ))}
                </Stack>
              </Box>
            )}

            <FormControl fullWidth>
              <InputLabel>Position</InputLabel>
              <Select
                value={formData.position}
                label="Position"
                onChange={(e) =>
                  setFormData({ ...formData, position: e.target.value })
                }
              >
                {POSITIONS.map((pos) => (
                  <MenuItem key={pos} value={pos}>
                    {pos.toUpperCase()}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Grid container spacing={2}>
              <Grid item xs={6}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.is_visible}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          is_visible: e.target.checked
                        })
                      }
                    />
                  }
                  label="Visible"
                />
              </Grid>
              <Grid item xs={6}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.open_new_tab}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          open_new_tab: e.target.checked
                        })
                      }
                    />
                  }
                  label="Open in New Tab"
                />
              </Grid>
            </Grid>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDialog}>Cancel</Button>
          <Button onClick={handleSaveItem} variant="contained">
            {editingItem ? 'Update' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  )
}

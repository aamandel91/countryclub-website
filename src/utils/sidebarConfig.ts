import { promises as fs } from 'fs'
import path from 'path'

import {
  defaultSidebarConfig,
  type SidebarConfig
} from '@/configs/defaults/sidebar-config'

import 'server-only'

const CONFIG_PATH = path.join(process.cwd(), 'data', 'sidebar-config.json')

/**
 * Load the sidebar config, merging any admin-saved overrides on top of the
 * code defaults so a partial/missing file never drops widgets or settings.
 */
export async function loadSidebarConfig(): Promise<SidebarConfig> {
  try {
    const raw = await fs.readFile(CONFIG_PATH, 'utf-8')
    const saved = JSON.parse(raw) as Partial<SidebarConfig>
    return {
      pageTypes: {
        ...defaultSidebarConfig.pageTypes,
        ...(saved.pageTypes || {})
      },
      widgetSettings: {
        ...defaultSidebarConfig.widgetSettings,
        ...(saved.widgetSettings || {})
      }
    }
  } catch {
    return defaultSidebarConfig
  }
}

export async function saveSidebarConfig(config: SidebarConfig): Promise<void> {
  const dir = path.dirname(CONFIG_PATH)
  await fs.mkdir(dir, { recursive: true })
  await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8')
}

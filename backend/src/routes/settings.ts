import Router from '@koa/router'
import AdminSettingsService from '../services/adminSettings.js'

const router = new Router({
  prefix: '/settings'
})

/**
 * GET /api/settings/registration
 * Public read-only view of the registration gating settings so the website
 * can decide when to show the registration modal. Writes stay behind the
 * authenticated /api/admin/settings/* endpoints.
 */
router.get('/registration', async (ctx) => {
  const service = ctx.state['container'].resolve(AdminSettingsService)
  const [ppc, organic] = await Promise.all([
    service.getPpcRegistrationSettings(),
    service.getOrganicRegistrationSettings()
  ])
  ctx.set('Cache-Control', 'public, max-age=300')
  ctx.body = {
    ppc: {
      enabled: ppc.enabled,
      sources: ppc.sources,
      viewThreshold: ppc.viewThreshold
    },
    organic: {
      enabled: organic.enabled,
      viewThreshold: organic.viewThreshold
    }
  }
})

export default router

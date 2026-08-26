# SureSend ↔ Website Two-Way Sync: Build Guide

Goal: an agent opens a lead in SureSend, clicks a "Property Searches" tab on the person record, and edits that lead's saved searches with the exact same criteria the website's admin panel uses. Changes flow both ways: the website stays the source of truth for searches, and SureSend stays the source of truth for the lead record.

This guide is written against the current codebase. File paths and line numbers reference real code.

---

## The architecture in one paragraph

SureSend supports **Integration Partner Widgets**: an iframe you host, embedded as a tab on the person view, which receives HMAC-signed context telling you which contact the agent has open. So we do not copy search criteria into SureSend at all. The widget page is served by this website, verifies the signature, matches the SureSend person to a `site_users` row, and renders the same saved-search editor the admin panel uses, reading and writing our own Postgres. The "two-way" part of the sync covers the lead record itself: outbound lead sync already exists (`src/services/suresend/leadSync.ts`), and inbound comes from SureSend webhooks. SureSend custom fields only support text, number, date, and dropdown, so they cannot hold polygons or multi-value criteria. Do not try to mirror full criteria into the CRM. Mirror a one-line summary for automations and smart lists, nothing more.

```
┌─────────────────────────────┐          ┌──────────────────────────────┐
│         SureSend CRM        │          │      Website (this repo)     │
│                             │          │                              │
│  Person view                │  iframe  │  /widget/suresend            │
│  └─ "Property Searches" tab ├─────────►│  └─ SavedSearchEditor        │
│     context= + signature=   │          │     (same component as       │
│                             │          │      /admin/saved-searches)  │
│  Webhooks ──────────────────┼─────────►│  /api/webhooks/suresend      │
│  (peopleUpdated, stage,     │          │  └─ updates site_users       │
│   tags, deleted)            │          │                              │
│                             │◄─────────┤  leadSync + notes/events     │
│  Partner API                │          │  (already built, extend)     │
└─────────────────────────────┘          └──────────────────────────────┘
```

## What SureSend gives us (from developers.suresend.ai)

Read these before starting. Append `.md` to any docs URL for the raw markdown, and `https://developers.suresend.ai/llms.txt` is the full index.

- **Base URL:** `https://api.suresend.ai/api/partner/`, Bearer token auth (Settings → API Tokens).
- **System ID:** register via `POST /api/partner/apiSystems` or Settings → API Systems, send as `X-System-Id` header. Raises rate limit from 300 to 600 req/min. Our client (`src/services/suresend/client.ts`) already sends it.
- **Widgets** (`/docs/integration-partner-widgets-guide`): register at `https://suresend.ai/settings/widgets/admin`. You give it a name, an HTTPS widget URL, and pick view types (we want **Person View**). SureSend generates a **Widget ID** and a 64-char hex **Secret Key**. The iframe loads `https://your-url/widget?context=BASE64_JSON&signature=HMAC_HEX`. You verify by computing HMAC-SHA256 of the **raw base64 string** (not the decoded JSON) with the secret key, using a constant-time compare. Context includes `team`, `user`, `person` (id, name, stage, emails, phones), and a `timestamp` (reject if older than 5 minutes). Widgets go live for your own team first; global approval is a separate optional submission.
- **People API** (`/docs/people-api-guide`): create dedupes by email and returns the existing contact. `PUT /people/{id}` **replaces the entire** `emails`/`phones`/`addresses` arrays when you send them, and replaces tags unless `mergeTags=true`. Use `POST /people/{id}/tags/apply` for additive tags.
- **Webhooks** (`/docs/webhooks-guide`): `POST /api/partner/webhooks` with `name`, `url`, `events[]`. Response includes a `secretKey` shown once. Deliveries carry `X-Webhook-Signature` (HMAC-SHA256 of the raw body). Payload: `eventId`, `eventCreated`, `event`, `resourceIds[]`, `uri`, `data`. Your endpoint must return 2xx within 5 seconds; retries back off over 1min → 24h and the webhook auto-disables after 10 straight failures. Max 2 webhooks per event per system ID. Person events: `peopleCreated`, `peopleUpdated`, `peopleDeleted`, `peopleTagsAdded`, `peopleTagsRemoved`, `peopleStageUpdated`, `peopleAssigned`, `peopleUnassigned`. Test with `POST /webhooks/{id}/test`.
- **Custom fields** (`/docs/custom-fields-guide`): text, number, date, dropdown. Write as snake_case keys under `customFields`; responses echo both `customFields.property_budget` and `customPropertyBudget`.

## What the website already has

Two saved-search systems exist in parallel. Know both before writing code.

| | System A: Repliers-backed | System B: local Postgres |
|---|---|---|
| Storage | Repliers `/searches` API, proxied by Koa backend | `saved_searches` table, JSONB `filters` |
| Owner record | Repliers client (provisioned per site user) | `site_users` row |
| Criteria vocabulary | Fixed DTO: `backend/src/services/repliers/searches.ts:4` | Full frontend `Filters` type: `src/services/Search/types.ts:30` |
| Alerts | Repliers sends them (instant/daily/weekly/monthly) | **None. Nothing writes `last_alerted_at`/`new_count` today.** |
| Routes | `backend/src/routes/searches.ts` | `backend/src/routes/auth.ts:659-746` (`/site-saved-searches`) |
| Constraint | Search must match ≤100 listings or Repliers returns 406 | `filters` blob has **zero server-side validation** today |

Other relevant pieces:

- **Lead → SureSend sync (outbound), already working:** `src/services/suresend/leadSync.ts` (`syncLeadToSureSend`: upsert person by email → tags → event → task → note), called from `/api/suresend/lead`, with a retry queue in `src/services/leadQueue.ts` (currently a JSON file, see Phase 7).
- **SureSend webhook receiver, stubbed:** `src/app/api/webhooks/suresend/route.ts` verifies the signature and then only logs. Phase 5 makes it real. Note: its `crypto.timingSafeEqual` call throws on length mismatch instead of returning false. Fix that while you are in there.
- **A working template for signed-context embeds:** the Follow Up Boss embed flow. `POST /auth/embed` (`backend/src/routes/auth.ts:406`) → `embedLogin()` (`backend/src/services/auth.ts:480`) verifies an HMAC over a base64 `context` blob and mints a role-scoped JWT. The SureSend widget auth in Phase 3 is a near copy of this.
- **Admin panel:** `/admin` (`src/app/admin/`, nav in `src/components/admin/AdminSidebar.tsx:54-108`), backend admin JWT `role === 3` verified in `src/utils/adminAuth.ts`. **There is no saved-search admin page yet.** Phase 2 builds it; the widget reuses it.

---

## Phase 0: Accounts, keys, environment

1. In SureSend: Settings → API Tokens → create a token for the website integration (if the existing `SURESEND_API_TOKEN` is a personal token, make a dedicated one).
2. Register an API System (Settings → API Systems, or `POST /api/partner/apiSystems`). Copy the `systemId` immediately, it is shown once. Set it as `SURESEND_SYSTEM_ID`.
3. Add to `env.example` and your deploy environment:

```bash
SURESEND_API_TOKEN=...        # exists
SURESEND_SYSTEM_ID=ss_sys_... # exists in client.ts, confirm it is set
SURESEND_WEBHOOK_SECRET=...   # from Phase 5 webhook creation response
SURESEND_WIDGET_SECRET=...    # from Phase 4 widget registration
```

4. Rotate the seeded admin password. The migration `backend/src/migrations/20260401000000_admin_users.ts:29` committed a plaintext admin credential to git history. Change that password in production before shipping anything else in this guide.

**Definition of done:** all four env vars documented, secrets in the deploy platform only, admin password rotated.

## Phase 1: Identity link (the spine of the whole sync)

Every other phase depends on answering "which `site_users` row is this SureSend person?" without guessing.

1. **Migration:** add `suresend_person_id` to `site_users`:

```ts
// backend/src/migrations/2026XXXXXXXXXX_suresend_person_link.ts
await knex.schema.alterTable('site_users', (t) => {
  t.uuid('suresend_person_id').unique().nullable();
  t.index('suresend_person_id');
});
```

2. **Write the link on outbound sync.** In `syncLeadToSureSend()` the person upsert already returns the SureSend person id. Persist it: add a small backend endpoint (or direct Knex call from the Next route if you prefer keeping it in the app layer) that sets `site_users.suresend_person_id` where the email matches. From now on, every lead capture stamps the link.
3. **Create SureSend custom fields** (one-time setup script, `POST /api/partner/customFields`):
   - `website_user_id` (number): the `site_users.id`.
   - `website_saved_search_count` (number).
   - `website_search_summary` (text): one line, e.g. `Sale · $500k-$800k · 3+ bd · Parkland, Coral Springs`.
   Set `website_user_id` in the same upsert path. Now the link exists on both sides and agents can build smart lists and automations on search activity.
4. **Backfill script** (`scripts/backfill-suresend-links.ts`): page through `GET /api/partner/people` (limit 100), match on primary email against `site_users`, write both directions. Respect the 600 req/min limit; the client's 429 handling covers bursts.

**Definition of done:** new signups get linked automatically, backfill has run, spot-check five leads in both systems.

## Phase 2: One search editor, used by the admin panel and the widget

The user-facing requirement is "exact same search criteria as the admin panel." Guarantee that by building the criteria form **once**.

1. **Extract a shared `SavedSearchEditor` component** (`src/components/shared/SavedSearchEditor/`). Drive it from the `Filters` type (`src/services/Search/types.ts:30`) and defaults (`src/configs/defaults/filters.ts:80-106`). Reuse the existing control implementations from `src/components/pages/search/components/MapFilters/` rather than rebuilding inputs. Props: `value: Filters & { name; alertFrequency }`, `onSave`, `onDelete`, plus a `variant: 'admin' | 'widget'` for layout density (the widget column is narrow).
2. **Decide which system the editor writes.** Recommendation: **System B (`saved_searches`)** is the editing surface, because its JSONB `filters` holds the full site vocabulary (sqft, year built, AI quality scores, school rating, open houses) that System A's Repliers DTO cannot express. If a search must also produce listing alerts today, additionally create/update the parallel System A record through the existing `SearchesService`, mapping only the fields Repliers accepts (`backend/src/validate/searches.ts:122`) and surfacing the 100-listing 406 error to the agent. Keep the System A search id on the System B row (`saved_searches.repliers_search_id`, add in the Phase 1 migration) so edits update rather than duplicate.
3. **Add server-side validation for `filters`.** Today `POST /site-saved-searches` (`backend/src/routes/auth.ts:674`) stringifies whatever it receives. Add a Joi schema mirroring the `Filters` type so the widget, the admin panel, and the public site all pass through the same gate.
4. **Admin API routes** (Koa, admin-role guarded like the other `/admin` surfaces):
   - `GET /admin/site-users?query=` (lookup by name/email)
   - `GET /admin/site-users/:id/saved-searches`
   - `POST | PATCH | DELETE /admin/site-users/:id/saved-searches/:searchId`
5. **Admin page** `/admin/saved-searches`: user search box → list of that user's searches → `SavedSearchEditor`. Add it to `AdminSidebar.tsx`.

**Definition of done:** an admin can find any lead and create/edit/delete their searches from `/admin/saved-searches`, invalid filter payloads get a 422, and the same component renders standalone in a bare route (you will iframe it next).

## Phase 3: The widget endpoint on the website

1. **Route:** `src/app/widget/suresend/page.tsx` (server component) reading `context` and `signature` search params.
2. **Verify server-side, mirroring the FUB embed flow.** Add `POST /auth/suresend-embed` to the Koa backend next to `/auth/embed` (`backend/src/routes/auth.ts:406`):
   - Compute HMAC-SHA256 of the **raw base64 `context` string** with `SURESEND_WIDGET_SECRET`.
   - Constant-time compare with a length guard:

```ts
const expected = crypto.createHmac('sha256', secret).update(context).digest('hex');
const a = Buffer.from(signature, 'hex');
const b = Buffer.from(expected, 'hex');
const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
```

   - Decode the JSON, reject if `timestamp` is older than 5 minutes.
   - Resolve the site user: match `person.id` against `site_users.suresend_person_id`; fall back to the primary email; if neither matches, return a "not linked yet" state (the widget should offer a one-click "link this lead" that creates/links the `site_users` row).
   - Mint a short-lived (30 min) JWT scoped to that one site user, `role: 'crm_embed'`, using the existing RS256 keys.
3. **Guard the saved-search routes for the new role.** Accept `crm_embed` tokens on the `/site-saved-searches` handlers (or route the widget through the Phase 2 admin endpoints with the embedded token). The token's `siteUserId` claim, not any client-supplied id, decides whose searches are touched.
4. **Widget page renders `SavedSearchEditor` in `widget` variant**, listing the lead's searches with the agent's name from `context.user` shown so agents know they are acting as themselves. Log an audit note on save ("edited via SureSend by agent@…").
5. **Allow SureSend to frame the route.** `next.config.mjs` currently sets no framing headers. Add a `headers()` entry scoped to `/widget/suresend`:

```js
{ source: '/widget/suresend', headers: [{
  key: 'Content-Security-Policy',
  value: "frame-ancestors 'self' https://suresend.ai"
}]}
```

   (SureSend's docs mention `X-Frame-Options: ALLOW-FROM`; that directive is obsolete in modern browsers. `frame-ancestors` is the mechanism that matters. Do not set a global `X-Frame-Options: DENY` anywhere that covers this route.)
6. **Performance:** the docs target sub-2-second load. Render the search list server-side in the initial response and lazy-load heavy pieces (map polygon editing can be a "open full editor on the website" deep link rather than an in-iframe map).

**Definition of done:** hitting the route with a hand-signed context in dev renders the correct lead's searches; a tampered signature, stale timestamp, or unknown person each render their specific error state; edits persist and show up on the lead's `/account/saved-searches` page on the site.

## Phase 4: Register and test the widget in SureSend

1. Go to `https://suresend.ai/settings/widgets/admin` (team admin/owner required). Name: "Property Searches". Widget URL: `https://<production-domain>/widget/suresend`. View type: **Person View** only.
2. Copy the generated **Secret Key** into `SURESEND_WIDGET_SECRET`. Note the Widget ID.
3. The widget URL must be HTTPS, so test against a deployed staging URL or an HTTPS tunnel, and register a second "dev" widget pointing at it with its own secret. Keep dev and prod secrets separate.
4. Open a test person in SureSend, open the tab, run through: linked lead, unlinked lead, lead with zero searches, editing, deleting, a Repliers 100-listing rejection.
5. Widget works team-wide immediately. Submit for global approval only if other SureSend teams should get it.

Skip the widget's optional postMessage "Connect" authorization flow. That flow exists for third-party widgets that need their own SureSend API token. We are first-party: the site already holds `SURESEND_API_TOKEN`, and the widget talks to our own backend, not to SureSend, from the browser.

**Definition of done:** an agent edits a lead's search from inside SureSend and the change appears on the website account page within one refresh.

## Phase 5: Inbound sync (SureSend → website) via webhooks

1. **Create the subscription** (one-time script):

```bash
curl -X POST https://api.suresend.ai/api/partner/webhooks \
  -H "Authorization: Bearer $SURESEND_API_TOKEN" -H "X-System-Id: $SURESEND_SYSTEM_ID" \
  -H "Content-Type: application/json" \
  -d '{"name":"website-sync","url":"https://<domain>/api/webhooks/suresend",
       "events":["peopleUpdated","peopleDeleted","peopleStageUpdated","peopleTagsAdded","peopleTagsRemoved"]}'
```

   Save the returned `secretKey` (shown once) as `SURESEND_WEBHOOK_SECRET`.
2. **Make the handler real.** `src/app/api/webhooks/suresend/route.ts` currently logs and exits. Rework it to: verify signature (with the length-guarded compare from Phase 3), insert the event into a new `suresend_webhook_events` table (`event_id` unique for idempotency, `status='received'`, raw payload JSONB; copy the shape of `backend/src/migrations/20260506000002_repliers_webhooks.ts`), and return 200 immediately. Never do the processing inline; the 5-second budget and the 24h retry window both push toward queue-then-process.
3. **Processor** (start with a simple cron route or reuse the pattern the Repliers webhook comment defers to a worker): for each `received` event, fetch the person via the payload's `uri`, then:
   - `peopleUpdated`: update `site_users` name/phone; if the primary email changed, update it and keep `suresend_person_id` as the join key.
   - `peopleStageUpdated` / tags events: store on `site_users` (add columns or a JSONB `crm_meta`) if the site should react (e.g. suppress registration walls for "Closed Won").
   - `peopleDeleted`: null out `suresend_person_id`. Decide with Andy whether site accounts and saved searches survive a CRM delete (recommended: keep the site account, drop the link).
4. **Echo suppression:** when the website itself caused the change (Phase 6 pushes), the webhook comes back at you. Before writing, diff incoming values against current `site_users` values and skip no-op updates. That breaks the loop without needing origin tracking.

**Definition of done:** `POST /api/partner/webhooks/{id}/test` lands, verifies, and is stored; renaming a lead in SureSend updates the `site_users` row within a minute; replaying the same `eventId` is a no-op.

## Phase 6: Outbound search activity (website → SureSend)

Searches live on the website, so this direction is "tell the CRM what happened," not data replication.

1. **On every saved-search create/update/delete** (site, admin panel, or widget), after the DB write:
   - Update the person's custom fields: `website_saved_search_count`, `website_search_summary` (summarize the most recent search: type, price band, beds, top areas).
   - Add a note (`POST /notes`) or event: `Saved search "Parkland under 800k" updated via widget by agent@…` with a deep link to `/admin/saved-searches?user=<id>`.
2. Route these through the existing retry-queue pattern in `src/services/leadQueue.ts` so a SureSend outage never blocks a save.
3. Widget-originated edits already happened "inside" SureSend, but still send the note: it puts the change on the person timeline where the whole team sees it.

**Definition of done:** editing a search from any of the three surfaces produces a timeline note and fresh custom-field values on the SureSend person.

## Phase 7: Hardening

- **Move the failed-lead queue to Postgres.** `src/services/leadQueue.ts` writes `data/failed-leads.json`, which its own header comment flags as lost on redeploy. Give it a table and let `/admin/lead-queue` read from there.
- **Fix the known `neighborhoods` type mismatch** if you touch System A: `backend/src/services/repliers/searches.ts:16` types it `string` while the Joi schema and `api-types/types/searches.ts` say `string[]`, and `mapRplPropertySearchToBoss` (`backend/src/services/eventsCollection/selectors/baseEventCollectionSelector.ts:133`) assumes the scalar.
- **Rate limits:** stay under 600 req/min with `X-System-Id` set; the client already honors `Retry-After` on 429.
- **Token lifecycle:** SureSend tokens do not expire or refresh. A 401 means revoked: alert, do not silently retry.
- **Monitoring:** watch webhook status via `GET /api/partner/webhooks` (auto-disables after 10 straight failures) and alert if the events table stops receiving.
- **Out of scope but now visible:** System B has no alert engine (`last_alerted_at`/`new_count` are never written). If leads expect email alerts from searches edited in the widget, either mirror to System A (Phase 2, step 2) or scope the alert worker as its own project.

## Suggested order and sizing

| Phase | Depends on | Rough size |
|---|---|---|
| 0 Keys + env | – | half a day |
| 1 Identity link | 0 | 1 day |
| 2 Shared editor + admin page | – | 3–5 days (the bulk of the UI work) |
| 3 Widget endpoint | 1, 2 | 2 days |
| 4 Register + test widget | 3 | half a day |
| 5 Inbound webhooks | 1 | 2 days |
| 6 Outbound notes/fields | 1 | 1 day |
| 7 Hardening | any | 1–2 days |

Phases 2 and 5 can run in parallel with different developers. The demo milestone is end of Phase 4: an agent editing a real lead's search inside SureSend.

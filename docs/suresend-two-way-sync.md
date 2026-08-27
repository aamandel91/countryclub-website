# SureSend ↔ Website Two-Way Sync: Build Guide

**Applies to: `aamandel91/Pavel` (the production frontend) plus its backend API server.** File paths below reference the Pavel repo unless marked BACKEND. An earlier draft of this guide referenced `aamandel91/countryclub-website`; this version was re-verified against Pavel's code on 2026-08-27.

Goal: an agent opens a lead in SureSend, clicks a "Property Searches" tab on the person record, and edits that lead's saved searches with the exact same criteria the website's admin panel uses. Changes flow both ways: the website stays the source of truth for searches, and SureSend stays the source of truth for the lead record.

---

## Repo map (read this first)

Pavel's repo is **frontend only**. Every account, saved-search, favorites, and admin call proxies to a separate backend API server via `src/utils/backendProxyRequest.ts` (`API_URL`, default `http://localhost:8080` per `.env.example:9`). The backend repo holds the database, the `site_users` and saved-search tables, admin login, magic links, and the legacy contact/estimate routes. Phases below are labeled FRONTEND or BACKEND so work lands in the right repo. Items marked **VERIFY IN BACKEND** were confirmed in a sibling codebase (`countryclub-website/backend`) but not yet in the production backend repo; confirm them there before relying on them.

The frontend is also **multi-tenant**: one build serves two brands via `src/configs/tenants/countryclub.ts` and `src/configs/tenants/floridahomefinder.ts`, with `scripts/check-tenant-scope.mjs` enforcing page-type ownership at build time. Every SureSend decision below needs a tenant answer: one SureSend team for both brands (tag by tenant) or one team per brand (per-tenant API tokens, widget registrations, and pixel IDs). Decide this in Phase 0.

## The architecture in one paragraph

SureSend supports **Integration Partner Widgets**: an iframe you host, embedded as a tab on the person view, which receives HMAC-signed context telling you which contact the agent has open. So we do not copy search criteria into SureSend at all. The widget page is served by the website, verifies the signature, matches the SureSend person to a site user, and renders the same saved-search editor the admin panel uses, reading and writing our own backend. The "two-way" part covers the lead record: outbound lead sync already exists (`src/services/suresend/leadSync.ts`), and inbound comes from SureSend webhooks. SureSend custom fields only support text, number, date, and dropdown, so they cannot hold polygons or multi-value criteria. Do not mirror full criteria into the CRM. Mirror a one-line summary for automations and smart lists, nothing more.

```
┌─────────────────────────────┐          ┌──────────────────────────────┐
│         SureSend CRM        │          │   Pavel frontend + backend   │
│                             │          │                              │
│  Person view                │  iframe  │  /widget/suresend (FRONTEND) │
│  └─ "Property Searches" tab ├─────────►│  └─ SavedSearchEditor        │
│     context= + signature=   │          │     (same component as       │
│                             │          │      /admin/saved-searches)  │
│  Webhooks ──────────────────┼─────────►│  /api/webhooks/suresend      │
│  (peopleUpdated, stage,     │          │  └─ updates site users       │
│   tags, deleted)            │          │     (BACKEND writes)         │
│                             │◄─────────┤  leadSync + notes/events     │
│  Partner API                │          │  (already built, extend)     │
└─────────────────────────────┘          └──────────────────────────────┘
```

## What SureSend gives us (from developers.suresend.ai)

Read these before starting. Append `.md` to any docs URL for the raw markdown; `https://developers.suresend.ai/llms.txt` is the full index.

- **Base URL:** `https://api.suresend.ai/api/partner/`, Bearer token auth (Settings → API Tokens).
- **System ID:** register via `POST /api/partner/apiSystems` or Settings → API Systems, send as `X-System-Id` header. Raises rate limit from 300 to 600 req/min. `src/services/suresend/client.ts` already sends it when set.
- **Widgets** (`/docs/integration-partner-widgets-guide`): register at `https://suresend.ai/settings/widgets/admin`. You give it a name, an HTTPS widget URL, and pick view types (we want **Person View**). SureSend generates a **Widget ID** and a 64-char hex **Secret Key**. The iframe loads `https://your-url/widget?context=BASE64_JSON&signature=HMAC_HEX`. Verify by computing HMAC-SHA256 of the **raw base64 string** (not the decoded JSON) with the secret key, using a constant-time compare. Context includes `team`, `user`, `person` (id, name, stage, emails, phones), and a `timestamp` (reject if older than 5 minutes). Widgets go live for your own team first; global approval is a separate optional submission.
- **People API** (`/docs/people-api-guide`): create dedupes by email and returns the existing contact. `PUT /people/{id}` **replaces the entire** `emails`/`phones`/`addresses` arrays when you send them, and replaces tags unless `mergeTags=true`. Use `POST /people/{id}/tags/apply` for additive tags. Person supports `assignedUserId` and per-email `status` (active/bounced/unsubscribed).
- **Webhooks** (`/docs/webhooks-guide`): `POST /api/partner/webhooks` with `name`, `url`, `events[]`. Response includes a `secretKey` shown once. Deliveries carry `X-Webhook-Signature` (HMAC-SHA256 of the raw body). Payload: `eventId`, `eventCreated`, `event`, `resourceIds[]`, `uri`, `data`. Your endpoint must return 2xx within 5 seconds; retries back off 1min → 24h and the webhook auto-disables after 10 straight failures. Max 2 webhooks per event per system ID. Person events: `peopleCreated`, `peopleUpdated`, `peopleDeleted`, `peopleTagsAdded`, `peopleTagsRemoved`, `peopleStageUpdated`, `peopleAssigned`, `peopleUnassigned`. Test with `POST /webhooks/{id}/test`.
- **Custom fields** (`/docs/custom-fields-guide`): text, number, date, dropdown. Write as snake_case keys under `customFields`; responses echo both `customFields.property_budget` and `customPropertyBudget`.
- **Events API** and **Pixel**: see Part 2 (`docs/suresend-coverage-addendum.md`).

## What the website already has (verified in Pavel)

Two saved-search surfaces exist in the frontend; both persist through the backend.

- **Site saved searches** (the primary system): `SavedSearch` interface at `src/providers/SiteUserProvider.tsx:52-63` — `id`, `user_id`, `name`, `filters: Record<string, any>`, **`polygons: {type: 'include' | 'exclude', coords: number[][]}[]`**, `alert_frequency`, `new_count`, timestamps. CRUD via `pages/api/auth/site-saved-searches/*` → backend proxy. UI: `MapFilters/components/SiteSaveSearchDialog.tsx`, `@shared/Dialogs/SaveSearchDialog`, account page `src/page-components/account/saved-searches.tsx`.
- **The criteria vocabulary** is the `Filters` type at `src/services/Search/types.ts:30-100`: listingType/listingStatus, min/maxPrice, minBaths, min/maxBeds, parking, garage, propertyType, lastStatus, class, min/maxSqft, **min/maxLotSizeSqft**, list/sold date ranges, daysOnMarket, soldWithin, min/maxYearBuilt, seven AI quality fields, city[], neighborhood[], area, **locationId** (Repliers boundary IDs), **waterfront**, **swimmingPool[]**, **maxMaintenanceFee**, openHouses, priceReduced, open-house date range, schoolRating, schoolLevel.
- **Alert engine status: VERIFY IN BACKEND.** The frontend reads `new_count` and `alert_frequency`, but whether anything writes them (an alert worker) is a backend question. In the sibling backend nothing did.
- **Outbound lead sync works**: `src/services/suresend/leadSync.ts` (person upsert → tags → event → task for tours → note), called from `pages/api/suresend/lead`, retry queue in `src/services/leadQueue.ts` (JSON file, manual drain; see Phase 7).
- **SureSend webhook receiver, stubbed:** `pages/api/webhooks/suresend/index.ts` verifies the signature then only `console.info`s. No webhook subscription is ever registered (`createWebhook()` has no callers). Phase 5 makes it real. The `crypto.timingSafeEqual` call throws on length mismatch and `JSON.parse` is unguarded; fix both.
- **Admin panel:** `app/admin/` (28 sections including leads, crm, lead-queue, clubs, communities, areas, content). Admin auth: `src/utils/adminAuth.ts` verifies the backend's RS256 JWT (`JWT_PUBLIC_KEY`), fails closed. **There is no saved-search admin page.** Phase 2 builds it; the widget reuses it.
- **No framing headers exist** in `next.config.mjs`; Phase 3 adds a scoped `frame-ancestors`.
- **Embed-auth template: VERIFY IN BACKEND.** The sibling backend has a Follow Up Boss embed flow (`POST /auth/embed` verifying an HMAC-signed base64 context and minting a role JWT). If the production backend has it, Phase 3's `suresend-embed` endpoint is a near copy.

---

## Phase 0: Accounts, keys, environment, tenant decision

1. Decide the tenant model: one SureSend team for both brands, or one per brand. This determines how many API tokens, widget registrations, webhook subscriptions, and pixel IDs every later phase needs. The rest of this guide assumes one team; double the registrations if you split.
2. In SureSend: Settings → API Tokens → create a dedicated token for the website integration.
3. Register an API System (Settings → API Systems). Copy the `systemId` immediately; it is shown once.
4. Environment (frontend deploy): `SURESEND_API_TOKEN`, `SURESEND_SYSTEM_ID`, `SURESEND_WEBHOOK_SECRET` (Phase 5), `SURESEND_WIDGET_SECRET` (Phase 4), and `NEXT_PUBLIC_SURESEND_PIXEL_ID` (see Part 2: the pixel component exists but the env var is absent from `.env.example`, so the pixel likely never loads today; the pixel ID sits unused in both tenant configs).
5. **Lock down `/api/suresend/*` first.** `admin/leads`, `admin/note`, `admin/task`, `setup`, and `event` have no auth guard today; `GET /api/suresend/admin/leads` returns contact PII to anyone and `GET /api/suresend/setup` lets anyone create CRM custom fields. Apply the same `requireAdminApi` guard used under `pages/api/admin/*` (and person-scoped auth for `event`). Ship this before anything else in the guide.

**Definition of done:** tenant model decided, env vars documented and set, the five unauthenticated routes guarded.

## Phase 1: Identity link (the spine of the whole sync) — BACKEND + FRONTEND

Every other phase depends on answering "which site user is this SureSend person?" without guessing.

1. **BACKEND migration:** add `suresend_person_id` (uuid, unique, indexed) to the site users table.
2. **FRONTEND:** in `syncLeadToSureSend()` the person upsert returns the SureSend person id; persist it to the backend (small authenticated endpoint) keyed by email. Every lead capture stamps the link from then on.
3. **Create SureSend custom fields** (extend `pages/api/suresend/setup`): `website_user_id`, `website_saved_search_count`, `website_search_summary`, plus `tenant` if you chose the single-team model. Set `website_user_id` and `tenant` in the same upsert path.
4. **Backfill script:** page `GET /people` (limit 100), match primary email to site users, write both directions. Stay under 600 req/min; note the client's 429 handling currently recurses without an attempt cap (fix in Phase 7).

**Definition of done:** new signups link automatically, backfill has run, five leads spot-checked in both systems.

## Phase 2: One search editor, used by the admin panel and the widget — FRONTEND (+ BACKEND validation)

1. **Extract a shared `SavedSearchEditor` component** driven by the `Filters` type (`src/services/Search/types.ts:30`) plus name, `alert_frequency`, and the `polygons` include/exclude zones. Reuse the existing control implementations from `MapFilters` rather than rebuilding inputs. Props: value, onSave, onDelete, `variant: 'admin' | 'widget'`. Polygon zones need a map to edit; in the widget, show them read-only with a deep link to the full site editor.
2. **BACKEND:** add server-side validation for the `filters` blob and `polygons` on the saved-search write routes (mirror the `Filters` type). Verify whether any validation exists today; in the sibling backend there was none.
3. **BACKEND:** admin API routes (admin-JWT guarded): user lookup, plus CRUD on a specific user's saved searches.
4. **FRONTEND:** admin page `app/admin/saved-searches` using the editor; add it to the admin nav.
5. If the backend also maintains Repliers-side saved searches for alert delivery (VERIFY IN BACKEND), keep the Repliers search id on the site record so edits update rather than duplicate, and surface Repliers' over-100-listings 406 to the agent.

**Definition of done:** an admin can find any lead and create/edit/delete their searches from `/admin/saved-searches`; invalid payloads get a 422; the same component renders standalone in a bare route.

## Phase 3: The widget endpoint — FRONTEND (+ BACKEND token minting)

1. **Route:** `app/widget/suresend/page.tsx` reading `context` and `signature` search params.
2. **BACKEND:** add `POST /auth/suresend-embed` (mirror the FUB embed flow if present): HMAC-SHA256 over the raw base64 `context` string with `SURESEND_WIDGET_SECRET`, constant-time compare **with a length guard**, reject timestamps older than 5 minutes, then mint a 30-minute RS256 JWT scoped to the one resolved site user (`role: 'crm_embed'`).

```ts
const expected = crypto.createHmac('sha256', secret).update(context).digest('hex');
const a = Buffer.from(signature, 'hex'), b = Buffer.from(expected, 'hex');
const valid = a.length === b.length && crypto.timingSafeEqual(a, b);
```

3. Resolve the person: match `person.id` against `suresend_person_id`, fall back to primary email, else render a "not linked" state with a one-click link action.
4. **BACKEND:** accept `crm_embed` tokens on the saved-search handlers. The token's site-user claim decides whose searches change, never a client-supplied id. Log an audit note with the agent email from context on every save.
5. **FRONTEND:** allow framing in `next.config.mjs`, scoped to the route: `Content-Security-Policy: frame-ancestors 'self' https://suresend.ai`. (SureSend's docs mention `X-Frame-Options: ALLOW-FROM`; that directive is obsolete. `frame-ancestors` is what browsers honor.) Serve the widget from each tenant's domain if you split teams.
6. Target sub-2-second load: server-render the search list; lazy-load the rest.

**Definition of done:** a hand-signed dev context renders the correct lead's searches; tampered signature, stale timestamp, and unknown person each show a specific error; edits appear on the lead's account page.

## Phase 4: Register and test the widget in SureSend

1. At `suresend.ai/settings/widgets/admin`: name "Property Searches", URL `https://<domain>/widget/suresend`, view type Person View. Store the secret as `SURESEND_WIDGET_SECRET`.
2. Register a separate "dev" widget against a staging HTTPS URL with its own secret. HTTP is rejected.
3. Test matrix: linked lead, unlinked lead, zero searches, edit, delete, polygon read-only view.
4. Skip the widget's popup "Connect" authorization flow: that exists for third parties needing their own SureSend token. This integration is first-party; the browser only talks to our own backend.

**Definition of done:** an agent edits a lead's search inside SureSend and it shows on the website within one refresh. This is the demo milestone.

## Phase 5: Inbound sync (SureSend → website) via webhooks — FRONTEND receiver, BACKEND writes

1. **Create the subscription** (one-time script; none exists today):

```bash
curl -X POST https://api.suresend.ai/api/partner/webhooks \
  -H "Authorization: Bearer $SURESEND_API_TOKEN" -H "X-System-Id: $SURESEND_SYSTEM_ID" \
  -H "Content-Type: application/json" \
  -d '{"name":"website-sync","url":"https://<domain>/api/webhooks/suresend",
       "events":["peopleUpdated","peopleDeleted","peopleStageUpdated","peopleTagsAdded","peopleTagsRemoved","peopleAssigned"]}'
```

   Save the returned `secretKey` (shown once) as `SURESEND_WEBHOOK_SECRET`.
2. **Make the handler real** (`pages/api/webhooks/suresend/index.ts`): wrap verification and parsing in try/catch (today a short signature header throws before comparison and malformed JSON is unguarded), verify with the length-guarded compare, persist the event with a unique `eventId` for idempotency, return 200 immediately, process asynchronously. Event storage is a BACKEND table.
3. **Processor:** fetch the person via the payload `uri`, then update the site user's name/phone/email, store stage/tags/assignment if the site should react, and null the link on `peopleDeleted` (keep the site account; confirm this policy with Andy). Today `peopleAssigned` and `peopleStageUpdated` are received and discarded.
4. **Echo suppression:** diff incoming values against current row values and skip no-op writes.

**Definition of done:** the test delivery verifies and is stored; renaming a lead in SureSend updates the site user within a minute; replaying an `eventId` is a no-op.

## Phase 6: Outbound search activity (website → SureSend) — FRONTEND

1. After every saved-search create/update/delete (site, admin panel, or widget): update `website_saved_search_count` and `website_search_summary`, and post a timeline note with a deep link to the admin page. Note: the live save-search dialogs emit **nothing** to SureSend today, not even the pixel event (the only `ssTrackEvent('saved_search')` call sits in an unimported dead file, `src/components/search/SaveSearchDialog.tsx`).
2. Route these through the retry queue so a SureSend outage never blocks a save.

**Definition of done:** edits from any of the three surfaces produce a timeline note and fresh custom-field values.

## Phase 7: Hardening

- **Retry queue:** `data/failed-leads.json` is gitignored, lost on redeploy, and only drained manually from `/admin/lead-queue`. Move it to the backend database and add a scheduled drain.
- **429 handling:** `client.ts` recurses on every 429 with no attempt cap; add a max-retries counter.
- **Token lifecycle:** SureSend tokens never expire or refresh. A 401 means revoked: alert, do not retry silently.
- **Monitoring:** watch webhook status via `GET /webhooks` (auto-disables after 10 straight failures) and alert if the event table stops receiving.
- **Backend verification pass:** confirm in the production backend repo: the site-users/saved-search schema, whether an alert worker exists, whether the FUB embed flow and event pipeline exist (relevant to Part 2 Phase 9), and rotate any seeded admin credentials (the sibling backend repo shipped a plaintext admin password in a migration; check whether the production backend shares that history).

## Suggested order and sizing

| Phase | Depends on | Rough size |
|---|---|---|
| 0 Keys, tenant decision, route lockdown | – | 1 day |
| 1 Identity link | 0 | 1 day |
| 2 Shared editor + admin page | – | 3–5 days (bulk of the UI work) |
| 3 Widget endpoint | 1, 2 | 2 days |
| 4 Register + test widget | 3 | half a day |
| 5 Inbound webhooks | 1 | 2 days |
| 6 Outbound notes/fields | 1 | 1 day |
| 7 Hardening | any | 1–2 days |

Phases 2 and 5 can run in parallel with different developers. The demo milestone is end of Phase 4.

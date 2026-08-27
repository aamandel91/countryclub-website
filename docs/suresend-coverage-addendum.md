# SureSend Full-Coverage Addendum (Part 2)

**Applies to: `aamandel91/Pavel` (frontend) plus its backend API server.** Companion to `docs/suresend-two-way-sync.md`. Re-verified against Pavel's code on 2026-08-27. Part 1 covers the widget, identity link, and webhooks. This addendum covers the rest of the goal: **every visitor action the website captures should land in SureSend**, so SureSend acts as the site's built-in CRM.

## Where coverage stands today (Pavel, verified)

- The lead pipeline (`src/services/suresend/leadSync.ts`) knows 4 form types: `tour_request`, `contact`, `open_house`, `offer`. In production only two fire cleanly: `tour_request` (property tour button) and `contact` (contact page, sell page, notify-when-listed, neighborhood alert, registration). `open_house` runs through two divergent inline copies of the pipeline in the open-house API routes, and **`offer` is unreachable: the OfferWizard component is dead code with no importers and no route**.
- The pixel component is mounted (`app/providers.tsx:123`) but keys off `NEXT_PUBLIC_SURESEND_PIXEL_ID`, which is **absent from `.env.example`** while the real pixel ID sits unused in both tenant configs (`src/configs/tenants/countryclub.ts:74`, `floridahomefinder.ts:70`). Unless that var is set out-of-band, **every pixel call is a silent no-op**: property views, favorites, searches, and login identifies reach nothing, and form leads arrive with no anonymous-session history.
- The highest-intent capture on the site, the **full home-value/AVM seller funnel** (`src/page-components/home-value-estimate.tsx:709-731`: name, email, phone, full address, property details, sell timeline), posts to the legacy backend `/contact/estimate-lead` and **never touches SureSend**. Same for the listing-sidebar tour and request-info forms, the global contact-us dialog, the estimate "schedule a meeting" form, and profile feedback (all via `src/services/API/APIContact.ts` to the legacy backend).
- SureSend's Events API supports what we need: standard types (`property_view`, `property_save`, `property_search`, `saved_property_search`, `seller_inquiry`, `registration`, `visited_open_house`, four inquiry types), structured `property` / `propertySearch` / `campaign` payloads, a 256 KB indexed `metadata` field, and **auto-creation of the person when event person data has no match**. Custom types pass through verbatim.

## Phase 8: Fix the broken plumbing (verified bugs, in priority order)

Security first:

1. **Unauthenticated SureSend routes.** `pages/api/suresend/{admin/leads, admin/note, admin/task, setup, event}` have no guard. `GET /api/suresend/admin/leads` returns contact PII to anyone; `GET /api/suresend/setup` lets anyone create CRM custom fields. Guard with `requireAdminApi` (already used under `pages/api/admin/*`). Also in Part 1 Phase 0; it leads both lists on purpose.
2. **Webhook handler can 500.** A short or empty `x-webhook-signature` header makes `crypto.timingSafeEqual` throw before comparison, and `JSON.parse(rawBody)` is unguarded (`pages/api/webhooks/suresend/index.ts:12,55`). Wrap both; length-guard the compare.

Silent lead loss:

3. **`contact_request` is not in `TAG_MAP`.** The main property-page contact form (`PropertyContactForm.tsx:87`) and the contact-agent button (`PropertyContactButtons.tsx:134`) send `formType: 'contact_request'`, which falls through to the bare `website_lead` tag. The `as LeadFormType` cast at `leadSync.ts:56` hides it from the type checker. Add the key (or map it to `contact`) and remove the cast.
4. **Property notification subscribe always fails and lies about it.** `PropertyNotifications.tsx:124` sends `name: ''`; the lead route 400s on falsy name; the client never checks `res.ok` and shows "You're subscribed!" regardless. The component is also currently unimported. If it ships, fix name handling and the success check.
5. **Registrations with blank names are dropped.** `LoginDialog.tsx` requires only email + password but posts `name: regName`; empty name → 400, swallowed by an empty catch. Make `name` optional in the lead route (derive a placeholder) instead of rejecting.
6. **`neighborhood` and `city` are discarded.** `NeighborhoodAlertCTA.tsx:46-47` sends them; the lead route's payload whitelist (`pages/api/suresend/lead/index.ts:35-44`) drops them, along with any `tags` field callers send. Forward both; apply tags via `applyTags`.
7. **Offer flow is dead code.** `OfferWizard.tsx` has no importers and no route, so `offer_interest`/`hot_lead` can never fire. Either wire the route or delete it; when wired, put offerPrice/paymentType/downPayment in event `metadata` and custom fields, not just a note string, and give offers the same follow-up task tours get.
8. **AVM property-tracker signup creates no contact.** `PropertyValueEstimate.tsx:334-346` posts `/api/suresend/event` with an email but no person; the event route never upserts one, and `metadata.tags` is not a tag. Send person data on the event (the Events API auto-creates) or route through `/api/suresend/lead`.
9. **Attribution clobbering.** `leadSync.ts:66-71` overwrites `source` on every repeat submission, so returning leads lose their original acquisition channel. Only set source on create; keep last-touch in a custom field if wanted.
10. **Synthetic names mangle contacts.** Notify-when-listed and neighborhood-alert use the email local-part as the name, producing `firstName: "john.doe"`. Send no name instead and let the CRM show the email.
11. **Two divergent open-house pipelines.** `pages/api/open-house/sign-in/index.ts:148-211` and `[sessionId]/index.ts:38-118` each re-implement leadSync inline with hardcoded tags, no task creation, and (in the sign-in copy) no source on update. Refactor both onto `syncLeadToSureSend` and switch the event type to the standard `visited_open_house`.
12. **Turn the pixel on.** Set `NEXT_PUBLIC_SURESEND_PIXEL_ID` per tenant (the IDs already sit in the tenant configs), add it to `.env.example`, and read it from tenant config rather than a single global var if the brands split.

## Phase 9: Server-side event coverage for everything the CRM never sees

Unlike the sibling repo, Pavel's frontend has no FUB event-selector pipeline to piggyback on; whether the production backend has one is a **VERIFY IN BACKEND** item from Part 1. Either way, the work is the same: route every capture point through one server-side `trackSureSendEvent()` helper (thin wrapper over `client.createEvent` with queue-and-drain), then wire these:

| Website action | Today | SureSend event to add |
|---|---|---|
| Home-value/AVM seller funnel (`home-value-estimate.tsx:709`) | legacy backend only | `seller_inquiry` with valuation, property details, **sell timeline** in metadata + tags + a detailed note. Highest-intent gap on the site; do this first |
| Listing sidebar tour form (`TourHomeForm.tsx:92`) | legacy backend only | `property_inquiry` + **appointment** (method/date/time are captured and currently never reach any CRM structure) |
| Request-info form (`RequestInfoForm.tsx:67`) | legacy backend only | `property_inquiry` with resolved property |
| Contact-us dialog (`ContactUsForm.tsx:66`) | legacy backend only | `general_inquiry` |
| Estimate "schedule meeting" (`ScheduleMeeting.tsx:76`) | legacy backend only | note + task (or appointment) |
| Profile feedback (`FeedbackForm.tsx:70`) | legacy backend only | note |
| Main registration/OAuth signup (`PropertyRegistrationDialog.tsx:53-78`) | backend only, **carries full UTM data** | `registration` with `campaign {source, medium, name}` + attribution custom fields |
| Saved search create/edit (live dialogs + widget/admin from Part 1) | nothing at all | `saved_property_search` with `propertySearch` payload + full criteria in metadata |
| Favorites (`SiteUserProvider.tsx:330-346`) | backend only | `property_save` with full property payload |
| Property detail view | pixel only (likely off) | `property_view` for identified users, deduped per person/listing/hour; pixel carries anonymous traffic |
| Search execution (`MapPageContent.tsx:296`) | pixel only; `resultCount` goes to GTM but not SureSend | `property_search` for identified users, throttled per criteria hash, include resultCount |
| Magic-link redemption (`pages/api/auth/magic-link`) | nothing | custom `magic_link_visit` (strong re-engagement signal) + `ssIdentify` on landing |
| AI chat / NLP search (`AiChat.tsx:65`) | nothing | custom `ai_chat` event with extracted criteria |

Also: `leadSync` currently sends only `{address, mlsNumber}` on events even though the type supports price and propertyType; send the full property, and use event `metadata` for structured payloads instead of flattening everything into `message`.

## Phase 10: Person enrichment

1. **Populate the seven custom fields that already exist.** `pages/api/suresend/setup/index.ts:6-35` provisions `property_interest_type`, `budget_min`, `budget_max`, `preferred_cities`, `pre_approved`, `working_with_agent`, `lead_source_page`; nothing writes any of them. Sources: saved-search criteria → budgets and cities; open-house answers → pre-approved, working-with-agent; every lead → lead_source_page.
2. **Attribution.** UTM capture exists (`src/utils/trafficSource.ts`, `useTrafficSource.ts`) and flows only into backend signup. No SureSend call site reads it. Send it: person `source` on create, custom fields `utm_source`, `utm_medium`, `utm_campaign`, `traffic_type`. Today PPC vs organic is unrecoverable inside SureSend.
3. **Assignment.** No lead routing exists anywhere; every SureSend lead lands unassigned. Map site agents to SureSend users via `GET /users` (cached) and set `assignedUserId` on upsert, with a default-assignee env var.
4. **Unsubscribes.** `APIUnsubscribe` writes to the backend only; a person who opts out on the site stays fully tagged and enrolled in SureSend. Set the email status to unsubscribed via `PUT /people/{id}` on every opt-out. Compliance item, not a nice-to-have.

## Phase 11: Browser-only signals via the pixel

Once the pixel actually loads (Phase 8, item 12), add `ssTrackEvent` custom events for the signals no server route sees: `tel:` clicks (`PropertyContactButtons.tsx:215`, `PropertyDetailLayout.tsx:995`, `Footer.tsx:78`, `atoms/PhoneLink.tsx:7`, contact page), listing shares (`PropertyDetailLayout.tsx:361`, `PropertyPhotoGallery.tsx:90`, listing `ShareButton.tsx:36`), and mortgage-calculator use (`MonthlyOwnershipCost.tsx`, currently makes no network calls). Move the dead `ssTrackEvent('saved_search')` call into the live dialogs. Rule: the pixel is supplementary; ad blockers eat it silently, so anything commercially important also needs the Phase 9 server path.

## Phase 12: Consolidation decisions (need Andy's call)

- **Two lead pipelines exist in the frontend alone**: `leadSync` and the legacy `APIContact` routes to the backend. Plus whatever CRM the backend still feeds (FUB?). Decide: SureSend is the CRM record; the legacy contact routes either dual-write through the Phase 9 helper or get retired.
- **Tenant model** (Part 1 Phase 0) shapes everything here: tags, pixel IDs, webhook subscriptions, and reporting all need a per-brand answer.
- **Backend verification**: schema, alert worker, FUB pipeline, seeded credentials (Part 1, Phase 7).

## Volume and rate-limit guardrails

- 600 requests/minute with `X-System-Id`. Property views are the only high-volume server event: identified users only, deduped per person/listing/hour; the pixel carries anonymous traffic and retroactively attaches history when a visitor identifies.
- Queue-and-drain all event posts through the (Postgres-backed, per Part 1 Phase 7) retry queue so a SureSend outage never blocks a page render or form submit; set `occurredAt` to the real timestamp.
- Fix the client's unbounded 429 recursion before adding volume.
- Prefer SureSend's standard event types so `canonicalEventType` grouping works; reserve custom types (`viewed_estimate`, `magic_link_visit`, `phone_click`, `ai_chat`) for things with no standard equivalent.

## Sizing

| Phase | Depends on | Rough size |
|---|---|---|
| 8 Plumbing + security fixes | – | 2 days |
| 9 Event coverage helper + wiring | – | 3–5 days |
| 10 Enrichment, attribution, assignment, unsubscribe | 9 | 2–3 days |
| 11 Pixel custom events | 8 (pixel on) | 1–2 days |
| 12 Consolidation | Andy's decisions | scope after decision |

Phase 8 items 1, 2, and 12 are same-day wins. The single highest-value coverage item is the home-value seller funnel in Phase 9.

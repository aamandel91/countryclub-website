# SureSend Full-Coverage Addendum (Part 2)

Companion to `docs/suresend-two-way-sync.md`. That guide covers the widget, identity link, and webhooks. This addendum covers the rest of the goal: **every visitor action the website captures should land in SureSend**, so SureSend acts as the site's built-in CRM.

## Where coverage stands today

- SureSend receives **4 form types** (`tour_request`, `contact`, `open_house`, `offer`) through `syncLeadToSureSend`, plus best-effort browser pixel data (page views, property views, saves, searches). The pixel is installed in `src/app/layout.tsx:106` and silently no-ops when blocked, so pixel-only signals are unverifiable.
- The dormant Follow Up Boss integration tracks **13 server-verified event types** through `backend/src/services/eventsCollection/` (property views, favorites, saved searches, four inquiry types, seller inquiries with full valuation detail, estimate re-views, registrations with UTM attribution, and the whole agent portal). **None of that stream reaches SureSend.**
- SureSend's Events API supports exactly what we need: standard types (`property_view`, `property_save`, `property_search`, `saved_property_search`, `seller_inquiry`, `registration`, `visited_open_house`, four inquiry types), structured `property` / `propertySearch` / `campaign` payloads, a 256 KB `metadata` field, and **auto-creation of the person when event person data has no match**. Custom event types pass through verbatim.

## Phase 8: Fix four silent-data-loss bugs (do this first)

1. **`/api/suresend/lead` drops `tags`.** `CompareToMyHome.tsx:169` (`seller_lead,compare_tool`), `home-value/page.tsx:398` (`seller_lead,home_estimate`), and `PropertyNotifications.tsx:129` (per-city alert tags like `new_listing_alert_boca_raton`) all send tags; `src/app/api/suresend/lead/route.ts:29-38` never forwards them. Forward the field and apply via `applyTags`.
2. **`club-match-quiz` is not in `TAG_MAP`** (`leadSync.ts:28`), so quiz leads land with only `website_lead` and the county/budget/lifestyle answers live in free text. Add the formType with tags (`club_match_quiz`, `high_intent`) and put the structured answers in event `metadata`.
3. **Offer leads get no follow-up task** even though they are tagged `hot_lead`; only `tour_request` creates one (`leadSync.ts:115`). Create a next-business-day call task for `offer` too.
4. **`PropertyValueEstimate.tsx:332` posts a bare event with no person**, so a new email creates no contact. Send person data on the event; the Events API auto-creates and associates.

## Phase 9: One server-side dispatcher on the existing FUB pipeline

This is the highest-coverage single change. The FUB selectors are already wired into every important backend route via the `eventsCollection` middleware. Add a `SureSendService` beside `BossService` inside `EventsCollectionService` so each selector emits to both CRMs (FUB can stay disabled; SureSend gets the stream). The Koa backend has no SureSend client today, so port `src/services/suresend/client.ts` into `backend/src/services/suresend.ts` first.

Type mapping (FUB selector → SureSend event):

| FUB event | SureSend type | Payload notes |
|---|---|---|
| Viewed Property (`listings.ts:922`) | `property_view` | `property {id, address, price, beds, baths, propertyType, listingUrl}`; identified users only, dedupe to one event per person/listing/hour |
| Saved Property (`favorites.ts:68`) | `property_save` | property + `savedToList` |
| Saved Property Search (`searches.ts:68`) | `saved_property_search` | `propertySearch {minPrice, maxPrice, beds, baths, location, propertyType}` + full criteria in `metadata` + saved-search URL |
| General Inquiry (`/contact/contactus`) | `general_inquiry` | keeps the four inquiry types distinct instead of collapsing to `form_submission` |
| Inquiry (`/contact/requestinfo`) | `property_inquiry` | with resolved property |
| Property Inquiry (legacy tour form) | `property_inquiry` **+ `createAppointment`** | method (in-person/video), date, and time are validated today and then thrown away; SureSend has an Appointments API and `client.ts:187` already wraps it |
| Seller Inquiry (AVM submit) | `seller_inquiry` | valuation amount, style, sqft, year built, beds/baths, garage, sell-intent tag (`Sell ASAP` … `Sell just Curious`), plus the detailed note the FUB selector already builds |
| Visited Website - Estimate | custom `viewed_estimate` | the classic seller re-engagement trigger; wire an automation on it |
| Registration (OTP/social) | `registration` | `campaign {source, medium, name}` from `client_traffic_sources`; see Phase 10 |
| Agent portal (client created, AVM run, estimate emailed) | `registration` / `seller_inquiry` / note | makes the agent portal visible to SureSend |
| FUB notes (estimate details, schedule-meeting) | `createNote` | same HTML bodies |

Also route through the dispatcher (no FUB selector exists, add small ones):

- **Site saved searches** (System B, `backend/routes/auth.ts:674`) and the widget/admin edits from Part 2: emit `saved_property_search`. All three saved-search systems are currently dark to SureSend.
- **Site favorites** (`site_users.favorites`, `auth.ts:787`): emit `property_save`.
- **Search execution** (map/list search): server route emits `property_search` for identified users, throttled (one per criteria-hash per person per session); the pixel covers anonymous volume.
- **Magic-link redemption** (`backend/services/magicLink.ts:96`): custom `magic_link_visit` event. A redeemed magic link is a strong re-engagement signal and currently goes nowhere.
- **Open-house sign-ins**: refactor the two inline sync blocks (`/api/open-house/sign-in/route.ts:175-220` and `[sessionId]/route.ts:39-92`) into `leadSync`, switch the event type to the standard `visited_open_house`, and move buying timeline, has-agent, pre-approved, and custom answers from the note into `metadata` and custom fields.

## Phase 10: Person enrichment (make each contact rich, not just present)

1. **Populate the seven custom fields that already exist.** `/api/suresend/setup` provisions `property_interest_type`, `budget_min`, `budget_max`, `preferred_cities`, `pre_approved`, `working_with_agent`, `lead_source_page`, and no code path writes any of them. Sources: saved-search criteria → budget and cities; quiz → interest type and budget; open house and tour forms → pre-approved, working-with-agent; every lead → lead_source_page.
2. **Attribution.** `leadSync` hardcodes `source: 'website'` or a page slug. The backend already stores UTM source/medium/campaign/term/content, traffic type, referer, and landing page per client (`client_traffic_sources`, `backend/src/services/trafficSource.ts`), and the FUB registration selector already formats it. Send it to SureSend: person `source` = `"{utmSource} ({utmMedium})"`, custom fields `utm_source`, `utm_medium`, `utm_campaign`, `traffic_type`, and `campaign` payloads on registration events. Today PPC vs organic is unrecoverable inside SureSend.
3. **Assignment.** Every SureSend lead lands unassigned. The People API supports `assignedUserId`; map site agents (`agent_assignments`) to SureSend users via `GET /users` (cache the mapping) and set it on upsert. Add a default assignee env var mirroring `BOSS_DEFAULT_ASSIGNED_TO`.
4. **Unsubscribes.** `src/app/unsubscribe/page.tsx` never tells SureSend. Set the person's email status to `unsubscribed` via `PUT /people/{id}` on every opt-out. This is a compliance item: agents will otherwise email people who opted out on the website.
5. **Structured payloads.** Stop flattening offer price, payment type, tour date/time, and quiz answers into the `message` string. Put them in event `metadata` (256 KB, indexed) so automations and smart lists can key on them; keep the human-readable note too.

## Phase 11: Browser-only signals via the pixel

The pixel is the right tool for signals no server route sees. Add `ssTrackEvent` custom events for: `tel:` link clicks (`src/components/atoms/PhoneLink.tsx` has no handler today), listing share, mortgage calculator use (loan amount and rate in `event_data`), 3D-tour opens, preferred-lender CTA clicks, and AI-chat usage. Call `ssIdentify` on magic-link landing, not just login. Rule of thumb: the pixel is supplementary; anything that matters commercially also needs the server path from Phase 9, because ad blockers eat the pixel silently.

## Phase 12: Consolidation decisions (need Andy's call)

- **Four lead stores exist**: SureSend, the FUB pipeline (disabled), the backend `/api/leads` Postgres CRM (org-scoped, invisible to SureSend), and the failed-lead JSON queue. Recommendation: SureSend is the CRM record, site Postgres is product data, retire or one-way-sync the backend leads table, and move the queue to Postgres (Part 1, Phase 7).
- **Three saved-search systems and two favorites systems** feed different places. Part 1 Phase 2 already picks System B as the editing surface; this phase makes all of them emit the same SureSend events regardless of where a record lives.
- **FUB's future**: if FUB stays off permanently, plan to retire the Boss code after the dispatcher ships so there is one event pipeline to maintain.

## Volume and rate-limit guardrails

- With `X-System-Id` set you have 600 requests/minute. Property views are the only high-volume server event: send them for identified users only, dedupe per person/listing/hour, and let the pixel carry anonymous traffic (it retroactively attaches history when a visitor identifies).
- Queue-and-drain all event posts through the retry queue so a SureSend outage never blocks a page render or form submit; events are fire-and-forget with `occurredAt` set to the real timestamp.
- Use SureSend's standard event types wherever one exists so `canonicalEventType` groups them correctly; reserve custom types (`viewed_estimate`, `magic_link_visit`, `phone_click`) for things with no standard equivalent.

## Sizing

| Phase | Depends on | Rough size |
|---|---|---|
| 8 Bug fixes | – | 1 day |
| 9 Dispatcher + mappings | backend SureSend client | 3–4 days |
| 10 Enrichment, attribution, assignment, unsubscribe | 9 | 2–3 days |
| 11 Pixel custom events | – | 1–2 days |
| 12 Consolidation | Andy's decisions | scope after decision |

Phases 8 and 11 are independent quick wins. Phase 9 is the backbone; do it before 10.

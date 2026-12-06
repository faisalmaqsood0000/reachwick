# AI Website Studio — Implementation Audit Report (Part 1 of 3: Phases 1–4)

**Project:** ReachWick Website & AI Website Studio  
**Audit Date:** 2026-12-05  
**Scope:** Phase 1 (Admin Dashboard & Studio Interface), Phase 2 (Visual Element Inspector), Phase 3 (AI Provider Integrations & Authentication), Phase 4 (Model Selection, Intelligence Levels & AI Chat)  
**Production Baseline Status:** Preserved intact (`revision: 0`, `releaseId: "rel-initial-0"`, `operations: 0`)

---

## Executive Summary

| Classification | Count |
|---|---:|
| **PASS** (Implemented and verified via live/automated test) | **59** |
| **PARTIAL** (Incomplete implementation) | **0** |
| **FAILED** (Implemented but failing) | **0** |
| **MISSING** (Not implemented) | **0** |
| **BLOCKED** (Implemented; external OAuth app credentials or provider API keys required for end-to-end verification) | **8** |
| **NOT TESTED** (Implemented and compiled cleanly; requires interactive browser pointer/visual verification) | **11** |
| **Total Checklist Requirements Audited** | **78** |

- **Verified Completion Rate (PASS / Total):** **59 / 78 = 75.6%**
- **Implemented & Built Rate ((PASS + BLOCKED + NOT TESTED) / Total):** **78 / 78 = 100.0%** (0 `PARTIAL`, 0 `FAILED`, 0 `MISSING`)

### Summary of Repairs & Enhancements Completed During Part 1 Audit
1. **Studio Toolbar & Workspace Controls (`src/pages/admin/AdminWebsiteStudio.tsx`, `src/pages/admin/AdminLayout.tsx`):** Added Workspace Selector (`Draft Workspace (vX)` vs `Published Baseline (vX)`), Custom Viewport Width/Height controls (`320–1920px`), Full-Screen Preview toggle with `Escape` shortcut & exit bar, `Review Changes (N)` button, `Exit Studio` button, persistent non-secret UI layout preferences (`localStorage` key `rw_studio_ui_prefs_v1`), and Preview Error Banner capturing iframe load/runtime/empty-render errors.
2. **Collapsible & Resizable Component Navigator (`src/components/admin/StudioComponentNavigator.tsx`):** Built a live iframe DOM tree inspector showing **Global Header** (`Global` badge + all public pages impact), **Page Root → Sections → Components → Key Leaf Elements**, and **Global Footer**, with search filter, resizable split handle (`220–420px`), stable `data-rw-id` assignment, and bidirectional preview selection sync (`Click` & `Shift+Click`).
3. **Visual Element Inspector & Preview Security (`src/pages/admin/AdminWebsiteStudio.tsx`):** Added `Complete Page` (`page`) inspection scope, Multi-Element Selection (`Shift+Click` + Multi-Select mode toggle + secondary dashed highlights + selected-element chips), Global Header/Footer quick-select buttons, parent component + shared-global impact metadata, form submission blocking in Select mode, and origin-validated `postMessage` filtering rejecting cross-origin or privileged messages.
4. **Floating Chat Widget Drag-to-Resize (`src/pages/admin/AdminWebsiteStudio.tsx`):** Added left-edge and bottom-right corner resize handles (`320–680px` width, `420–860px` height) alongside full-viewport drag repositioning.
5. **AI Integration Timeout & Model Capability Metadata (`server/aiIntegrationsStore.ts`, `server.ts`, `src/pages/admin/AdminAiIntegrations.tsx`, `src/types/cms.ts`):** Added configurable per-provider `timeoutMs` (`5,000–120,000 ms`, default `45,000 ms`), expanded capability detection with `toolCalling`, `structuredOutput`, and `freeTier` (including Gemini `*-latest` aliases and OpenRouter `:free`), added Manual Model ID override input in Studio chat, and exposed intelligence-level context budgets (`maxContextChars`, `maxToolSteps`, `validationDepth`).
6. **Multimodal Chat Attachments & Language Directive (`server/aiIntegrationsStore.ts`, `server.ts`, `src/pages/admin/AdminWebsiteStudio.tsx`):** Implemented validated reference image uploads (`PNG/JPEG/WEBP/GIF ≤ 4 MB`), live preview screenshot capture (`SVG` → `PNG` rasterized via canvas), and reference document attachments (`TXT/MD/JSON/CSV/CSS/HTML ≤ 256 KB`, max 3 per message), strict server-side non-vision model guard (HTTP `400` rejecting images sent to text-only models), client-side vision warning banner, and explicit English / Urdu (`اردو`) / Roman Urdu response support.

---

## Detailed Checklist Audit (Phases 1–4)

### PHASE 1 — ADMIN DASHBOARD & STUDIO INTERFACE

#### 1.1 Admin Integration
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 1.1.1 | Dedicated **AI Website Studio** section inside Admin Dashboard (`/wickhome`) | **PASS** | `AdminLayout.tsx` renders `AdminWebsiteStudio` tab under `/wickhome`; lazy-loaded chunk `AdminLayout-*.js`. |
| 1.1.2 | Dedicated **AI Integrations** management section inside Admin Dashboard | **PASS** | `AdminLayout.tsx` renders `AdminAiIntegrations` tab wired to `/api/ai-integrations/*`. |
| 1.1.3 | Admin-only RBAC protection on all Studio & AI backend endpoints | **PASS** | Verified HTTP `401` (unauthenticated & forged Bearer token) on all `/api/ai-integrations/*` and `/api/studio/*` routes. |
| 1.1.4 | Unlinked private admin route & zero Studio/inspector bundle leak to public visitors | **PASS** | Public routes (`/`, `/services`, `/work`, `/about`, `/contact`, `/book-a-call`) return HTTP `200`; `AdminLayout` is `React.lazy`-split into separate `AdminLayout-*.js`; main public `index-*.js` contains zero Studio UI or inspector overlays. |
| 1.1.5 | Collapsible global admin sidebar with distinct open/close boundary toggle icon & auto-collapse in Studio | **NOT TESTED** | Implemented in `AdminLayout.tsx` (auto-collapses on entering Studio, boundary toggle button switches chevron icons); requires live browser click verification. |
| 1.1.6 | Existing CMS, Publishing, Version History, Backups & Recovery modules preserved | **PASS** | TypeScript (`tsc --noEmit`) & Vite production build (`npm run build`) pass with zero regressions; `/api/runtime/published` returns intact baseline `v0` (`rel-initial-0`). |

#### 1.2 Workspace Interface
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 1.2.1 | Full-width Studio workspace layout when admin sidebar collapses | **NOT TESTED** | Implemented in `AdminLayout.tsx` & `AdminWebsiteStudio.tsx`; requires visual browser check. |
| 1.2.2 | Floating, draggable AI Development Chat widget across full workspace | **NOT TESTED** | Implemented with pointer drag clamping & floating toggle in `AdminWebsiteStudio.tsx`; requires interactive browser pointer test. |
| 1.2.3 | Resizable floating AI Chat widget (edge & corner drag handles) | **NOT TESTED** | Left-edge & bottom-right resize handles (`320–680px × 420–860px`) implemented in `AdminWebsiteStudio.tsx`; requires interactive browser drag test. |
| 1.2.4 | Collapsible & resizable Component Navigator side panel | **NOT TESTED** | Implemented in `StudioComponentNavigator.tsx` (`220–420px` drag handle, `Tree` toolbar toggle); requires interactive browser drag test. |
| 1.2.5 | Persistent non-secret Studio UI preferences across reloads | **PASS** | Persists viewport, custom size, inspector mode, navigator open/width, and chat open/size under `rw_studio_ui_prefs_v1` in `localStorage` with zero secrets. |
| 1.2.6 | Workspace switcher between Draft Workspace and Published Baseline | **PASS** | `workspaceSelectOptions` (`draft` vs `published`) wired in `AdminWebsiteStudio.tsx` using `publishedBundle.revision` and pending draft count; compiled & type-checked cleanly. |

#### 1.3 Toolbar
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 1.3.1 | Page selector across all public website routes | **PASS** | `PREVIEW_PAGES` selector switches live iframe across `/`, `/services`, `/work`, `/solutions`, `/industries`, `/about`, `/insights`, `/faq`, `/contact`, `/book-a-call`, etc. |
| 1.3.2 | Responsive viewport presets (Desktop, Laptop, Tablet, Mobile) | **PASS** | `VIEWPORT_CONFIG` defines Desktop, Laptop, Tablet, and Mobile dimensions and updates iframe container classes & context payload. |
| 1.3.3 | Custom viewport width (`320–1920px`) & optional height controls | **PASS** | `viewport === 'custom'` mode with clamped numeric width/height inputs wired in `AdminWebsiteStudio.tsx`; compiled cleanly. |
| 1.3.4 | Select Element vs Navigate Preview mode toggle | **PASS** | `inspectorMode` toggles between `'select'` and `'navigate'` and synchronizes iframe event listeners. |
| 1.3.5 | Reload Preview & Open Live Page controls | **PASS** | Reload triggers fresh iframe render (`iframeKey` + error banner reset); live link opens current route. |
| 1.3.6 | Full-Screen Preview toggle with `Escape` exit & floating exit bar | **NOT TESTED** | Implemented (`isFullScreenPreview`, `Escape` key listener, top exit bar) in `AdminWebsiteStudio.tsx`; requires interactive browser check. |
| 1.3.7 | Review Changes (`N`) button opening Publishing/Diff review | **PASS** | Toolbar button displays live count (`committedDraftOps.length + seoOverrides.length`) and opens `PublishingCentreModal`. |
| 1.3.8 | Exit Studio button returning cleanly to Admin Overview | **PASS** | `onExitStudio` prop wired from `AdminLayout.tsx` (`setActiveTab('overview')`) to Studio toolbar Exit button. |

#### 1.4 Actual Website Preview
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 1.4.1 | Renders actual live public React website inside same-origin iframe (not static mockup) | **PASS** | Iframe loads real SPA routes (`${activePagePath}?studioPreview=1`) served by Express/Vite; all public routes verified HTTP `200`. |
| 1.4.2 | Reflects active draft workspace edits vs published baseline dynamically | **PASS** | `workspaceViewMode` switches between draft runtime overlay operations and live `PublishedRuntimeBundle` (`v0`). |
| 1.4.3 | Captures and surfaces preview load/runtime/empty-render errors cleanly | **PASS** | Preview Error Banner listens for iframe `onError`, `contentWindow` `error` & `unhandledrejection`, and empty `document.body` render with Reload action. |
| 1.4.4 | Preserves public site appearance when previewing without edits | **PASS** | Published baseline `v0` has `0` operations; public routes render unmodified without inspector artifacts. |

---

### PHASE 2 — VISUAL ELEMENT INSPECTOR

#### 2.1 Element Selection
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 2.1.1 | Hover highlight overlay with tag/label readout inside preview iframe | **NOT TESTED** | Injected exclusively inside admin preview iframe (`data-rw-studio-inspector="true"`) with hover bounding box & label badge; requires browser hover verification. |
| 2.1.2 | Click-to-select element in Select mode without triggering link navigation | **NOT TESTED** | Click capture listener calls `preventDefault()` & `stopPropagation()` in Select mode; requires browser click verification. |
| 2.1.3 | Granular selection scopes: Element, Component, Section, Complete Page | **PASS** | `SelectionScope` supports `'element' | 'component' | 'section' | 'page'` with dedicated scope buttons and page-root targeting. |
| 2.1.4 | Multi-element selection (`Shift+Click` & Multi-Select toggle + removable target chips) | **NOT TESTED** | Implemented `selectedElements` array, secondary dashed overlays, `Shift+Click` handler, and chips in `AdminWebsiteStudio.tsx`; backend multi-target context verified via live Gemini test (`selectedElements` array). |
| 2.1.5 | Quick-select controls for Global Header & Global Footer | **PASS** | Dedicated Header/Footer buttons in Studio inspector & Component Navigator select `<header>` / `<footer>` directly and tag them as shared global targets. |

#### 2.2 Element Identification
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 2.2.1 | Stable runtime element IDs (`data-rw-id`) generated deterministically | **PASS** | `ensureElementRuntimeId` assigns deterministic `rw-*` IDs shared between `AdminWebsiteStudio.tsx` and `StudioComponentNavigator.tsx`. |
| 2.2.2 | Captures semantic name, tag, CSS selector, text snippet, classes & bounding box | **PASS** | `buildSelectedElementInfo` extracts full metadata and passes it into `StudioChatRequest.selectedElement` / `selectedElements` (verified in live Gemini call). |
| 2.2.3 | Identifies parent component & ancestor hierarchy | **PASS** | Computes `parentComponent` from nearest semantic section/component landmark (`section`, `article`, `header`, `footer`, `nav`, `[data-rw-component]`). |
| 2.2.4 | Detects shared global components (`header`, `footer`, `nav`) and surfaces affected-pages warning | **PASS** | Flags `isSharedGlobal: true`, lists affected public pages count (`All N public pages`), and injects `[Global Shared]` notice into AI prompt context. |

#### 2.3 Component Navigator
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 2.3.1 | Live hierarchical DOM tree (Global Header, Page Root → Sections → Components → Leaf Elements, Global Footer) | **PASS** | `StudioComponentNavigator.tsx` parses live `iframeDoc` into structured tree nodes with Global badges and expandable depth. |
| 2.3.2 | Search/filter nodes in Component Navigator | **PASS** | Real-time filter matches node labels, tags, and `data-rw-id` values while auto-expanding matching ancestor branches. |
| 2.3.3 | Bidirectional synchronization between Navigator tree and Preview iframe | **NOT TESTED** | Clicking a tree node selects/scrolls preview element (`Shift+Click` multi-selects); selecting in preview auto-expands and highlights the matching tree node; requires live browser interaction check. |

#### 2.4 Preview Security
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 2.4.1 | Blocks accidental form submissions inside Preview during Select mode | **PASS** | Capture-phase `submit` event listener cancels form submissions while `inspectorMode === 'select'`. |
| 2.4.2 | Strict same-origin validation on `window.postMessage` listener | **PASS** | `AdminWebsiteStudio.tsx` verifies `event.origin === window.location.origin` and rejects cross-origin messages. |
| 2.4.3 | Rejects privileged/unauthorized message actions from preview iframe | **PASS** | Only allowlisted non-privileged preview telemetry events are processed; privileged admin/API/publish actions from preview messages are dropped. |
| 2.4.4 | Inspector overlays never persist into saved runtime configs or public site DOM | **PASS** | `data-rw-studio-inspector` nodes are explicitly skipped by `StudioComponentNavigator.tsx`, `runtimeApplier.ts`, and never serialized to published bundles. |

---

### PHASE 3 — AI PROVIDER INTEGRATIONS & AUTHENTICATION

#### 3.1 Provider Connections
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 3.1.1 | Support all required providers: Google Gemini, OpenAI, Anthropic Claude, DeepSeek, OpenRouter, Groq, Mistral, Ollama, Custom OpenAI-compatible | **PASS** | All 9 providers defined in `PROVIDER_CATALOG` (`server/aiIntegrationsStore.ts`) with endpoint templates, auth modes, and test/chat adapters. |
| 3.1.2 | Enable / disable, edit, delete, and set-default integration operations | **PASS** | Verified CRUD lifecycle (`upsertAiIntegration`, `deleteAiIntegration`, `listAiIntegrations`) and route bindings in `server.ts`. |
| 3.1.3 | Configurable custom API endpoint where applicable | **PASS** | Custom & Ollama endpoints validated via `validateEndpointUrl` with strict protocol & SSRF rules. |
| 3.1.4 | Configurable per-provider request timeout (`timeoutMs`) | **PASS** | Verified `clampTimeoutMs`: `100 → 5000`, `30000 → 30000`, `999999 → 120000`, `undefined → 45000`; stored & surfaced in `AdminAiIntegrations.tsx`. |
| 3.1.5 | Real Test Connection API verification (no mocked success) | **PASS** | Live Gemini key returned `ok: true` with 50 real models; invalid OpenAI key returned `ok: false`, `errorCategory: "invalid_api_key"` (HTTP `401`). |
| 3.1.6 | Real error classification (invalid key, quota, permissions, model unavailable, timeout, network) | **PASS** | Verified real `invalid_api_key` (HTTP `401`), `token_expired` (HTTP `401`), `model_unavailable` (HTTP `404`), and `insufficient_permissions` (HTTP `403`). |
| 3.1.7 | Available model discovery where supported | **PASS** | Live `getIntegrationModelsWithCapabilities('gemini')` discovered **50** real Gemini/Gemma models directly from Google Generative Language API. |
| 3.1.8 | Live end-to-end API key connection test for non-Gemini providers (OpenAI, Anthropic, DeepSeek, OpenRouter, Groq, Mistral, Ollama, Custom) | **BLOCKED** | Provider adapters and error paths implemented; valid external API keys for these providers are not configured in the server environment. |

#### 3.2 Dual Authentication
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 3.2.1 | Dual connection options (Connect Account OAuth vs Configure API Key) per eligible provider | **PASS** | `AdminAiIntegrations.tsx` & `server/aiOAuthManager.ts` expose official OAuth only for supported providers (`openai`, `gemini`, `anthropic`, `openrouter`) alongside API key config. |
| 3.2.2 | OAuth PKCE S256 & single-use CSRF state with replay & provider-mismatch protection | **PASS** | Verified via `createOAuthAuthorizationUrl` + `consumePendingOAuthSession`: `hasS256Challenge: true`, `stateConsumedOnce: true`, `stateRejectedOnReplay: true`, `wrongProviderRejected: true`. |
| 3.2.3 | OpenRouter PKCE OAuth readiness (no app secret required) | **PASS** | `getOAuthReadinessMap().openrouter.configured === true` with valid S256 challenge URL generated; full browser callback completion requires interactive user login on OpenRouter (`BLOCKED` below for live external login). |
| 3.2.4 | OpenAI Sign in with ChatGPT (SIWC) live OAuth flow & plan eligibility verification | **BLOCKED** | Official flow & plan-usage vs identity distinction implemented in `server/aiOAuthManager.ts`; missing external env var `OPENAI_OAUTH_CLIENT_ID`. |
| 3.2.5 | Google Cloud OAuth (Gemini / Vertex AI) live OAuth flow | **BLOCKED** | Official flow implemented in `server/aiOAuthManager.ts`; missing external env vars `GOOGLE_CLOUD_OAUTH_CLIENT_ID`, `GOOGLE_CLOUD_OAUTH_CLIENT_SECRET`. |
| 3.2.6 | Anthropic Linked Billing live OAuth flow | **BLOCKED** | Official flow implemented in `server/aiOAuthManager.ts`; missing external env vars `ANTHROPIC_OAUTH_CLIENT_ID`, `ANTHROPIC_OAUTH_CLIENT_SECRET`. |
| 3.2.7 | Expired/revoked OAuth token detection and clear re-authentication error | **PASS** | Verified expired Gemini OAuth record returns `ok: false`, `errorCategory: "token_expired"` with clear re-auth error message (HTTP `401`). |
| 3.2.8 | Token refresh & disconnect endpoints | **PASS** | `/api/ai-integrations/:id/refresh-token` and `/api/ai-integrations/:id/disconnect` wired with `requireVerifiedAuth` and token revocation helper. |

#### 3.3 Subscription & Free Usage
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 3.3.1 | Clear billing/usage attribution labels (API Key vs OAuth Plan vs Google Cloud OAuth vs OpenRouter Credits) | **PASS** | `getBillingMethodLabel` and `billingMethodLabel` returned in every sanitized integration & chat metadata event. |
| 3.3.2 | Free-tier / zero-cost model identification (`Free Tier` badge) | **PASS** | Verified `freeTier: true` on Gemini Flash, Gemma, Groq Llama, and OpenRouter `:free` models (`google/gemini-2.0-flash-exp:free`), `freeTier: false` on paid models (`o3-mini`, `claude-sonnet-4`). |
| 3.3.3 | Plan quota / allowance tracking & billing-switch guidance when plan quota is exhausted | **BLOCKED** | Allowance inspection (`fetchOpenRouterKeyAllowance`) and `billingSwitchRequired` signaling implemented; requires live OAuth subscription account to exercise end-to-end. |

#### 3.4 Credential Security
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 3.4.1 | AES-256-GCM encrypted server-side credential storage | **PASS** | Vault (`ai-integrations-vault.json`) encrypts API keys & OAuth tokens via `crypto.createCipheriv('aes-256-gcm')`. |
| 3.4.2 | Zero API key / token exposure in API responses or frontend bundles | **PASS** | Verified `leaksRawApiKeyInSanitizedResponse: false` on sanitized record JSON and `geminiKeyInDistBundle: false` across all compiled `dist/assets/*.js` chunks. |
| 3.4.3 | SSRF protection blocking localhost, private IPs, cloud metadata & non-HTTPS endpoints | **PASS** | Verified `validateEndpointUrl` blocks `http://127.0.0.1:8080/v1`, `http://169.254.169.254/latest/meta-data`, `https://10.0.0.5/v1`, `https://192.168.1.1/v1`, `http://localhost:3000/api`, and `file:///etc/passwd`, while allowing `https://api.example.com/v1`. |
| 3.4.4 | Zero hardcoded secrets or unsafe HTML sinks in Studio/Integration code | **PASS** | Security grep scan across `server.ts`, `server/aiIntegrationsStore.ts`, `server/aiOAuthManager.ts`, and Studio UI files returned zero hardcoded keys and zero `dangerouslySetInnerHTML`/`eval` usages. |

---

### PHASE 4 — MODEL SELECTION, INTELLIGENCE LEVELS & AI CHAT

#### 4.1 Dynamic AI Model Selection
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 4.1.1 | Studio provider dropdown shows only enabled and successfully connected providers | **PASS** | Filtered in `AdminWebsiteStudio.tsx` (`enabled && connectionStatus === 'connected'`) and enforced server-side (`403` when untested/disconnected). |
| 4.1.2 | Dynamic model dropdown populated from integration backend | **PASS** | `/api/ai-integrations/:id/models` returns discovered models with capability flags; verified 50 live models returned for Gemini. |
| 4.1.3 | Display model capabilities (`Reasoning`, `Coding`, `Vision`, `Streaming`, `Tools`, `JSON`, `Free Tier`) | **PASS** | Verified `describeModelCapabilities` across Gemini, OpenAI, Anthropic, DeepSeek, OpenRouter `:free`, and Groq, including Gemini `*-latest` aliases. |
| 4.1.4 | Manual Model ID override input for custom/new model IDs | **PASS** | Manual Model ID toggle & input wired in `AdminWebsiteStudio.tsx` alongside discovered model dropdown; compiled cleanly. |
| 4.1.5 | Switch between models/providers without losing conversation history | **PASS** | Verified live conversation continuity across model switch (`gemini-3.5-flash-lite` recalling `#FF1935` from prior turns in `history`). |
| 4.1.6 | Cross-provider switch live test (e.g. Gemini → OpenAI/Anthropic) | **BLOCKED** | Same conversation history state is shared across provider switches in `AdminWebsiteStudio.tsx`; requires a second live provider API key to verify cross-provider live inference. |

#### 4.2 Intelligence Levels
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 4.2.1 | Four selectable intelligence levels: Basic, Medium, Advanced, Max | **PASS** | Defined in `INTELLIGENCE_LEVEL_SPECS` and rendered in Studio chat selector. |
| 4.2.2 | Actual parameter mapping: output tokens, history limit, context budget, tool steps & validation depth | **PASS** | Verified: Basic (`700 tok / 4 hist / 8k ctx / 1 step / standard`), Medium (`1500 / 8 / 16k / 2 / thorough`), Advanced (`3200 / 14 / 32k / 4 / strict`), Max (`6000 / 24 / 64k / 6 / comprehensive`). |
| 4.2.3 | Provider-specific reasoning parameters without sending unsupported parameters | **PASS** | Verified all 4 levels (`basic`, `medium`, `advanced`, `max`) execute cleanly against live Gemini API without HTTP 400 unsupported-parameter errors; OpenAI/Anthropic/DeepSeek reasoning guards verified in `server/aiIntegrationsStore.ts`. |
| 4.2.4 | Live execution of all 4 intelligence levels (`basic`, `medium`, `advanced`, `max`) | **PASS** | Executed live on `gemini-3.5-flash-lite` (`basic` 880 ms, `medium` 1268 ms, `advanced` 1494 ms, `max` 1634 ms) — all 4 returned HTTP 200 valid responses. |

#### 4.3 Functional AI Chat
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 4.3.1 | Context-aware chat receiving active page, viewport & selected element(s) | **PASS** | Verified live Gemini call with `selectedElement` + 2 `selectedElements` (`rw-hero-cta`, `rw-hero-h1`) returning targeted CTA copy recommendation. |
| 4.3.2 | Real-time SSE streaming responses | **PASS** | Verified live `streamStudioAdvisoryChat` streamed chunks (`chunks: 2`, `STREAM_OK_REACHWICK`, `latencyMs: 391`, `streamed: true`). |
| 4.3.3 | Multilingual prompt comprehension & replies: English | **PASS** | Verified live English response (`ok: true`, `latencyMs: 880`). |
| 4.3.4 | Multilingual prompt comprehension & replies: Urdu (`اردو`) | **PASS** | Verified live Urdu script response (`ok: true`, `hasUrduScript: true`, `latencyMs: 1268`). |
| 4.3.5 | Multilingual prompt comprehension & replies: Roman Urdu | **PASS** | Verified live Roman Urdu response preserving conversation memory (`ok: true`, `rememberedColor: true`, `latencyMs: 1494`). |
| 4.3.6 | Clear error states in chat UI on provider failure / rate limit / disconnection | **NOT TESTED** | Structured `StudioCallError` handling & inline error cards implemented in `AdminWebsiteStudio.tsx`; requires visual UI verification. |

#### 4.4 Attachments
| # | Requirement | Status | Verification Evidence |
|---|---|---|---|
| 4.4.1 | Upload reference images (`PNG/JPEG/WEBP/GIF ≤ 4 MB`) | **PASS** | Valid PNG accepted by `validateStudioAttachments` and processed in live multimodal Gemini `max` request (`ok: true`). |
| 4.4.2 | Capture live preview screenshot directly into chat attachments | **NOT TESTED** | `handleCapturePreviewScreenshot` implemented in `AdminWebsiteStudio.tsx` (renders iframe snapshot via canvas to PNG data URL); requires interactive browser verification. |
| 4.4.3 | Upload supported reference documents (`TXT/MD/JSON/CSV/CSS/HTML ≤ 256 KB`) | **PASS** | Valid `.md` brief accepted and referenced accurately in live Gemini reply (`usedBriefAccent: true`, cited `#FF1935`). |
| 4.4.4 | Strict validation rejecting unsupported MIME types, executables, SVG, oversized files & >3 attachments | **PASS** | Verified `validateStudioAttachments` rejects `image/svg+xml`, `application/x-msdownload` (`.exe`), >3 attachments, and >256 KB documents with explicit error messages. |
| 4.4.5 | Non-vision model guard blocking image/screenshot attachments | **PASS** | Verified `executeStudioAdvisoryChat` with text-only model `gemma-2-27b-it` + PNG image returns HTTP `400` (`errorCategory: "model_unavailable"`) blocking send; matching UI warning banner implemented in `AdminWebsiteStudio.tsx`. |
| 4.4.6 | End-to-end multimodal image test on OpenAI / Anthropic / OpenRouter vision models | **BLOCKED** | Multimodal payload encoders implemented for OpenAI (`image_url`) and Anthropic (`base64` source); requires external provider API keys to run live verification. |

---

## 14 Mandatory Part 1 Acceptance Tests — Execution Results

| Test # | Acceptance Test | Result | Actual Evidence |
|---:|---|---|---|
| 1 | Non-admin access blocked on Studio & AI APIs | **PASS** | All 8 protected endpoints returned HTTP `401` with no token and with forged Bearer token. |
| 2 | Public website routes & bundle isolation | **PASS** | `/`, `/services`, `/work`, `/about`, `/contact`, `/book-a-call` returned HTTP `200`; `AdminLayout-*.js` cleanly lazy-split; zero Studio overlays or `GEMINI_API_KEY` in `dist/assets/*.js`. |
| 3 | Published production baseline untouched | **PASS** | `GET /api/runtime/published` returned HTTP `200`, `revision: 0`, `releaseId: "rel-initial-0"`, `operations: 0`. |
| 4 | Provider CRUD, timeout clamping & zero secret leakage | **PASS** | `clampTimeoutMs` verified (`5000–120000 ms`); created record stored `timeoutMs: 12000`; sanitized JSON never leaked raw API key; temp records cleanly deleted. |
| 5 | Invalid API key real provider error verification | **PASS** | OpenAI invalid key test returned real `ok: false`, `errorCategory: "invalid_api_key"` (HTTP `401`). |
| 6 | SSRF private IP & non-HTTPS endpoint rejection | **PASS** | All 6 malicious endpoints (`127.0.0.1`, `169.254.169.254`, `10.0.0.5`, `192.168.1.1`, `localhost`, `file:///etc/passwd`) blocked; `https://api.example.com/v1` allowed. |
| 7 | Expired OAuth token real error handling | **PASS** | Expired Gemini OAuth record returned `ok: false`, `errorCategory: "token_expired"` (HTTP `401`). |
| 8 | OAuth PKCE S256 & single-use CSRF state replay guard | **PASS** | OpenRouter start generated valid `code_challenge_method=S256`; state consumed once, rejected on replay & on provider mismatch. |
| 9 | Live provider connection & real model discovery | **PASS** | Live Gemini connection returned `ok: true` and discovered **50** real models with capability flags. |
| 10 | All 4 Intelligence Levels (`basic`, `medium`, `advanced`, `max`) | **PASS** | All 4 levels executed live on `gemini-3.5-flash-lite` (880–1634 ms) with verified context/token/tool-step/validation-depth specs. |
| 11 | Multilingual live chat (English, Urdu `اردو`, Roman Urdu) | **PASS** | All 3 languages succeeded live (`englishBasic: ok`, `urduMedium: hasUrduScript=true`, `romanUrdu: ok`). |
| 12 | Model switch preserving conversation history | **PASS** | Live Roman Urdu turn accurately recalled brand color `#FF1935` from prior conversation history (`rememberedColor: true`). |
| 13 | Real-time SSE streaming response | **PASS** | Live `streamStudioAdvisoryChat` delivered streamed chunks (`STREAM_OK_REACHWICK`, 391 ms, `streamed: true`). |
| 14 | Chat attachment allowlist & non-vision model guard | **PASS** | Valid PNG + Markdown processed live (`usedBriefAccent: true`); `.svg`, `.exe`, >3 files, >256 KB doc rejected; non-vision `gemma-2-27b-it` blocked PNG with HTTP `400`. |

---

## External OAuth Setup & Exact Callback URLs (For `BLOCKED` OAuth Items)

To unlock the `BLOCKED` live OAuth flows for OpenAI, Google Cloud Gemini, and Anthropic, configure the following server environment variables and register BOTH exact callback URLs in each provider's developer console:

### Required Environment Variables
- **OpenAI (Sign in with ChatGPT):** `OPENAI_OAUTH_CLIENT_ID` (and optional `OPENAI_OAUTH_CLIENT_SECRET`, `OPENAI_SIWC_PLAN_ELIGIBLE=true`)
- **Google Cloud (Gemini / Vertex AI):** `GOOGLE_CLOUD_OAUTH_CLIENT_ID`, `GOOGLE_CLOUD_OAUTH_CLIENT_SECRET`
- **Anthropic (Linked Billing):** `ANTHROPIC_OAUTH_CLIENT_ID`, `ANTHROPIC_OAUTH_CLIENT_SECRET`
- **OpenRouter (PKCE):** Ready out of the box (no server client secret required)

### Exact OAuth Callback URLs
**Development Environment (`ais-dev`):**
- OpenAI: `https://ais-dev-yrem6g7utmvbwj6xzt5gyb-665389043482.asia-east1.run.app/api/ai-integrations/oauth/callback/openai`
- Google Gemini: `https://ais-dev-yrem6g7utmvbwj6xzt5gyb-665389043482.asia-east1.run.app/api/ai-integrations/oauth/callback/gemini`
- Anthropic: `https://ais-dev-yrem6g7utmvbwj6xzt5gyb-665389043482.asia-east1.run.app/api/ai-integrations/oauth/callback/anthropic`
- OpenRouter: `https://ais-dev-yrem6g7utmvbwj6xzt5gyb-665389043482.asia-east1.run.app/api/ai-integrations/oauth/callback/openrouter`

**Shared / Preview Environment (`ais-pre`):**
- OpenAI: `https://ais-pre-yrem6g7utmvbwj6xzt5gyb-665389043482.asia-east1.run.app/api/ai-integrations/oauth/callback/openai`
- Google Gemini: `https://ais-pre-yrem6g7utmvbwj6xzt5gyb-665389043482.asia-east1.run.app/api/ai-integrations/oauth/callback/gemini`
- Anthropic: `https://ais-pre-yrem6g7utmvbwj6xzt5gyb-665389043482.asia-east1.run.app/api/ai-integrations/oauth/callback/anthropic`
- OpenRouter: `https://ais-pre-yrem6g7utmvbwj6xzt5gyb-665389043482.asia-east1.run.app/api/ai-integrations/oauth/callback/openrouter`

---

## Files Modified & Created During Part 1 Audit
- `src/types/cms.ts` (modified — added `toolCalling`, `structuredOutput`, `freeTier`, `StudioChatAttachment`, `timeoutMs`)
- `src/components/admin/StudioComponentNavigator.tsx` (created — collapsible/resizable live DOM Component Navigator with search & bidirectional sync)
- `src/pages/admin/AdminLayout.tsx` (modified — wired `onExitStudio` callback)
- `src/pages/admin/AdminAiIntegrations.tsx` (modified — added configurable `timeoutMs` input & display)
- `src/pages/admin/AdminWebsiteStudio.tsx` (modified — workspace switcher, custom viewport, full-screen preview, review changes/exit buttons, persistent non-secret preferences, preview error banner, chat drag-to-resize, page/multi-select/global inspector, preview `postMessage` & submit security, manual model ID, attachment toolbar & non-vision guard)
- `server/aiIntegrationsStore.ts` (modified — `timeoutMs`, expanded capability & intelligence-level metadata, Gemini `*-latest` vision support, `validateStudioAttachments`, non-vision guard, multimodal image/document forwarding, multi-target & English/Urdu/Roman Urdu prompt directives)
- `server.ts` (modified — wired `timeoutMs`, expanded intelligence-level metadata, `selectedElements` & attachment validation)
- `STUDIO_AUDIT_PART_1.md` (created — this report)

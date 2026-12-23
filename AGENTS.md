# FAPMEN Architecture & Agent Map

Cross-platform monorepo for **FAPMEN** — multi-platform messaging, AI-assisted warmup, voice/video-circle media rotation, and role-partitioned operator workflows.

> **Root static frontend preservation**: Existing root files (`index.html`, `assets/`, `styles/`, `scripts/`, `README.md`, `.nojekyll`, `404.html`, `.gitignore`) are a standalone GitHub Pages static demo and **must remain untouched** unless explicitly requested.

## 1. Monorepo Layout

| Path | Purpose |
| :--- | :--- |
| `packages/shared` | `@fapmen/shared` — zero-dependency TypeScript domain models, platform registry, WebSocket event union types, declarative AI tool schemas (`AI_TOOLS`), and runtime validators. |
| `apps/client` | Frontend web client UI consuming `@fapmen/shared` (accounts & official connection wizard, chats & warmup, neural chat with AI workers, traffic, media library, and role-scoped settings). |

## 2. Supported Platforms (9)

| `id` (`PlatformId`) | Display Name | `kind` (`PlatformKind`) | `authMethod` | Accent Hex (`hex`) |
| :--- | :--- | :--- | :--- | :--- |
| `telegram` | Telegram | `messenger` | `bot_or_mtproto` | `#56ccf2` |
| `whatsapp` | WhatsApp | `messenger` | `qr_or_cloud` | `#4be8b8` |
| `onlyfans` | OnlyFans | `social` | `cookie_session` | `#38bdf8` |
| `tiktok` | TikTok | `social` | `oauth` | `#ff4d8d` |
| `instagram` | Instagram | `social` | `oauth` | `#ff756b` |
| `threads` | Threads | `social` | `oauth` | `#d4c6eb` |
| `x` | X (Twitter) | `social` | `oauth` | `#a864e8` |
| `reddit` | Reddit | `social` | `oauth` | `#ff844b` |
| `snapchat` | Snapchat | `social` | `oauth` | `#ffbe55` |

## 3. Account Connection Lifecycle States

`ConnectionState`:

1. `disconnected` — No active session or credentials; adapter idle.
2. `authorizing` — OAuth flow, QR scan, MTProto code, or cookie validation in progress.
3. `challenge_required` — Platform requested 2FA, OTP, email confirmation, or manual human challenge resolution (never auto-bypassed).
4. `connected` — Session active; inbound/outbound messaging and health metrics enabled.
5. `rate_limited` — Upstream throttle or anti-ban cooldown active; outbound queue paused until `retryAfterMs` / reset window.
6. `error` — Terminal or recoverable adapter fault requiring credential refresh or operator intervention.

## 4. Data Distribution & Security Rules

- **Event Deduplication**: Every `InboundPlatformEvent` carries `(platform, accountId, externalEventId)`. Ingestion MUST deduplicate idempotently on this composite key before updating contacts, AI drafts, or metrics.
- **Cross-Platform Stitching**: Contacts may hold `CrossPlatformLink[]` (`{ platform, handle, verified? }`) to stitch identity across platforms (e.g., `tiktok` -> `telegram` -> `onlyfans`) while preserving per-account `linkedAccountId` ownership and funnel attribution.
- **AI Warmup States**: Contacts track `WarmupStatus`:
  - `ok` (`прогрев`) — Active healthy warmup conversation.
  - `good` (`готов`) — High intent / ready for conversion or exclusive offer.
  - `bad` (`плохо`) — Cold, stalled (>48h silence), or negative signal; triggers follow-up review or pause.
  - Contacts with `aiPaused: true` MUST NOT receive autonomous AI replies.
- **Anti-Repeat Media Rotation**: `MediaItem` entries (`voice` / `circle`) belong to a `MediaCategory` and optional `variationGroup` with `antiRepeat: true`. When dispatching media to a `Contact`, exclude any `mediaId` already present in `contact.sentMediaHistory` before selecting a candidate.
- **Owner vs Operator Strict Data Partitioning**:
  - `owner`: Full visibility across all accounts, contacts, traffic analytics, webhook/API keys, and role assignments.
  - `operator`: Strictly scoped to `UserSession.assignedAccountIds`. Queries, WebSocket broadcasts, AI tool calls (`list_contacts`, `send_chat_reply`, `set_contact_warmup`), and pulse events MUST filter out any `Account`, `Contact`, or metric tied to unassigned accounts at the backend boundary — never rely solely on client filtering.

## 5. Build & Test Commands

Run from repository root (`c:\Users\User\OneDrive\Рабочий стол\Fapmen`):

```powershell
# Run all workspace tests
npm test

# Build all workspaces
npm run build

# Run shared package tests directly (Node 22+)
npm test --workspace=@fapmen/shared
```

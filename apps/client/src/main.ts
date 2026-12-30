import './styles/tokens.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/mobile.css';

import {
  PLATFORMS,
  PLATFORM_IDS,
  ROLE_LABELS,
  getAllowedTabsForRole,
  getCapabilitiesForRole,
  type Account,
  type AiOperatorMode,
  type AiWorkerProfile,
  type AuthMethod,
  type ClientTabId,
  type ConnectionState,
  type Contact,
  type MediaType,
  type PlatformId,
  type PostCampaignItem,
  type TeamRole,
  type WarmupStatus,
} from '@fapmen/shared';
import {
  FapmenSyncClient,
  applyRolePartition,
  type ClientSnapshotState,
  type HealthCheckResult,
  type OAuthAppStatusEntry,
} from './api/sync-client.ts';
import {
  closeAppWindow,
  closeWebLinkSession,
  confirmWebLinkWebSession,
  getPlatformContext,
  inspectWebLinkSession,
  loadSecureToken,
  minimizeAppWindow,
  notifyNative,
  openAccountWebLink,
  openMessengerDeepLink,
  openOfficialUrl,
  openWebLinkSession,
  saveSecureToken,
  toggleMaximizeAppWindow,
  type WebLinkCapturedCreds,
} from './platform/bridge.ts';
import {
  acquireStudioMediaStream,
  buildRecorderFileName,
  chooseRecorderMimeType,
  deleteRecordedBlob,
  describeMediaCaptureError,
  enumerateMediaDevicesList,
  formatMediaDuration,
  getSupportedRecorderMimeType,
  loadRecordedBlobUrl,
  saveRecordedBlob,
  type MediaDeviceOption,
} from './platform/media-studio.ts';

type AppTab = ClientTabId;

const TAB_META: Array<{ id: AppTab; label: string; mobileLabel: string }> = [
  { id: 'tech-panel', label: 'Админ', mobileLabel: 'Админ' },
  { id: 'worker-gl', label: 'Воркер гл', mobileLabel: 'Ворк.гл' },
  { id: 'girls', label: 'Девушки', mobileLabel: 'Девушки' },
  { id: 'admin-workers', label: 'Воркер', mobileLabel: 'Воркер' },
  { id: 'profile', label: 'Профиль', mobileLabel: 'Профиль' },
  { id: 'chat', label: 'Общение', mobileLabel: 'Общение' },
  { id: 'ai-chat', label: 'Нейросеть', mobileLabel: 'ИИ' },
  { id: 'media', label: 'База', mobileLabel: 'База' },
  { id: 'posts', label: 'Посты и реклама', mobileLabel: 'Посты' },
  { id: 'traffic', label: 'Трафик', mobileLabel: 'Трафик' },
  { id: 'contact-admin', label: 'Связь с админом', mobileLabel: 'Связь' },
  { id: 'settings', label: 'Настройки', mobileLabel: 'Настр.' },
];

const CONNECTION_STATE_LABELS: Record<ConnectionState, { label: string; desc: string }> = {
  disconnected: { label: 'Отключён', desc: 'Сессия не активна' },
  authorizing: { label: 'Авторизация', desc: 'Проверка учётных данных' },
  challenge_required: { label: 'Нужен 2FA / QR', desc: 'Требуется ручное подтверждение' },
  connected: { label: 'Подключён', desc: 'Сессия активна' },
  rate_limited: { label: 'Лимит / Пауза', desc: 'Активен anti-ban cooldown' },
  error: { label: 'Ошибка', desc: 'Требуется обновление сессии' },
};

const WARMUP_META: Record<WarmupStatus, { label: string; className: string }> = {
  ok: { label: 'прогрев', className: 'is-warmup' },
  good: { label: 'готов', className: 'is-ready' },
  bad: { label: 'плохо', className: 'is-bad' },
};

const ICONS: Record<string, string> = {
  'tech-panel': `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 19 6 19 14 12 22 5 14 5 6 12 2"/><circle cx="12" cy="11" r="2.5"/></svg>`,
  'worker-gl': `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><circle cx="12" cy="12" r="4"/></svg>`,
  girls: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>`,
  'admin-workers': `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="M9 12l2 2 4-4"/></svg>`,
  posts: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10"/><path d="M7 13h6"/><path d="M7 17h4"/></svg>`,
  profile: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M5 20a7 7 0 0 1 14 0"/><circle cx="12" cy="12" r="10" stroke-opacity="0.28"/></svg>`,
  chat: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/></svg>`,
  'ai-chat': `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a4 4 0 0 1 4 4v1a3 3 0 0 1 2 5.24V15a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4v-1.76A3 3 0 0 1 8 8V7a4 4 0 0 1 4-4Z"/><path d="M9 11h.01"/><path d="M15 11h.01"/><path d="M9.5 15a3.5 3.5 0 0 0 5 0"/></svg>`,
  traffic: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 5-6"/><circle cx="20" cy="7" r="1.5" fill="currentColor"/></svg>`,
  media: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`,
  'contact-admin': `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3"/></svg>`,
  phone: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z"/></svg>`,
  users: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  settings: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>`,
  apps: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>`,
  chevronLeft: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
  chevronDown: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>`,
  plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  shield: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/></svg>`,
  bell: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>`,
  reset: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`,
  external: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>`,
  expand: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="M9 21H3v-6"/><path d="m3 21 7-7"/></svg>`,
  link: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`,
  repeat: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/></svg>`,
  key: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
  play: `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
  pause: `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>`,
  stop: `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>`,
  mic: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>`,
  video: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>`,
  download: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`,
  trash: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
};

const PLATFORM_ICONS: Record<PlatformId, string> = {
  telegram: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="m21.5 3.5-19 7.2 6.6 2.5 2.4 7.1 3.5-4.3 4.8 3.6 1.7-16.1Z"/><path d="M9.1 13.2 21.5 3.5"/></svg>`,
  whatsapp: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21Z"/><path d="M9.5 9.2c.2-.5.6-.6 1-.3l1 1c.3.3.3.7 0 1l-.4.4c.7 1.2 1.6 2.1 2.8 2.8l.4-.4c.3-.3.7-.3 1 0l1 1c.3.4.2.8-.3 1-.9.4-2.1.2-3.4-.5-1.9-1.1-3.5-2.7-4.6-4.6-.7-1.3-.9-2.5-.5-3.4Z"/></svg>`,
  onlyfans: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.5" cy="12" r="6.5"/><circle cx="10.5" cy="12" r="2.3"/><path d="M16 7.5h4.5l-1.5 4h-2.2"/></svg>`,
  tiktok: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5"/></svg>`,
  instagram: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`,
  threads: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 10.5c-.6-4-3.5-6.5-7.4-6.5-4.4 0-7.6 3.3-7.6 8s3.2 8 7.8 8c3.1 0 5.4-1.2 6.8-3.4"/><path d="M15.8 11.4c-.2-2-1.5-3.2-3.6-3.2-1.8 0-3.2 1-3.5 2.5"/><path d="M16 12.2c0 2.7-1.6 4.2-3.9 4.2-1.8 0-3.1-1-3.1-2.5 0-1.6 1.4-2.6 3.5-2.6 1.4 0 2.6.4 3.5 1.1 1.4 1.1 2.2 2.4 2.2 4.1"/></svg>`,
  x: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l16 16"/><path d="M20 4 4 20"/></svg>`,
  reddit: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13.5" r="6.5"/><path d="M12 7V4l3.5-1"/><circle cx="17" cy="3" r="1.2"/><circle cx="9.5" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="14.5" cy="13" r="1" fill="currentColor" stroke="none"/><path d="M9.5 16.5c1.5 1 3.5 1 5 0"/><circle cx="5" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>`,
  snapchat: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c-3 0-5 2.1-5 5.2v2.4c-.9.3-1.7.8-1.7 1.4s.9.9 1.7 1c-.2 1.8-1.4 3.2-3 4 1.2.9 2.9 1 4.2 1.5.9.4 1.9 1.5 3.8 1.5s2.9-1.1 3.8-1.5c1.3-.5 3-.6 4.2-1.5-1.6-.8-2.8-2.2-3-4 .8-.1 1.7-.4 1.7-1s-.8-1.1-1.7-1.4V8.2C17 5.1 15 3 12 3Z"/></svg>`,
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface UiState {
  activeTab: AppTab;
  sidebarCollapsed: boolean;
  messengersOpen: boolean;
  pulseOpen: boolean;
  roleMenuOpen: boolean;
  platformFilter: PlatformId;
  expandedAccountId: string | null;
  expandedContactId: string | null;
  chatViewMode: 'grid' | 'kanban';
  chatWarmupFilter: 'all' | WarmupStatus;
  wizardOpen: boolean;
  wizardAccountId: string | null;
  wizardPlatform: PlatformId;
  wizardWaMode: 'qr' | 'cloud';
  wizardClientId: string;
  wizardClientSecret: string;
  wizardOAuthConfigOpen: boolean;
  wizardVerifyOfficial: boolean;
  oauthApps: OAuthAppStatusEntry[];
  oauthAppsLoaded: boolean;
  wizardOAuthState: string | null;
  wizardOAuthHint: string | null;
  weblinkActiveSessionId: string | null;
  weblinkPlatform: PlatformId | null;
  weblinkAccountId: string | null;
  weblinkProfileKey: string | null;
  weblinkCurrentUrl: string | null;
  weblinkSummary: string | null;
  weblinkCanConfirmWeb: boolean;
  weblinkMatchedCookies: string[];
  weblinkPrefillName: string;
  weblinkPrefillHandle: string;
  weblinkPrefillProxy: string;
  wizardHealthResult: HealthCheckResult | null;
  wizardBusy: boolean;
  wizardError: string | null;
  contactFormOpen: boolean;
  inboundSimOpen: boolean;
  mediaFormOpen: boolean;
  mediaSimResult: { warmupStatus: WarmupStatus; reason: string; mediaTitle: string | null } | null;
  recordedPreviewUrl: string | null;
  recordedDataUrl: string | null;
  recordedMimeType: string | null;
  recordedDuration: string;
  recordedFileName: string;
  recordedType: MediaType;
  studioMode: 'voice' | 'circle' | 'file';
  isRecording: boolean;
  isRecordPaused: boolean;
  isCameraPreviewOn: boolean;
  mirrorCamera: boolean;
  cameraFacingMode: 'user' | 'environment';
  recordedElapsedMs: number;
  selectedMicId: string;
  selectedCamId: string;
  availableMics: MediaDeviceOption[];
  availableCams: MediaDeviceOption[];
  recorderStatusText: string;
  recorderStatusError: boolean;
  playingMediaId: string | null;
  lowGlow: boolean;
  savedApiToken: string;
  activeWorkerId: string | null;
  activeAiContactId: string | null;
  aiChatSending: boolean;
  aiWorkerFormOpen: boolean;
  aiEditingWorkerId: string | null;
  aiProviderOpen: boolean;
  aiProviderTestResult: string | null;
  expandedAdminManagerId: string | null;
  expandedTeamWorkerId: string | null;
  expandedTrafficWorkerId: string | null;
  trafficViewMode: 'workers' | 'ai_stability';
  adminWorkerSubtab: 'all' | 'accounts' | 'chats' | 'ai' | 'media' | 'posts' | 'workers';
  rosterShowRegularWorkers: boolean;
  teamWorkerFormOpen: boolean;
  postFormOpen: boolean;
  techSubSection: 'overview' | 'infra' | 'ai' | 'audit';
  adminFormOpen: boolean;
  sandboxWorkerId: string;
  sandboxInput: string;
  sandboxResult: {
    reply: string;
    latencyMs: number;
    estTokens: number;
    modelUsed: string;
    stopWordsHit: string[];
  } | null;
  auditRoleFilter: 'all' | TeamRole;
  operatorParamsOpen: boolean;
  backupImportOpen: boolean;
  backupExportText: string;
  tabHistory: AppTab[];
  tabHistoryIndex: number;
  quickSearchOpen: boolean;
  quickSearchQuery: string;
  adminCommChannelId: string;
  adminCommRenameOpen: boolean;
  adminCommGroupFormOpen: boolean;
  adminCommVoiceRecording: boolean;
  adminCommVoicePaused: boolean;
  adminCommVoiceElapsedMs: number;
  adminCommVoiceStatus: string;
  adminCommVoicePlaying?: boolean;
  adminCommPlayingVoiceId: string | null;
  adminCommCallElapsedSec: number;
  adminCommSearch: string;
  adminCommFolder: 'all' | 'direct' | 'groups' | 'unread';
  adminCommNewChatOpen: boolean;
  adminCommMsgSearchOpen: boolean;
  adminCommMsgSearch: string;
  adminCommReplyToId: string | null;
  adminCommEditingMsgId: string | null;
  adminCommEditingText: string;
  adminCommReactionPickerId: string | null;
  adminCommMobileView: 'list' | 'chat';
}

const localBlobPreviewUrls = new Map<string, string>();
let activeRecorder: MediaRecorder | null = null;
let activeMediaStream: MediaStream | null = null;
let activeRecordedBlob: Blob | null = null;
let activeRecordStartedAt = 0;
let activeRecordAccumulatedMs = 0;
let activeRecordTimerId: ReturnType<typeof setInterval> | null = null;
let activeAudioCtx: AudioContext | null = null;
let activeAnalyser: AnalyserNode | null = null;
let activeMeterRafId: number | null = null;
let activeAudioPlayer: HTMLAudioElement | null = null;
let adminVoiceRecorder: MediaRecorder | null = null;
let adminVoiceStream: MediaStream | null = null;
let adminVoiceStartedAt = 0;
let adminVoiceAccumulatedMs = 0;
let adminVoiceTimerId: ReturnType<typeof setInterval> | null = null;
let adminCallStream: MediaStream | null = null;
let adminCallTimerId: ReturnType<typeof setInterval> | null = null;
let oauthPollTimer: ReturnType<typeof setInterval> | null = null;
let weblinkPollTimer: ReturnType<typeof setInterval> | null = null;
let weblinkCompleting = false;

const ui: UiState = {
  activeTab: 'tech-panel',
  sidebarCollapsed: true,
  messengersOpen: typeof window !== 'undefined' ? window.innerWidth > 860 : true,
  pulseOpen: false,
  roleMenuOpen: false,
  platformFilter: 'telegram',
  expandedAccountId: null,
  expandedContactId: null,
  chatViewMode: 'grid',
  chatWarmupFilter: 'all',
  wizardOpen: false,
  wizardAccountId: null,
  wizardPlatform: 'telegram',
  wizardWaMode: 'qr',
  wizardClientId: '',
  wizardClientSecret: '',
  wizardOAuthConfigOpen: false,
  wizardVerifyOfficial: true,
  oauthApps: [],
  oauthAppsLoaded: false,
  wizardOAuthState: null,
  wizardOAuthHint: null,
  weblinkActiveSessionId: null,
  weblinkPlatform: null,
  weblinkAccountId: null,
  weblinkProfileKey: null,
  weblinkCurrentUrl: null,
  weblinkSummary: null,
  weblinkCanConfirmWeb: false,
  weblinkMatchedCookies: [],
  weblinkPrefillName: '',
  weblinkPrefillHandle: '',
  weblinkPrefillProxy: '',
  wizardHealthResult: null,
  wizardBusy: false,
  wizardError: null,
  contactFormOpen: false,
  inboundSimOpen: false,
  mediaFormOpen: false,
  mediaSimResult: null,
  recordedPreviewUrl: null,
  recordedDataUrl: null,
  recordedMimeType: null,
  recordedDuration: '0:10',
  recordedFileName: '',
  recordedType: 'voice',
  studioMode: 'voice',
  isRecording: false,
  isRecordPaused: false,
  isCameraPreviewOn: false,
  mirrorCamera: true,
  cameraFacingMode: 'user',
  recordedElapsedMs: 0,
  selectedMicId: '',
  selectedCamId: '',
  availableMics: [],
  availableCams: [],
  recorderStatusText: 'Выберите режим и нажмите «Начать запись»',
  recorderStatusError: false,
  playingMediaId: null,
  lowGlow: false,
  savedApiToken: '',
  activeWorkerId: null,
  activeAiContactId: null,
  aiChatSending: false,
  aiWorkerFormOpen: false,
  aiEditingWorkerId: null,
  aiProviderOpen: false,
  aiProviderTestResult: null,
  expandedAdminManagerId: null,
  expandedTeamWorkerId: null,
  expandedTrafficWorkerId: null,
  trafficViewMode: 'workers',
  adminWorkerSubtab: 'all',
  rosterShowRegularWorkers: false,
  teamWorkerFormOpen: false,
  postFormOpen: false,
  techSubSection: 'overview',
  adminFormOpen: false,
  sandboxWorkerId: 'wrk-vinda',
  sandboxInput: 'Привет! Расскажи немного про себя и сколько стоит VIP?',
  sandboxResult: null,
  auditRoleFilter: 'all',
  operatorParamsOpen: false,
  backupImportOpen: false,
  backupExportText: '',
  tabHistory: ['tech-panel'],
  tabHistoryIndex: 0,
  quickSearchOpen: false,
  quickSearchQuery: '',
  adminCommChannelId: 'ch-admin-direct',
  adminCommRenameOpen: false,
  adminCommGroupFormOpen: false,
  adminCommVoiceRecording: false,
  adminCommVoicePaused: false,
  adminCommVoiceElapsedMs: 0,
  adminCommVoiceStatus: '',
  adminCommPlayingVoiceId: null,
  adminCommCallElapsedSec: 0,
  adminCommSearch: '',
  adminCommFolder: 'all',
  adminCommNewChatOpen: false,
  adminCommMsgSearchOpen: false,
  adminCommMsgSearch: '',
  adminCommReplyToId: null,
  adminCommEditingMsgId: null,
  adminCommEditingText: '',
  adminCommReactionPickerId: null,
  adminCommMobileView: 'list',
};

function navigateToTab(nextTab: AppTab, renderAfter = true): void {
  const allowed = getAllowedTabsForRole(syncClient.getState().session.role);
  if (!allowed.includes(nextTab)) return;
  if (ui.activeTab !== nextTab) {
    const sliced = ui.tabHistory.slice(0, ui.tabHistoryIndex + 1);
    sliced.push(nextTab);
    ui.tabHistory = sliced.slice(-24);
    ui.tabHistoryIndex = ui.tabHistory.length - 1;
  }
  ui.activeTab = nextTab;
  ui.rosterShowRegularWorkers = false;
  ui.quickSearchOpen = false;
  if (renderAfter) {
    renderApp(syncClient.getState());
  }
}

const syncClient = new FapmenSyncClient();
const platformCtx = getPlatformContext();

function clearOAuthPolling(): void {
  if (oauthPollTimer !== null) {
    clearInterval(oauthPollTimer);
    oauthPollTimer = null;
  }
}

function clearWebLinkPolling(): void {
  if (weblinkPollTimer !== null) {
    clearInterval(weblinkPollTimer);
    weblinkPollTimer = null;
  }
}

function resetWebLinkState(): void {
  clearWebLinkPolling();
  ui.weblinkActiveSessionId = null;
  ui.weblinkPlatform = null;
  ui.weblinkAccountId = null;
  ui.weblinkProfileKey = null;
  ui.weblinkCurrentUrl = null;
  ui.weblinkSummary = null;
  ui.weblinkCanConfirmWeb = false;
  ui.weblinkMatchedCookies = [];
  weblinkCompleting = false;
}

function showToast(message: string): void {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="toast-dot"></span><span>${escapeHtml(message)}</span>`;
  container.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 3400);
}

function getWorkerSeatMeta(
  snapshot: ClientSnapshotState,
  workerId: string
): {
  kind: 'worker_gl' | 'girl' | 'worker';
  label: 'Воркер гл' | 'Девушка' | 'Воркер';
  tabId: 'worker-gl' | 'girls' | 'admin-workers';
} {
  if (snapshot.workerGlSeats.some((w) => w.id === workerId)) {
    return { kind: 'worker_gl', label: 'Воркер гл', tabId: 'worker-gl' };
  }
  if (snapshot.girlSeats.some((w) => w.id === workerId)) {
    return { kind: 'girl', label: 'Девушка', tabId: 'girls' };
  }
  return { kind: 'worker', label: 'Воркер', tabId: 'admin-workers' };
}

function renderWizardPanel(snapshot: ClientSnapshotState): string {
  const editingAccount = ui.wizardAccountId
    ? snapshot.accounts.find((a) => a.id === ui.wizardAccountId) || null
    : null;
  const activePlatform = editingAccount ? editingAccount.platform : ui.wizardPlatform;
  const plat = PLATFORMS[activePlatform];
  const authMethod: AuthMethod = editingAccount?.authMethod ?? plat.authMethod;
  const connSnap = editingAccount ? snapshot.connectionSnapshots[editingAccount.id] : undefined;
  const connState: ConnectionState = editingAccount?.connectionState ?? 'disconnected';
  const stateMeta = CONNECTION_STATE_LABELS[connState];

  const isStep1Done = connState === 'challenge_required' || connState === 'connected';
  const isChallenge = connState === 'challenge_required';
  const isConnected = connState === 'connected';
  const defaultRedirectUri = `${snapshot.backendUrl.replace(/\/+$/, '')}/oauth/callback`;
  const oauthEntry = ui.oauthApps.find((a) => a.platform === activePlatform);
  const isOAuthConfigured = Boolean(oauthEntry?.configured || ui.wizardClientId.trim());

  const qrMatrix = [
    1, 1, 1, 0, 1,
    1, 0, 1, 1, 0,
    1, 1, 1, 0, 1,
    0, 1, 0, 1, 1,
    1, 0, 1, 1, 1,
  ];

  const simpleStepInstruction =
    authMethod === 'bot_or_mtproto'
      ? 'Нажмите «Войти через Telegram» и войдите по номеру телефона или QR-коду — как в обычном Telegram.'
      : authMethod === 'qr_or_cloud'
        ? 'Нажмите «Войти через WhatsApp» и отсканируйте QR-код с телефона (раздел «Связанные устройства»).'
        : `Нажмите «Войти через ${plat.name}» — откроется официальный сайт, войдите под своим логином и паролем как обычно.`;

  return `
    <div class="connection-wizard-panel" style="--card-rgb: ${plat.rgb};">
      <div class="wizard-header-row">
        <div>
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <strong style="font-size:15.5px; color:var(--text-primary);">${editingAccount ? `Подключение: ${escapeHtml(editingAccount.name)}` : 'Подключение нового аккаунта'}</strong>
            <span class="conn-state-badge is-${connState}">
              <span class="dot"></span>
              <span>${escapeHtml(stateMeta.label)}</span>
            </span>
          </div>
          <p style="font-size:12.5px; color:var(--text-muted); margin-top:4px;">
            ${isConnected ? 'Аккаунт подключён и готов к работе.' : 'Всего 2 простых шага — без сложных технических настроек.'}
          </p>
        </div>
        <button class="icon-square-btn" type="button" id="wizard-close-btn" aria-label="Закрыть">✕</button>
      </div>

      <div class="wizard-steps-bar">
        <div class="wizard-step-pill ${isStep1Done ? 'is-done' : 'is-active'}">
          <span>1. Выберите мессенджер</span>
        </div>
        <div class="wizard-step-pill ${isChallenge ? 'is-challenge' : isConnected ? 'is-done' : ''}">
          <span>2. Войдите в аккаунт${isChallenge ? ' (нужен код / QR)' : ''}</span>
        </div>
        <div class="wizard-step-pill ${isConnected ? 'is-done' : ''}">
          <span>3. Готово к работе</span>
        </div>
      </div>

      <form id="wizard-connect-form" style="display:flex; flex-direction:column; gap:14px;">
        <div class="wizard-grid-2">
          <div>
            <label class="field-label" for="wiz-platform">Мессенджер или соцсеть</label>
            <select class="widget-input" id="wiz-platform" ${editingAccount ? 'disabled' : ''}>
              ${PLATFORM_IDS.map(
                (id) =>
                  `<option value="${id}" ${id === activePlatform ? 'selected' : ''}>${escapeHtml(PLATFORMS[id].name)}</option>`
              ).join('')}
            </select>
          </div>
          <div>
            <label class="field-label" for="wiz-name">Как подписать аккаунт (необязательно)</label>
            <input class="widget-input" id="wiz-name" value="${escapeHtml(editingAccount?.name || '')}" placeholder="Например: Основной ${escapeHtml(plat.name)}" />
          </div>
        </div>

        <div class="official-auth-box">
          <div class="official-auth-header">
            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
              <span class="platform-badge-pill">${PLATFORM_ICONS[activePlatform]}</span>
              <div style="min-width:0;">
                <strong style="font-size:14px; color:var(--text-primary); display:block;">
                  Шаг 2. Быстрый вход через ${escapeHtml(plat.name)}
                </strong>
                <span style="font-size:12px; color:var(--text-muted); display:block;">
                  ${escapeHtml(simpleStepInstruction)}
                </span>
              </div>
            </div>
            <div class="official-auth-actions">
              <button class="btn official-login-btn" type="button" id="wiz-official-login-btn" ${ui.wizardBusy ? 'disabled' : ''}>
                ${PLATFORM_ICONS[activePlatform]}
                <span>Войти через ${escapeHtml(plat.name)}</span>
                ${ICONS.external}
              </button>
            </div>
          </div>

          ${
            ui.wizardOAuthHint
              ? `<div class="official-auth-hint">${escapeHtml(ui.wizardOAuthHint)}</div>`
              : ''
          }

          ${
            ui.weblinkActiveSessionId && ui.weblinkPlatform === activePlatform
              ? `
            <div class="weblink-live-panel">
              <div class="weblink-live-top">
                <span class="weblink-pill">
                  <span class="weblink-status-dot"></span>
                  <span>Окно входа открыто</span>
                </span>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button class="btn btn-cyan btn-sm" type="button" id="weblink-confirm-btn" ${ui.wizardBusy ? 'disabled' : ''}>Я вошёл — подключить</button>
                  <button class="btn btn-outline btn-sm" type="button" id="weblink-recheck-btn" ${ui.wizardBusy ? 'disabled' : ''}>Проверить вход</button>
                  <button class="btn btn-danger-ghost btn-sm" type="button" id="weblink-close-win-btn">Закрыть окно</button>
                </div>
              </div>
              <div style="font-size:12px; color:var(--text-secondary);" id="weblink-summary-display">
                ${escapeHtml(ui.weblinkSummary || 'Войдите в свой аккаунт в открывшемся окне — после этого подключение завершится само.')}
              </div>
              <div class="weblink-url-line" id="weblink-url-display">${escapeHtml(ui.weblinkCurrentUrl || plat.officialLoginUrl)}</div>
            </div>
          `
              : ''
          }
        </div>

        ${
          authMethod === 'bot_or_mtproto' || authMethod === 'qr_or_cloud'
            ? `
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="wiz-handle">Никнейм или телефон (можно оставить пустым)</label>
              <input class="widget-input" id="wiz-handle" value="${escapeHtml(editingAccount?.handle || '')}" placeholder="+7 999 000 11 22 или @username" />
            </div>
            ${
              authMethod === 'qr_or_cloud'
                ? `
              <div>
                <label class="field-label" for="wiz-wa-mode">Способ входа WhatsApp</label>
                <select class="widget-input" id="wiz-wa-mode">
                  <option value="qr" ${ui.wizardWaMode === 'qr' ? 'selected' : ''}>По QR-коду (самый простой)</option>
                  <option value="cloud" ${ui.wizardWaMode === 'cloud' ? 'selected' : ''}>Бизнес-API (токен)</option>
                </select>
              </div>
            `
                : `
              <div style="display:flex; align-items:flex-end; padding-bottom:4px;">
                <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-secondary);">
                  <input type="checkbox" id="wiz-requires-2fa" />
                  <span>У меня включён облачный пароль (2FA)</span>
                </label>
              </div>
            `
            }
          </div>
          ${
            authMethod === 'qr_or_cloud' && ui.wizardWaMode === 'cloud'
              ? `
            <div class="wizard-grid-2">
              <div>
                <label class="field-label" for="wiz-wa-phone-id">Phone Number ID</label>
                <input class="widget-input is-mono" id="wiz-wa-phone-id" placeholder="102938475612" />
              </div>
              <div>
                <label class="field-label" for="wiz-wa-token">Токен доступа</label>
                <input class="widget-input is-mono" type="password" id="wiz-wa-token" placeholder="EAAG..." />
              </div>
            </div>
          `
              : ''
          }
        `
            : `
          <div>
            <label class="field-label" for="wiz-handle">Логин или @username в ${escapeHtml(plat.name)} (необязательно — подставится сам)</label>
            <input class="widget-input" id="wiz-handle" value="${escapeHtml(editingAccount?.handle || '')}" placeholder="@username" />
          </div>
        `
        }

        <details style="border:1px solid var(--border-subtle); border-radius:var(--radius-sm); padding:10px 12px; background:rgba(255,255,255,0.02);">
          <summary style="cursor:pointer; font-size:12px; font-weight:600; color:var(--text-muted); user-select:none;">
            Дополнительные настройки (необязательно — для прокси, токенов и API)
          </summary>
          <div style="display:flex; flex-direction:column; gap:10px; margin-top:12px;">
            <div>
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
                <label class="field-label" for="wiz-proxy" style="margin:0;">Прокси (если используете отдельный IP)</label>
                <button class="btn btn-outline btn-sm" type="button" id="wiz-pick-pool-proxy-btn">Взять свободный прокси из пула</button>
              </div>
              <input class="widget-input is-mono" id="wiz-proxy" value="${escapeHtml(editingAccount?.antiBan.proxy && /^(https?|socks[45]h?):\/\//i.test(editingAccount.antiBan.proxy) ? editingAccount.antiBan.proxy : '')}" placeholder="socks5://user:pass@ip:port" />
            </div>

            ${
              authMethod === 'bot_or_mtproto'
                ? `
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="wiz-bot-token">Bot Token (если подключаете бота)</label>
                  <input class="widget-input is-mono" type="password" id="wiz-bot-token" placeholder="7481920312:AAH..." />
                </div>
                <div>
                  <label class="field-label" for="wiz-phone">Номер телефона для входа</label>
                  <input class="widget-input is-mono" id="wiz-phone" placeholder="+79990001122" />
                </div>
              </div>
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="wiz-api-id">Telegram API ID</label>
                  <input class="widget-input is-mono" type="number" id="wiz-api-id" placeholder="2491024" />
                </div>
                <div>
                  <label class="field-label" for="wiz-api-hash">Telegram API Hash</label>
                  <input class="widget-input is-mono" type="password" id="wiz-api-hash" placeholder="32-символьный ключ" />
                </div>
              </div>
            `
                : authMethod === 'qr_or_cloud'
                  ? `
              <div>
                <label class="field-label" for="wiz-phone">Номер телефона WhatsApp</label>
                <input class="widget-input is-mono" id="wiz-phone" value="${escapeHtml(editingAccount?.handle || '')}" placeholder="+79994801234" />
              </div>
            `
                  : authMethod === 'cookie_session'
                    ? `
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="wiz-cookie">Cookie сессии (если входите вручную)</label>
                  <input class="widget-input is-mono" type="password" id="wiz-cookie" placeholder="sess=...; auth_id=..." />
                </div>
                <div>
                  <label class="field-label" for="wiz-ua">User-Agent браузера</label>
                  <input class="widget-input is-mono" id="wiz-ua" value="Mozilla/5.0 (Windows NT 10.0; Win64; x64)" />
                </div>
              </div>
            `
                    : `
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="wiz-access-token">Access Token</label>
                  <input class="widget-input is-mono" type="password" id="wiz-access-token" placeholder="Вставьте токен доступа" />
                </div>
                <div>
                  <label class="field-label" for="wiz-oauth">или Код авторизации (OAuth Code)</label>
                  <input class="widget-input is-mono" id="wiz-oauth" placeholder="Код после входа" />
                </div>
              </div>
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="wiz-cookie-oauth">или Cookie сессии</label>
                  <input class="widget-input is-mono" type="password" id="wiz-cookie-oauth" placeholder="sessionid=..." />
                </div>
                <div>
                  <label class="field-label" for="wiz-redirect">Redirect URI</label>
                  <input class="widget-input is-mono" id="wiz-redirect" value="${escapeHtml(defaultRedirectUri)}" />
                </div>
              </div>
              <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
                <span style="font-size:12px; color:${isOAuthConfigured ? '#9ae3cb' : '#edd099'};">
                  ${isOAuthConfigured ? 'OAuth-приложение настроено' : 'OAuth-ключи не заданы (для входа в 1 клик через API)'}
                </span>
                <div style="display:flex; gap:8px;">
                  <button class="btn btn-outline btn-sm" type="button" id="wiz-toggle-oauth-cfg-btn">
                    ${ui.wizardOAuthConfigOpen ? 'Скрыть ключи OAuth' : 'Настроить ключи OAuth'}
                  </button>
                  <button class="btn btn-outline btn-sm" type="button" id="wiz-dev-portal-btn">Портал разработчика</button>
                </div>
              </div>
              ${
                ui.wizardOAuthConfigOpen
                  ? `
                <div class="wizard-grid-2">
                  <div>
                    <label class="field-label" for="wiz-oauth-client-id">Client ID</label>
                    <input class="widget-input is-mono" id="wiz-oauth-client-id" value="${escapeHtml(ui.wizardClientId || oauthEntry?.app?.clientId || '')}" />
                  </div>
                  <div>
                    <label class="field-label" for="wiz-oauth-client-secret">Client Secret</label>
                    <input class="widget-input is-mono" type="password" id="wiz-oauth-client-secret" value="${escapeHtml(ui.wizardClientSecret)}" />
                  </div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <input class="widget-input is-mono" id="wiz-oauth-redirect-preview" readonly value="${escapeHtml(oauthEntry?.recommendedRedirectUri || defaultRedirectUri)}" style="flex:1; min-width:200px;" />
                  <button class="btn btn-cyan btn-sm" type="button" id="wiz-save-oauth-app-btn">Сохранить ключи</button>
                  <button class="btn btn-outline btn-sm" type="button" id="wiz-copy-redirect-btn">Копировать URI</button>
                </div>
              `
                  : ''
              }
            `
            }

            <label style="display:flex; align-items:center; gap:8px; font-size:12px; color:#a7d7c5;">
              <input type="checkbox" id="wiz-verify-official" ${ui.wizardVerifyOfficial ? 'checked' : ''} />
              <span>Автоматически проверять профиль после входа</span>
            </label>
          </div>
        </details>

        ${
          ui.wizardError
            ? `<div style="padding:10px 12px; border-radius:8px; background:rgba(217,99,120,0.14); border:1px solid rgba(217,99,120,0.36); color:#f2b8c3; font-size:12px;">${escapeHtml(ui.wizardError)}</div>`
            : ''
        }

        <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <button class="btn btn-primary" type="submit" ${ui.wizardBusy ? 'disabled' : ''}>
            <span>${editingAccount ? 'Сохранить и подключить' : 'Подключить аккаунт'}</span>
          </button>
          ${
            editingAccount
              ? `
            <button class="btn btn-outline" type="button" id="wiz-health-btn" ${ui.wizardBusy ? 'disabled' : ''}>
              Проверить подключение
            </button>
            <button class="btn btn-danger-ghost" type="button" id="wiz-disconnect-btn" ${ui.wizardBusy ? 'disabled' : ''}>
              Отключить
            </button>
          `
              : ''
          }
        </div>
      </form>

      ${
        isChallenge && editingAccount
          ? `
        <div class="wizard-challenge-box">
          <div style="display:flex; gap:14px; align-items:center; flex-wrap:wrap;">
            ${
              connSnap?.challengeKind === 'qr_scan'
                ? `
              <div class="wizard-qr-mock" aria-label="QR код привязки устройства">
                ${qrMatrix.map((c) => `<span class="wizard-qr-cell ${c ? '' : 'is-light'}"></span>`).join('')}
              </div>
            `
                : ''
            }
            <div style="flex:1; min-width:210px; display:flex; flex-direction:column; gap:8px;">
              <strong style="font-size:13px; color:#edd099;">
                Подтвердите вход (${connSnap?.challengeKind === 'qr_scan' ? 'QR-код' : 'код из сообщения'})
              </strong>
              <span style="font-size:12px; color:var(--text-secondary);">
                ${
                  connSnap?.challengeKind === 'qr_scan'
                    ? `Откройте ${escapeHtml(plat.name)} на телефоне → «Настройки» → «Связанные устройства» → отсканируйте код и нажмите «Подтвердить».`
                    : `Введите код, который пришёл вам в ${escapeHtml(plat.name)} или по SMS.`
                }
              </span>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <input class="widget-input is-mono" id="wiz-challenge-code" style="max-width:200px;" placeholder="Код подтверждения" />
                <button class="btn btn-primary btn-sm" type="button" id="wiz-submit-challenge-btn">Подтвердить</button>
              </div>
            </div>
          </div>
        </div>
      `
          : ''
      }

      ${
        ui.wizardHealthResult
          ? `
        <div class="sync-status-banner" style="margin-bottom:0;">
          <div style="display:flex; flex-direction:column; gap:2px;">
            <strong style="font-size:12.5px; color:${ui.wizardHealthResult.healthy ? '#9ae3cb' : '#edd099'};">
              ${ui.wizardHealthResult.healthy ? 'Подключение работает исправно' : 'Нужно проверить подключение'} (${ui.wizardHealthResult.latencyMs} мс)
            </strong>
            <span style="font-size:12px; color:var(--text-secondary);">${escapeHtml(ui.wizardHealthResult.message)}</span>
          </div>
          <span class="conn-state-badge is-${ui.wizardHealthResult.connectionState}">
            <span class="dot"></span>
            <span>${escapeHtml(CONNECTION_STATE_LABELS[ui.wizardHealthResult.connectionState].label)}</span>
          </span>
        </div>
      `
          : ''
      }
    </div>
  `;
}

function renderDistributionBanner(snapshot: ClientSnapshotState, _scopedAccountsCount: number): string {
  if (!snapshot.roleSettings.techAdmin.automationPaused) {
    return '';
  }
  return `
    <div class="sync-status-banner">
      <span class="status-pill is-bad"><span class="dot"></span><span>СТОП-КРАН: автоматизация и постинг на паузе</span></span>
    </div>
  `;
}

const AI_MODE_LABELS: Record<AiOperatorMode, string> = {
  autopilot: 'Автоответ ИИ',
  drafts: 'Черновики',
  manual: 'Вручную',
};

function renderAccountCard(acc: Account): string {
  const plat = PLATFORMS[acc.platform];
  const stateMeta = CONNECTION_STATE_LABELS[acc.connectionState];
  const curRole = syncClient.getState().session.role;
  const isPromptLocked = curRole === 'owner';
  const hideAiControls = curRole === 'operator';
  const isExpanded = ui.expandedAccountId === acc.id;

  if (isExpanded) {
    return `
      <article class="bio-card-expanded" style="--card-rgb:${plat.rgb}; --card-hex:${plat.hex};">
        <div class="expanded-header">
          <div class="expanded-identity">
            <div class="expanded-avatar">${escapeHtml(acc.name.slice(0, 2).toUpperCase())}</div>
            <div>
              <div class="expanded-title">${escapeHtml(acc.name)}</div>
              <div class="expanded-handle">${escapeHtml(plat.name)} · ${escapeHtml(acc.handle)}</div>
            </div>
          </div>
          <div class="expanded-header-actions">
            <span class="conn-state-badge is-${acc.connectionState}">
              <span class="dot"></span>
              <span>${escapeHtml(stateMeta.label)}</span>
            </span>
            <button class="icon-square-btn" type="button" data-collapse-account="${acc.id}" aria-label="Свернуть">✕</button>
          </div>
        </div>

        <div class="expanded-form-grid">
          ${
            hideAiControls
              ? ''
              : `
          <div class="form-col">
            <div class="underlined-field">
              <label class="underlined-label" for="exp-mode-${acc.id}">
                Как отвечает нейросеть ${isPromptLocked ? '· 🔒 Только Техадмин' : ''}
              </label>
              <div style="display:flex; gap:8px; margin-top:4px; flex-wrap:wrap;">
                <select class="widget-input" id="exp-mode-${acc.id}" style="max-width:170px;" ${isPromptLocked ? 'disabled' : ''}>
                  <option value="autopilot" ${acc.aiOperator.mode === 'autopilot' ? 'selected' : ''}>Автоответ ИИ</option>
                  <option value="drafts" ${acc.aiOperator.mode === 'drafts' ? 'selected' : ''}>Только черновики</option>
                  <option value="manual" ${acc.aiOperator.mode === 'manual' ? 'selected' : ''}>Вручную</option>
                </select>
                <input class="widget-input" id="exp-tone-${acc.id}" value="${escapeHtml(acc.aiOperator.tone)}" placeholder="Манера общения" style="flex:1; min-width:140px;" ${isPromptLocked ? 'disabled' : ''} />
              </div>
            </div>
            <div class="underlined-field">
              <label class="underlined-label" for="exp-prompt-${acc.id}">
                Инструкция для ответов в этом аккаунте ${isPromptLocked ? '(только просмотр)' : ''}
              </label>
              <textarea class="widget-input" id="exp-prompt-${acc.id}" rows="2" ${isPromptLocked ? 'disabled' : ''}>${escapeHtml(acc.aiOperator.personaPrompt)}</textarea>
            </div>
            <div class="underlined-field">
              <label class="underlined-label" for="exp-stopwords-${acc.id}">Запрещённые слова (через запятую)</label>
              <input class="widget-input" id="exp-stopwords-${acc.id}" value="${escapeHtml(acc.aiOperator.stopWords)}" placeholder="политика, спам" ${isPromptLocked ? 'disabled' : ''} />
            </div>
          </div>
          `
          }
          <div class="form-col">
            <div class="underlined-field">
              <label class="underlined-label" for="exp-limit-${acc.id}">Лимит сообщений в день (отправлено: ${acc.antiBan.dailyUsed} из ${acc.antiBan.dailyLimit})</label>
              <div style="display:flex; gap:8px; margin-top:4px; flex-wrap:wrap;">
                <input class="widget-input is-mono" type="number" min="1" max="500" id="exp-limit-${acc.id}" value="${acc.antiBan.dailyLimit}" style="max-width:120px;" />
                <input class="widget-input is-mono" id="exp-proxy-${acc.id}" value="${escapeHtml(acc.antiBan.proxy || '')}" placeholder="Прокси (необязательно)" style="flex:1; min-width:180px;" />
              </div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:10px;">
              <button class="btn official-login-btn btn-sm" type="button" data-official-login="${acc.id}">
                ${PLATFORM_ICONS[acc.platform]}
                <span>${acc.connectionState === 'connected' ? `Открыть ${escapeHtml(plat.name)}` : `Войти в ${escapeHtml(plat.name)}`}</span>
                ${ICONS.external}
              </button>
              <button class="btn btn-primary btn-sm" type="button" data-save-account="${acc.id}">Сохранить</button>
              <button class="btn btn-outline btn-sm" type="button" data-open-wizard="${acc.id}">Настроить вход / 2FA</button>
              ${
                acc.authMethod === 'oauth'
                  ? `<button class="btn btn-outline btn-sm" type="button" data-refresh-token="${acc.id}">Обновить вход</button>`
                  : ''
              }
              <button class="btn btn-danger-ghost btn-sm" type="button" data-delete-account="${acc.id}">Удалить</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  return `
    <article class="bio-card" style="--card-rgb:${plat.rgb}; --card-hex:${plat.hex};">
      <div class="bio-card-top">
        <div class="bio-card-head-row">
          <span class="platform-badge" style="--plat-rgb:${plat.rgb};">
            <span style="display:inline-flex; align-items:center; transform:scale(0.78);">${PLATFORM_ICONS[acc.platform]}</span>
            <span>${escapeHtml(plat.name)}</span>
          </span>
          <span class="conn-state-badge is-${acc.connectionState}">
            <span class="dot"></span>
            <span>${escapeHtml(stateMeta.label)}</span>
          </span>
        </div>
        <div class="bio-card-identity">
          <div class="bio-avatar">${escapeHtml(acc.name.slice(0, 2).toUpperCase())}</div>
          <div class="bio-card-names">
            <div class="bio-card-name">${escapeHtml(acc.name)}</div>
            <div class="bio-card-handle">${escapeHtml(acc.handle)}</div>
          </div>
        </div>
        <p class="bio-card-desc">${escapeHtml(acc.aiOperator.personaPrompt)}</p>
      </div>
      <div class="bio-card-bottom">
        <div class="bio-meta-line">${escapeHtml(AI_MODE_LABELS[acc.aiOperator.mode] || acc.aiOperator.mode)} · ${acc.antiBan.dailyUsed}/${acc.antiBan.dailyLimit} сообщ.</div>
        <div class="bio-card-actions-row">
          <button class="bio-card-action-btn" type="button" data-official-login="${acc.id}">
            <span>${acc.connectionState === 'connected' ? `Открыть ${escapeHtml(plat.name)}` : `Войти через ${escapeHtml(plat.name)}`}</span>
          </button>
          <button class="icon-square-btn" type="button" data-open-wizard="${acc.id}" title="${acc.connectionState === 'challenge_required' ? 'Подтвердить код / QR' : 'Настроить подключение'}">
            ${ICONS.settings}
          </button>
          <button class="bio-card-expand-btn" type="button" data-expand-account="${acc.id}" title="Настройки аккаунта">
            ${ICONS.expand}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderContactCard(cnt: Contact, accounts: Account[]): string {
  const plat = PLATFORMS[cnt.platform];
  const warmup = WARMUP_META[cnt.warmupStatus];
  const linked = accounts.find((a) => a.id === cnt.linkedAccountId);
  const isExpanded = ui.expandedContactId === cnt.id;

  if (isExpanded) {
    const nextMedia = syncClient.selectAntiRepeatMediaCandidate(cnt.id);
    const bio = cnt.aiBio ?? {
      summary: `Собеседник ${cnt.displayName}. Нейросеть автоматически заполнит биографию, стиль общения и предпочтения по мере диалога.`,
      communicationStyle: 'Анализируется по ходу переписки',
      preferences: ['Ожидание сообщений'],
      updatedByAiAt: cnt.updatedAt,
    };
    return `
      <article class="bio-card-expanded" style="--card-rgb:${plat.rgb}; --card-hex:${plat.hex};">
        <div class="expanded-header">
          <div class="expanded-identity">
            <div class="expanded-avatar">${escapeHtml(cnt.displayName.slice(0, 2).toUpperCase())}</div>
            <div>
              <div class="expanded-title">${escapeHtml(cnt.displayName)}</div>
              <div class="expanded-handle">${escapeHtml(plat.name)} · ${escapeHtml(cnt.handle)}</div>
            </div>
          </div>
          <div class="expanded-header-actions">
            <span class="warmup-pill ${warmup.className}" data-cycle-warmup="${cnt.id}">
              <span class="dot"></span>
              <span>${escapeHtml(warmup.label)}</span>
            </span>
            <button class="icon-square-btn" type="button" data-collapse-contact="${cnt.id}" aria-label="Закрыть">✕</button>
          </div>
        </div>

        <div class="expanded-form-grid">
          <div class="form-col">
            <div class="ai-persona-box" style="gap:10px;">
              <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
                <span class="ai-persona-section-label">Био собеседника (заполняет нейросеть)</span>
              </div>
              <div>
                <span class="underlined-label" style="display:block; margin-bottom:2px;">Портрет и интересы</span>
                <div class="ai-persona-text">${escapeHtml(bio.summary)}</div>
              </div>
              <div>
                <span class="underlined-label" style="display:block; margin-bottom:2px;">Стиль общения</span>
                <div class="ai-persona-text">${escapeHtml(bio.communicationStyle)}</div>
              </div>
              <div>
                <span class="underlined-label" style="display:block; margin-bottom:4px;">Предпочтения</span>
                <div class="ai-persona-text">${bio.preferences.map((pref) => escapeHtml(pref)).join(' · ')}</div>
              </div>
              <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:2px;">
                <input class="widget-input" id="bio-input-${cnt.id}" placeholder="Новая реплика или факт из чата для анализа ИИ..." style="flex:1; min-width:170px;" />
                <button class="btn btn-outline btn-sm" type="button" data-analyze-bio="${cnt.id}">Обновить био ИИ</button>
              </div>
            </div>

            <div class="underlined-field">
              <span class="underlined-label">Статус и причина прогрева</span>
              <div class="underlined-input">${escapeHtml(cnt.warmupReason)}</div>
            </div>
            <div class="underlined-field">
              <span class="underlined-label">Кросс-платформенная склейка</span>
              <div class="chips-list" style="margin-top:4px;">
                ${
                  cnt.crossLinks.length > 0
                    ? cnt.crossLinks
                        .map(
                          (link) =>
                            `<span class="linked-account-chip">${ICONS.link}<span>${escapeHtml(PLATFORMS[link.platform].name)}: ${escapeHtml(link.handle)}</span></span>`
                        )
                        .join('')
                    : `<span style="font-size:12px; color:var(--text-muted);">Связи не найдены</span>`
                }
              </div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" type="button" data-deeplink-plat="${cnt.platform}" data-deeplink-handle="${escapeHtml(cnt.handle)}">
                ${ICONS.external}
                <span>Открыть диалог в ${escapeHtml(plat.name)}</span>
              </button>
              <button class="btn btn-outline btn-sm" type="button" data-toggle-aipause="${cnt.id}">
                ${cnt.aiPaused ? 'Возобновить ИИ' : 'Пауза ИИ'}
              </button>
            </div>
          </div>

          <div class="form-col">
            <span class="underlined-label">Анти-повтор медиа (отправлено: ${cnt.sentMediaHistory.length})</span>
            ${
              nextMedia
                ? `
              <div class="draft-row">
                <div>
                  <strong style="font-size:12.5px; color:var(--text-primary);">${escapeHtml(nextMedia.title)}</strong>
                  <div style="font-size:11.5px; color:var(--text-muted);">${escapeHtml(nextMedia.fileName)} · ${escapeHtml(nextMedia.duration)}</div>
                </div>
                <button class="btn btn-cyan btn-sm" type="button" data-dispatch-media="${nextMedia.id}" data-dispatch-contact="${cnt.id}">
                  Отправить ГС/Кружок
                </button>
              </div>
            `
                : `<div class="media-empty-cat">Все подходящие ГС/кружки уже отправлены (anti-repeat)</div>`
            }
            ${
              cnt.aiDrafts.length > 0
                ? cnt.aiDrafts
                    .map(
                      (dr) => `
                  <div class="draft-row" style="gap:8px;">
                    <span style="font-size:12px; color:var(--text-secondary); flex:1;">${escapeHtml(dr.text)}</span>
                    <button class="btn btn-primary btn-sm" type="button" data-approve-draft="${dr.id}" data-draft-contact="${cnt.id}">
                      Отправить
                    </button>
                  </div>
                `
                    )
                    .join('')
                : ''
            }
            <div style="display:flex; gap:8px; margin-top:6px; flex-wrap:wrap;">
              <input class="widget-input" id="reply-text-${cnt.id}" placeholder="Написать ответ собеседнику..." style="flex:1; min-width:170px;" />
              <button class="btn btn-primary btn-sm" type="button" data-send-reply="${cnt.id}">Отправить</button>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  return `
    <article class="bio-card" style="--card-rgb:${plat.rgb}; --card-hex:${plat.hex};">
      <div class="bio-card-top">
        <div class="bio-card-head-row">
          <span class="platform-badge" style="--plat-rgb:${plat.rgb};">
            <span style="display:inline-flex; align-items:center; transform:scale(0.78);">${PLATFORM_ICONS[cnt.platform]}</span>
            <span>${escapeHtml(plat.name)}</span>
          </span>
          <button type="button" class="warmup-pill ${warmup.className}" data-cycle-warmup="${cnt.id}" title="Нажмите для смены статуса">
            <span class="dot"></span>
            <span>${escapeHtml(warmup.label)}</span>
          </button>
        </div>
        <div class="bio-card-identity">
          <div class="bio-avatar">${escapeHtml(cnt.displayName.slice(0, 2).toUpperCase())}</div>
          <div class="bio-card-names">
            <div class="bio-card-name">${escapeHtml(cnt.displayName)}</div>
            <div class="bio-card-handle">${escapeHtml(cnt.handle)}</div>
          </div>
        </div>
        <p class="bio-card-desc">${escapeHtml(cnt.aiBio?.summary || cnt.lastMessagePreview || cnt.warmupReason)}</p>
      </div>
      <div class="bio-card-bottom">
        ${
          linked || (cnt.aiBio?.preferences ?? []).length > 0
            ? `<div class="bio-name-btn-row">${linked ? `<button type="button" class="bio-name-btn" data-jump-account-card="${linked.id}" data-tooltip="Аккаунт · ${escapeHtml(PLATFORMS[linked.platform].name)}">${escapeHtml(linked.name)}</button>` : ''}${(cnt.aiBio?.preferences ?? []).length > 0 ? `<span class="bio-meta-line">${(cnt.aiBio?.preferences ?? []).slice(0, 2).map((pref) => escapeHtml(pref)).join(' · ')}</span>` : ''}</div>`
            : ''
        }
        <div class="bio-card-actions-row">
          <button class="bio-card-action-btn" type="button" data-deeplink-plat="${cnt.platform}" data-deeplink-handle="${escapeHtml(cnt.handle)}">
            ${ICONS.external}
            <span>Перейти в чат</span>
          </button>
          <button class="bio-card-stop-btn ${cnt.aiPaused ? 'is-paused' : ''}" type="button" data-toggle-aipause="${cnt.id}">
            ${cnt.aiPaused ? 'Пауза' : 'ИИ'}
          </button>
          <button class="bio-card-expand-btn" type="button" data-expand-contact="${cnt.id}" title="Карточка">
            ${ICONS.expand}
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderOperatorParamsBanner(
  snapshot: ClientSnapshotState,
  accounts: Account[],
  postCampaigns: PostCampaignItem[]
): string {
  if (snapshot.session.role !== 'operator') return '';
  const op = snapshot.roleSettings.operator;
  const connectedCount = accounts.filter((a) => a.connectionState === 'connected').length;
  const pendingCount = postCampaigns.filter((p) => p.moderationStatus === 'pending').length;
  const freeProxies = snapshot.proxyPool.filter((p) => !p.assignedAccountId && p.status !== 'offline').length;

  return `
    <div class="account-card" style="--acc-rgb: 217, 167, 90; margin-top:14px;">
      <div class="account-card-head">
        <div class="account-card-id">
          <div class="account-icon-box">${ICONS.settings}</div>
          <div>
            <div class="account-title">Мои параметры и смена (Воркер)</div>
            <div class="account-sub">
              Подключено: <strong>${connectedCount}/${accounts.length}</strong> акк. · Публикаций: <strong>${postCampaigns.length}</strong> · На модерации: <strong>${pendingCount}</strong> · Свободных прокси: <strong>${freeProxies}</strong>
            </div>
          </div>
        </div>
        <button class="btn btn-outline btn-sm" type="button" id="toggle-operator-params-btn">
          ${ui.operatorParamsOpen ? 'Скрыть параметры' : 'Настроить шаблон'}
        </button>
      </div>
      ${
        ui.operatorParamsOpen
          ? `
        <div class="account-fields" style="margin-top:8px;">
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="op-param-shift">Статус на смене</label>
              <select class="widget-input" id="op-param-shift">
                <option value="online" ${op.workerShiftStatus === 'online' ? 'selected' : ''}>Онлайн · Принимаю задачи</option>
                <option value="busy" ${op.workerShiftStatus === 'busy' ? 'selected' : ''}>Занят подключением</option>
                <option value="break" ${op.workerShiftStatus === 'break' ? 'selected' : ''}>Перерыв</option>
              </select>
            </div>
            <div>
              <label class="field-label" for="op-param-platform">Площадка по умолчанию</label>
              <select class="widget-input" id="op-param-platform">
                ${PLATFORM_IDS.map((pid) => `<option value="${pid}" ${op.defaultPlatform === pid ? 'selected' : ''}>${escapeHtml(PLATFORMS[pid].name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="op-param-promotag">Шаблон promoTag / UTM для постов</label>
              <input class="widget-input" id="op-param-promotag" value="${escapeHtml(op.defaultPromoTag)}" />
            </div>
            <div>
              <label class="field-label" for="op-param-targeturl">Шаблон ссылки / CTA</label>
              <input class="widget-input" id="op-param-targeturl" value="${escapeHtml(op.defaultTargetUrl)}" />
            </div>
          </div>
          <div>
            <label class="field-label" for="op-param-ua">Сохранённый User-Agent для подключения</label>
            <input class="widget-input is-mono" id="op-param-ua" value="${escapeHtml(op.savedUserAgent)}" />
          </div>
          <div style="display:flex; gap:14px; flex-wrap:wrap;">
            <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
              <input type="checkbox" id="op-param-autoproxy" ${op.autoAssignPoolProxy ? 'checked' : ''} />
              <span>Автоподбор свободного прокси из пула</span>
            </label>
            <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
              <input type="checkbox" id="op-param-sessiondrop" ${op.alertOnSessionDrop ? 'checked' : ''} />
              <span>Алерты при слёте моих сессий / 2FA</span>
            </label>
          </div>
          <div class="account-footer">
            <button class="btn btn-primary btn-sm" type="button" id="save-operator-params-btn">Сохранить мои параметры</button>
          </div>
        </div>
      `
          : ''
      }
    </div>
  `;
}

interface V60HeroMetric {
  label: string;
  value: string;
}

function renderV60Hero(options: {
  kicker: string;
  title: string;
  subtitle: string;
  metrics?: V60HeroMetric[];
  actionsHtml?: string;
  ringPercent: number;
  ringLabel: string;
  ringSub: string;
}): string {
  const pct = Math.max(0, Math.min(100, Math.round(options.ringPercent)));
  const r = 40;
  const circumference = 2 * Math.PI * r;
  const dashOffset = +(circumference * (1 - pct / 100)).toFixed(2);
  return `
    <section class="v60-hero">
      <div class="v60-hero-main">
        <div class="v60-hero-kicker">${escapeHtml(options.kicker)}</div>
        <h1 class="v60-hero-title">${escapeHtml(options.title)}</h1>
        <p class="v60-hero-sub">${escapeHtml(options.subtitle)}</p>
        ${
          options.metrics && options.metrics.length > 0
            ? `
          <div class="v60-hero-metrics">
            ${options.metrics
              .map(
                (m) => `
              <div class="v60-hero-metric">
                <span class="v60-hero-metric-val">${escapeHtml(m.value)}</span>
                <span class="v60-hero-metric-lbl">${escapeHtml(m.label)}</span>
              </div>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }
        ${options.actionsHtml ? `<div class="v60-hero-actions">${options.actionsHtml}</div>` : ''}
      </div>
      <div class="v60-hero-ring-wrap" aria-label="${escapeHtml(options.ringLabel)} ${escapeHtml(options.ringSub)}">
        <svg class="v60-ring-svg" viewBox="0 0 96 96">
          <circle class="v60-ring-track" cx="48" cy="48" r="${r}" />
          <circle
            class="v60-ring-fill"
            cx="48"
            cy="48"
            r="${r}"
            stroke-dasharray="${circumference.toFixed(2)}"
            stroke-dashoffset="${dashOffset}"
          />
        </svg>
        <div class="v60-ring-label">
          <span class="v60-ring-val">${escapeHtml(options.ringLabel)}</span>
          <span class="v60-ring-sub">${escapeHtml(options.ringSub)}</span>
        </div>
      </div>
    </section>
  `;
}

function renderProfileTab(snapshot: ClientSnapshotState, accounts: Account[]): string {
  const filtered = accounts.filter((a) => a.platform === ui.platformFilter);
  const connectedCount = filtered.filter((a) => a.connectionState === 'connected').length;
  const connPct = filtered.length > 0 ? Math.round((connectedCount / filtered.length) * 100) : 0;

  return `
    ${renderV60Hero({
      kicker: `Аккаунты · ${PLATFORMS[ui.platformFilter].name}`,
      title: 'Профиль',
      subtitle: `Ваши подключённые мессенджеры и соцсети (${filtered.length}) · Вход в пару кликов`,
      metrics: [
        { label: 'На площадке', value: String(filtered.length) },
        { label: 'Подключено', value: String(connectedCount) },
        { label: 'Всего аккаунтов', value: String(accounts.length) },
      ],
      actionsHtml: `
        <button class="btn official-login-btn" type="button" id="quick-official-login-btn">
          ${PLATFORM_ICONS[ui.platformFilter]}
          <span>Войти через ${escapeHtml(PLATFORMS[ui.platformFilter].name)}</span>
          ${ICONS.external}
        </button>
        <button class="btn btn-primary" type="button" id="open-new-wizard-btn">
          ${ICONS.plus}
          <span>Подключить аккаунт</span>
        </button>
      `,
      ringPercent: connPct,
      ringLabel: `${connPct}%`,
      ringSub: 'Онлайн',
    })}

    ${renderDistributionBanner(snapshot, accounts.length)}
    ${renderOperatorParamsBanner(snapshot, accounts, snapshot.postCampaigns)}
    ${ui.wizardOpen ? renderWizardPanel(snapshot) : ''}

    <section class="cards-section-panel" style="margin-top:16px;">
      <div class="cards-grid-3">
        ${filtered.map((acc) => renderAccountCard(acc)).join('')}
        <button class="bio-add-placeholder" type="button" id="placeholder-new-wizard-btn">
          ${ICONS.plus}
          <span>Добавить и подключить аккаунт</span>
        </button>
      </div>
    </section>
  `;
}

function renderChatControlsAndCards(
  accounts: Account[],
  contacts: Contact[],
  showAllPlatforms = false
): string {
  const byPlatform = showAllPlatforms
    ? contacts
    : contacts.filter((c) => c.platform === ui.platformFilter);

  const filtered =
    ui.chatWarmupFilter === 'all'
      ? byPlatform
      : byPlatform.filter((c) => c.warmupStatus === ui.chatWarmupFilter);

  const connectables = accounts.filter(
    (a) => a.connectionState === 'connected' || a.connectionState === 'rate_limited'
  );

  return `
    ${
      ui.contactFormOpen
        ? `
      <div class="connection-wizard-panel" style="margin-bottom:16px; --card-rgb: 110, 168, 214;">
        <div class="wizard-header-row">
          <strong style="font-size:14px; color:var(--text-primary);">Новый собеседник</strong>
          <button class="icon-square-btn" type="button" id="close-add-contact-btn" aria-label="Закрыть">✕</button>
        </div>
        <form id="add-contact-form" style="display:flex; flex-direction:column; gap:10px;">
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="cnt-account">Привязанный аккаунт</label>
              <select class="widget-input" id="cnt-account" required>
                ${accounts.map((a) => `<option value="${a.id}">${escapeHtml(a.name)} (${escapeHtml(PLATFORMS[a.platform].name)})</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="field-label" for="cnt-name">Имя собеседника</label>
              <input class="widget-input" id="cnt-name" required placeholder="Например: Алекс Майами" />
            </div>
          </div>
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="cnt-handle">Username / Телефон</label>
              <input class="widget-input" id="cnt-handle" required placeholder="@alex_miami" />
            </div>
            <div>
              <label class="field-label" for="cnt-preview">Последнее сообщение</label>
              <input class="widget-input" id="cnt-preview" placeholder="Привет! Как дела?" />
            </div>
          </div>
          <div>
            <button class="btn btn-primary btn-sm" type="submit">Создать карточку контакта</button>
          </div>
        </form>
      </div>
    `
        : ''
    }

    ${
      ui.inboundSimOpen
        ? `
      <div class="connection-wizard-panel" style="margin-bottom:16px; --card-rgb: 201, 100, 122;">
        <div class="wizard-header-row">
          <strong style="font-size:14px; color:var(--text-primary);">Симуляция входящего события (Дедупликация + ИИ-прогрев + Ротация ГС)</strong>
          <button class="icon-square-btn" type="button" id="close-inbound-sim-btn" aria-label="Закрыть">✕</button>
        </div>
        <form id="inbound-sim-form" style="display:flex; flex-direction:column; gap:10px;">
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="sim-account">Аккаунт получатель</label>
              <select class="widget-input" id="sim-account" required>
                ${(connectables.length > 0 ? connectables : accounts).map((a) => `<option value="${a.id}">${escapeHtml(a.name)} (${escapeHtml(PLATFORMS[a.platform].name)})</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="field-label" for="sim-handle">Handle отправителя</label>
              <input class="widget-input" id="sim-handle" required value="@chris.wave" />
            </div>
          </div>
          <div>
            <label class="field-label" for="sim-text">Текст входящего сообщения</label>
            <input class="widget-input" id="sim-text" required value="Привет, как дела? Сколько стоит VIP-доступ?" />
          </div>
          <div>
            <button class="btn btn-cyan btn-sm" type="submit">Отправить в DataDistributionEngine</button>
          </div>
        </form>
      </div>
    `
        : ''
    }

    ${
      filtered.length === 0 && showAllPlatforms
        ? `<div class="media-empty-cat" style="margin-bottom:14px;">По выбранному фильтру чатов нет. Назначьте аккаунт выше или добавьте контакт.</div>`
        : ui.chatViewMode === 'grid'
          ? `
      <div style="margin-bottom:14px;">
        <div class="segmented-group">
          <button type="button" class="segmented-btn ${ui.chatWarmupFilter === 'all' ? 'is-active' : ''}" data-warmup-filter="all" style="--card-rgb: 217, 167, 90;">Все (${byPlatform.length})</button>
          <button type="button" class="segmented-btn ${ui.chatWarmupFilter === 'ok' ? 'is-active' : ''}" data-warmup-filter="ok" style="--card-rgb: 217, 167, 90;">Прогрев</button>
          <button type="button" class="segmented-btn ${ui.chatWarmupFilter === 'good' ? 'is-active' : ''}" data-warmup-filter="good" style="--card-rgb: 83, 184, 150;">Готов</button>
          <button type="button" class="segmented-btn ${ui.chatWarmupFilter === 'bad' ? 'is-active' : ''}" data-warmup-filter="bad" style="--card-rgb: 207, 91, 110;">Плохо</button>
        </div>
      </div>
      <section class="cards-section-panel">
        <div class="cards-grid-3">
          ${filtered.map((cnt) => renderContactCard(cnt, accounts)).join('')}
        </div>
      </section>
    `
          : `
      <div class="kanban-board">
        ${(['ok', 'good', 'bad'] as const)
          .map((statusKey) => {
            const colItems = byPlatform.filter((c) => c.warmupStatus === statusKey);
            const meta = WARMUP_META[statusKey];
            return `
              <div class="kanban-col">
                <div class="kanban-col-head">
                  <span class="warmup-pill ${meta.className}"><span class="dot"></span><span>${escapeHtml(meta.label)}</span></span>
                  <span class="nav-count-pill">${colItems.length}</span>
                </div>
                <div class="kanban-col-body">
                  ${colItems.map((cnt) => renderContactCard(cnt, accounts)).join('')}
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `
    }
  `;
}

function renderChatTab(snapshot: ClientSnapshotState, accounts: Account[], contacts: Contact[]): string {
  const byPlatform = contacts.filter((c) => c.platform === ui.platformFilter);
  const filtered =
    ui.chatWarmupFilter === 'all'
      ? byPlatform
      : byPlatform.filter((c) => c.warmupStatus === ui.chatWarmupFilter);
  const isAutomated = snapshot.session.role === 'worker_gl' || snapshot.session.role === 'girl';
  const manualOverride = snapshot.roleSettings.automatedWorker.manualOverridePausedAi;
  const aiActiveChats = byPlatform.filter((c) => !c.aiPaused).length;
  const aiChatPct = byPlatform.length > 0 ? Math.round((aiActiveChats / byPlatform.length) * 100) : 0;

  return `
    ${renderV60Hero({
      kicker: `Диалоги · ${PLATFORMS[ui.platformFilter].name}`,
      title: 'Общение',
      subtitle: `Ролевая выборка диалогов, воронка прогрева и deep-link переходы (${filtered.length})`,
      metrics: [
        { label: 'В выборке', value: String(filtered.length) },
        { label: 'Автопилот ИИ', value: `${aiActiveChats}/${byPlatform.length}` },
        { label: 'Режим', value: ui.chatViewMode === 'kanban' ? 'Воронка' : 'Сетка' },
      ],
      actionsHtml: `
        ${
          isAutomated
            ? `
          <button class="btn ${manualOverride ? 'btn-cyan' : 'btn-outline'} btn-sm" type="button" id="toggle-aw-manual-override-btn">
            ${manualOverride ? 'Работаю вручную (ИИ на паузе)' : 'Автопилот ИИ активен'}
          </button>
        `
            : ''
        }
        <button class="btn btn-outline btn-sm" type="button" id="toggle-inbound-sim-btn">Тест входящего (ИИ)</button>
        <button class="btn btn-primary btn-sm" type="button" id="toggle-add-contact-btn">
          ${ICONS.plus}
          <span>Добавить контакт</span>
        </button>
        <div class="segmented-group" style="background:rgba(255,248,240,0.18); border-color:rgba(255,238,218,0.34);">
          <button type="button" class="segmented-btn ${ui.chatViewMode === 'grid' ? 'is-active' : ''}" data-chat-view="grid" style="${ui.chatViewMode === 'grid' ? '' : 'color:#fff7ee;'}">Сетка</button>
          <button type="button" class="segmented-btn ${ui.chatViewMode === 'kanban' ? 'is-active' : ''}" data-chat-view="kanban" style="${ui.chatViewMode === 'kanban' ? '' : 'color:#fff7ee;'}">Воронка</button>
        </div>
      `,
      ringPercent: aiChatPct,
      ringLabel: `${aiChatPct}%`,
      ringSub: 'Авто-ИИ',
    })}

    ${renderDistributionBanner(snapshot, accounts.length)}

    ${renderChatControlsAndCards(accounts, contacts, false)}
  `;
}

function renderTrafficTab(snapshot: ClientSnapshotState, accounts: Account[], contacts: Contact[]): string {
  const tr = snapshot.traffic;
  const role = snapshot.session.role;
  const isOperator = role === 'operator';
  const canEditPrompts = role === 'tech_admin';

  if (!isOperator) {
    const viewMode = ui.trafficViewMode;
    const report = syncClient.getTeamTrafficReport(tr.period);
    const aiReport = syncClient.getAiStabilityReport();
    const { summary, workers } = report;

    return `
      ${renderV60Hero({
        kicker: `Аналитика · Период ${tr.period}`,
        title: viewMode === 'ai_stability' ? 'Стабильность нейросетей и промпты воркеров' : 'Трафик по всем воркерам',
        subtitle:
          viewMode === 'ai_stability'
            ? 'Uptime, задержки и проверка привязанных промптов характера и стиля общения по каждому воркеру'
            : 'Слева — общая сводка и средние показатели команды · Справа — полосы воркеров с раскрытием полной статистики',
        metrics: [
          { label: 'Сообщений', value: String(summary.totalMessages) },
          { label: 'Диалогов', value: String(summary.totalDialogs) },
          { label: 'Кластер ИИ', value: `${aiReport.clusterUptimePercent}%` },
        ],
        actionsHtml: `
          <div class="segmented-group" style="background:rgba(255,248,240,0.18); border-color:rgba(255,238,218,0.34);">
            <button type="button" class="segmented-btn ${viewMode === 'workers' ? 'is-active' : ''}" data-traffic-view="workers" style="${viewMode === 'workers' ? '' : 'color:#fff7ee;'}">Трафик воркеров</button>
            <button type="button" class="segmented-btn ${viewMode === 'ai_stability' ? 'is-active' : ''}" data-traffic-view="ai_stability" style="${viewMode === 'ai_stability' ? '' : 'color:#fff7ee;'}">Стабильность ИИ и промпты</button>
          </div>
          ${
            viewMode === 'workers'
              ? `
            <div class="segmented-group" style="background:rgba(255,248,240,0.18); border-color:rgba(255,238,218,0.34);">
              ${(['24h', '7d', '30d'] as const)
                .map(
                  (p) =>
                    `<button type="button" class="segmented-btn ${tr.period === p ? 'is-active' : ''}" data-traffic-period="${p}" style="${tr.period === p ? '' : 'color:#fff7ee;'}">${p}</button>`
                )
                .join('')}
            </div>
          `
              : ''
          }
        `,
        ringPercent: aiReport.clusterUptimePercent,
        ringLabel: `${aiReport.clusterUptimePercent}%`,
        ringSub: 'ИИ Uptime',
      })}

      ${renderDistributionBanner(snapshot, accounts.length)}

      ${
        viewMode === 'ai_stability'
          ? `
        <div class="traffic-admin-split">
          <section class="traffic-panel">
            <div class="traffic-panel-head">
              <h2 class="traffic-panel-title">Стабильность кластера нейросетей</h2>
              <span class="bio-meta-line">${aiReport.clusterUptimePercent}% Uptime</span>
            </div>

            <div class="traffic-avg-grid">
              <div class="traffic-avg-box">
                <span class="traffic-avg-label">Общая стабильность ИИ</span>
                <span class="traffic-avg-main" style="color:var(--accent-mint);">${aiReport.clusterUptimePercent}%</span>
                <span class="traffic-avg-sub">${escapeHtml(aiReport.modelName)}</span>
              </div>
              <div class="traffic-avg-box">
                <span class="traffic-avg-label">Средняя задержка ответа</span>
                <span class="traffic-avg-main" style="color:var(--accent-gold);">${aiReport.avgLatencyMs} мс</span>
                <span class="traffic-avg-sub">Fallback-переключений: ${aiReport.fallbackRatePercent}%</span>
              </div>
              <div class="traffic-avg-box">
                <span class="traffic-avg-label">Привязано промпт-профилей</span>
                <span class="traffic-avg-main">${aiReport.boundPromptsCount} / ${aiReport.workers.length}</span>
                <span class="traffic-avg-sub">${aiReport.apiEnabled && aiReport.hasApiKey ? 'Внешний AI API активен' : 'Локальный движок персоны'}</span>
              </div>
              <div class="traffic-avg-box">
                <span class="traffic-avg-label">Права настройки ИИ</span>
                <span class="traffic-avg-main" style="font-size:15px;">${canEditPrompts ? 'Полный доступ' : 'Только просмотр'}</span>
                <span class="traffic-avg-sub">${canEditPrompts ? 'Роль Техадмин' : 'Изменение промптов у Техадмина'}</span>
              </div>
            </div>

            <div class="ai-persona-box">
              <span class="ai-persona-section-label">Системный статус провайдера</span>
              <div class="ai-persona-text">
                Провайдер: <strong>${escapeHtml(aiReport.providerName)}</strong> · Модель: <strong>${escapeHtml(aiReport.modelName)}</strong>.
                ${
                  canEditPrompts
                    ? 'Вы можете изменять системные промпты и ключи API в разделе «Нейросеть» или «Техадмин».'
                    : 'Админ видит стабильность моделей и привязанные к воркерам промпты без права их изменять.'
                }
              </div>
            </div>
          </section>

          <section class="traffic-panel">
            <div class="traffic-panel-head">
              <h2 class="traffic-panel-title">Привязанные промпты и стабильность по воркерам (${aiReport.workers.length})</h2>
              <span style="font-size:11.5px; color:var(--text-muted);">${canEditPrompts ? 'Техадмин: можно менять' : 'Админ: аудит'}</span>
            </div>

            <div class="worker-traffic-list">
              ${aiReport.workers
                .map((entry) => {
                  const aiW = entry.aiWorker;
                  return `
                    <article class="worker-traffic-bar-card">
                      <div class="worker-traffic-bar-head">
                        <div class="worker-traffic-identity">
                          <div class="bio-avatar">${escapeHtml(entry.worker.name.slice(0, 2).toUpperCase())}</div>
                          <div>
                            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                              <strong style="font-size:14.5px; color:var(--text-primary);">${escapeHtml(entry.worker.name)}</strong>
                              <span class="bio-meta-line">${entry.stabilityPercent}% · ${escapeHtml(entry.providerModeLabel)}</span>
                            </div>
                            <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                              ИИ-персона: <strong>${escapeHtml(aiW?.name || 'Не назначена')}</strong> · ${entry.avgLatencyMs} мс · Чат-активность: ${entry.activeChatsCount}/${entry.totalChatsCount}
                            </div>
                          </div>
                        </div>

                        ${
                          canEditPrompts && aiW
                            ? `<button class="btn btn-outline btn-sm" type="button" data-tech-edit-ai="${aiW.id}">Изменить промпт</button>`
                            : `<span class="bio-meta-line">Только чтение</span>`
                        }
                      </div>

                      <div>
                        <div style="display:flex; justify-content:space-between; font-size:11.5px; color:var(--text-secondary); margin-bottom:5px;">
                          <span>Стабильность ответов ИИ</span>
                          <span><strong style="color:var(--accent-mint);">${entry.stabilityPercent}%</strong> · сбоев/fallback: ${entry.fallbackRatePercent}%</span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill" style="width:${entry.stabilityPercent}%; background:linear-gradient(90deg, #53b896 0%, #6ea8d6 100%);"></div>
                        </div>
                      </div>

                      ${
                        aiW
                          ? `
                        <div class="worker-detail-split">
                          <div class="ai-persona-box">
                            <span class="ai-persona-section-label">Промпт характера</span>
                            <div class="ai-persona-text">${escapeHtml(aiW.characterTraits)}</div>
                          </div>
                          <div class="ai-persona-box">
                            <span class="ai-persona-section-label">Стиль общения и системный промпт</span>
                            <div class="ai-persona-text"><strong>Стиль:</strong> ${escapeHtml(aiW.speakingStyle)}</div>
                            <div class="ai-persona-text"><strong>System:</strong> ${escapeHtml(aiW.systemPrompt)}</div>
                          </div>
                        </div>
                      `
                          : `<div class="media-empty-cat">К этому воркеру не привязан ИИ-профиль.</div>`
                      }
                    </article>
                  `;
                })
                .join('')}
            </div>
          </section>
        </div>
      `
          : `
      <div class="traffic-admin-split">
        <div style="display:flex; flex-direction:column; gap:16px;">
          <section class="traffic-panel">
            <div class="traffic-panel-head">
              <h2 class="traffic-panel-title">Общая статистика и среднее на воркера</h2>
              <span class="bio-meta-line">${summary.onlineWorkersCount}/${summary.workersCount} в сети</span>
            </div>

            <div class="traffic-avg-grid">
              <div class="traffic-avg-box">
                <span class="traffic-avg-label">Сообщений всего (${escapeHtml(report.period)})</span>
                <span class="traffic-avg-main">${summary.totalMessages}</span>
                <span class="traffic-avg-sub">В среднем: ${summary.avgMessagesPerWorker} / воркера</span>
              </div>
              <div class="traffic-avg-box">
                <span class="traffic-avg-label">Диалогов в работе</span>
                <span class="traffic-avg-main">${summary.totalDialogs}</span>
                <span class="traffic-avg-sub">В среднем: ${summary.avgDialogsPerWorker} / воркера</span>
              </div>
              <div class="traffic-avg-box">
                <span class="traffic-avg-label">Средняя конверсия «Готов»</span>
                <span class="traffic-avg-main" style="color:var(--accent-mint);">${escapeHtml(summary.avgConversionRate)}</span>
                <span class="traffic-avg-sub">Готовых: ${summary.totalReadyLeads} (≈ ${summary.avgReadyPerWorker} / воркера)</span>
              </div>
              <div class="traffic-avg-box">
                <span class="traffic-avg-label">Среднее время ответа</span>
                <span class="traffic-avg-main" style="color:var(--accent-gold);">${escapeHtml(summary.avgReplyTime)}</span>
                <span class="traffic-avg-sub">Лимит команды: ${summary.totalQuotaUsed}/${summary.totalQuotaLimit}</span>
              </div>
            </div>

            <div style="border-top:1px solid var(--border-subtle); padding-top:12px;">
              <div class="traffic-panel-head" style="margin-bottom:10px;">
                <span style="font-size:13px; font-weight:700; color:var(--text-primary);">Суммарный трафик по площадкам</span>
                <span style="font-size:11.5px; color:var(--text-muted);">${summary.byPlatform.length} каналов</span>
              </div>
              <div class="platform-share-list">
                ${summary.byPlatform
                  .map((row) => {
                    const plat = PLATFORMS[row.platform];
                    if (!plat) return '';
                    return `
                      <div class="platform-share-item">
                        <div class="platform-share-top">
                          <span style="color:rgb(${plat.rgb});">${escapeHtml(plat.name)}</span>
                          <span>${row.messages} (${row.percent}%)</span>
                        </div>
                        <div class="progress-track">
                          <div class="progress-fill" style="width:${row.percent}%; background:rgb(${plat.rgb});"></div>
                        </div>
                      </div>
                    `;
                  })
                  .join('')}
              </div>
            </div>
          </section>

          <section class="traffic-panel">
            <div class="traffic-panel-head">
              <h2 class="traffic-panel-title">Воронка перелива команды</h2>
              <span style="font-size:11.5px; color:var(--text-muted);">Откуда → Куда</span>
            </div>
            <div class="funnel-flows-grid">
              ${tr.funnelFlows
                .map((f) => {
                  const fromPlat = PLATFORMS[f.from];
                  const toPlat = PLATFORMS[f.to];
                  if (!fromPlat || !toPlat) return '';
                  return `
                    <div class="funnel-flow-card">
                      <div class="funnel-flow-route">
                        <span>${escapeHtml(fromPlat.name)}</span>
                        <span>→</span>
                        <span>${escapeHtml(toPlat.name)}</span>
                      </div>
                      <div class="funnel-flow-stats">
                        <span>Лидов: ${f.leads} · Конверсия: ${f.converted}</span>
                        <strong style="color:var(--accent-mint);">${escapeHtml(f.rate)}</strong>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>
          </section>
        </div>

        <section class="traffic-panel">
          <div class="traffic-panel-head">
            <h2 class="traffic-panel-title">Полосы и карточки воркеров (${workers.length})</h2>
            <span style="font-size:11.5px; color:var(--text-muted);">Нажмите на воркера для полной статистики</span>
          </div>

          <div class="worker-traffic-list">
            ${
              workers.length === 0
                ? `<div class="media-empty-cat">В команде пока нет воркеров.</div>`
                : workers
                    .map((w) => {
                      const isExpanded = ui.expandedTrafficWorkerId === w.worker.id;
                      const isOnline = w.worker.status === 'online';
                      return `
                        <article class="worker-traffic-bar-card ${isExpanded ? 'is-expanded' : ''}">
                          <div class="worker-traffic-bar-head">
                            <div class="worker-traffic-identity">
                              <div class="bio-avatar">${escapeHtml(w.worker.name.slice(0, 2).toUpperCase())}</div>
                              <div>
                                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                                  <strong style="font-size:14.5px; color:var(--text-primary);">${escapeHtml(w.worker.name)}</strong>
                                  <span class="status-pill ${isOnline ? 'is-active' : 'is-busy'}">
                                    <span class="dot"></span>
                                    <span>${isOnline ? 'Онлайн' : 'В диалоге'}</span>
                                  </span>
                                </div>
                                <div style="font-size:11.5px; color:var(--text-muted); margin-top:2px;">
                                  ${escapeHtml(w.worker.roleLabel)} · ${w.accountsCount} акк.
                                </div>
                              </div>
                            </div>

                            <div class="worker-traffic-stats-inline">
                              <span><strong style="color:var(--text-primary);">${w.messagesCount}</strong> сообщ.</span>
                              <span><strong style="color:var(--text-primary);">${w.dialogsCount}</strong> диалогов</span>
                              <span style="color:var(--accent-mint); font-weight:700;">${escapeHtml(w.conversionRate)}</span>
                              <button
                                class="btn ${isExpanded ? 'btn-cyan' : 'btn-outline'} btn-sm"
                                type="button"
                                data-expand-traffic-worker="${w.worker.id}"
                              >
                                ${isExpanded ? 'Свернуть' : 'Полная статистика'}
                              </button>
                            </div>
                          </div>

                          <div>
                            <div style="display:flex; justify-content:space-between; font-size:11.5px; color:var(--text-secondary); margin-bottom:5px;">
                              <span>Доля от общего трафика команды</span>
                              <span><strong style="color:var(--accent-gold);">${w.sharePercent}%</strong> (${w.messagesCount} из ${summary.totalMessages})</span>
                            </div>
                            <div class="progress-track">
                              <div class="progress-fill" style="width:${Math.max(4, w.sharePercent)}%; background:linear-gradient(90deg, #d9a75a 0%, #6ea8d6 100%);"></div>
                            </div>
                          </div>

                          ${
                            isExpanded
                              ? `
                            <div class="worker-traffic-details">
                              <div class="worker-detail-kpis">
                                <div class="traffic-avg-box">
                                  <span class="traffic-avg-label">Сообщений</span>
                                  <span class="traffic-avg-main" style="font-size:18px;">${w.messagesCount}</span>
                                  <span class="traffic-avg-sub">${w.sharePercent}% трафика</span>
                                </div>
                                <div class="traffic-avg-box">
                                  <span class="traffic-avg-label">Готовых лидов</span>
                                  <span class="traffic-avg-main" style="font-size:18px; color:var(--accent-mint);">${w.readyLeads}</span>
                                  <span class="traffic-avg-sub">Прогрев: ${w.warmupLeads} · Плохо: ${w.coldLeads}</span>
                                </div>
                                <div class="traffic-avg-box">
                                  <span class="traffic-avg-label">Скорость ответа</span>
                                  <span class="traffic-avg-main" style="font-size:18px; color:var(--accent-gold);">${escapeHtml(w.avgReplyTime)}</span>
                                  <span class="traffic-avg-sub">ИИ активен в ${w.aiActiveContacts}/${w.contactsCount} чатах</span>
                                </div>
                                <div class="traffic-avg-box">
                                  <span class="traffic-avg-label">Дневной лимит</span>
                                  <span class="traffic-avg-main" style="font-size:18px;">${w.dailyQuotaUsed}/${w.dailyQuotaLimit}</span>
                                  <span class="traffic-avg-sub">Загрузка: ${w.quotaPercent}% (${w.connectedAccountsCount}/${w.accountsCount} онлайн)</span>
                                </div>
                              </div>

                              <div class="worker-detail-split">
                                <div class="traffic-avg-box" style="gap:10px;">
                                  <span style="font-size:12.5px; font-weight:700; color:var(--text-primary);">Трафик воркера по площадкам</span>
                                  ${
                                    w.byPlatform.length === 0
                                      ? `<span style="font-size:12px; color:var(--text-muted);">Нет назначенных аккаунтов.</span>`
                                      : w.byPlatform
                                          .map((row) => {
                                            const plat = PLATFORMS[row.platform];
                                            if (!plat) return '';
                                            return `
                                              <div class="platform-share-item">
                                                <div class="platform-share-top">
                                                  <span style="color:rgb(${plat.rgb});">${escapeHtml(plat.name)}</span>
                                                  <span>${row.messages} (${row.percent}%)</span>
                                                </div>
                                                <div class="progress-track">
                                                  <div class="progress-fill" style="width:${row.percent}%; background:rgb(${plat.rgb});"></div>
                                                </div>
                                              </div>
                                            `;
                                          })
                                          .join('')
                                  }
                                </div>

                                <div class="traffic-avg-box" style="gap:8px;">
                                  <span style="font-size:12.5px; font-weight:700; color:var(--text-primary);">Почасовая активность воркера</span>
                                  <div class="hourly-chart" style="height:126px; padding-top:4px;">
                                    ${w.hourly
                                      .map(
                                        (bar) => `
                                      <div class="chart-bar-col">
                                        <div class="chart-bar" style="height:${bar.value}%;"></div>
                                        <span class="chart-bar-label">${escapeHtml(bar.label)}</span>
                                      </div>
                                    `
                                      )
                                      .join('')}
                                  </div>
                                </div>
                              </div>

                              <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap;">
                                <span style="font-size:12px; color:var(--text-muted);">
                                  ${escapeHtml(w.worker.notes || 'Детальный отчёт по аккаунтам и чатам воркера')}
                                </span>
                                <button class="btn btn-primary btn-sm" type="button" data-jump-admin-worker="${w.worker.id}">
                                  Открыть управление воркером →
                                </button>
                              </div>
                            </div>
                          `
                              : ''
                          }
                        </article>
                      `;
                    })
                    .join('')
            }
          </div>
        </section>
      </div>
      `
      }
    `;
  }

  const convNumeric = Number.parseFloat(tr.conversionRate) || 68;
  return `
    ${renderV60Hero({
      kicker: `Аналитика · Период ${tr.period}`,
      title: 'Трафик',
      subtitle: 'Синхронизированная аналитика дистрибуции и переливов по ролям',
      metrics: [
        { label: 'Сообщений', value: String(tr.totalMessages) },
        { label: 'Диалогов', value: String(contacts.length) },
        { label: 'Ср. ответ', value: tr.avgReplyTime },
      ],
      actionsHtml: `
        <div class="segmented-group" style="background:rgba(255,248,240,0.18); border-color:rgba(255,238,218,0.34);">
          ${(['24h', '7d', '30d'] as const)
            .map(
              (p) =>
                `<button type="button" class="segmented-btn ${tr.period === p ? 'is-active' : ''}" data-traffic-period="${p}" style="${tr.period === p ? '' : 'color:#fff7ee;'}">${p}</button>`
            )
            .join('')}
        </div>
      `,
      ringPercent: Math.min(100, Math.round(convNumeric)),
      ringLabel: isOperator ? `${contacts.length}` : tr.conversionRate,
      ringSub: isOperator ? 'Чатов' : 'Конверсия',
    })}

    ${renderDistributionBanner(snapshot, accounts.length)}

    <div class="kpi-grid">
      <div class="kpi-card" style="--kpi-rgb: 201, 100, 122;">
        <span class="kpi-label">Сообщений в чатах</span>
        <span class="kpi-value">${tr.totalMessages}</span>
        <span class="kpi-trend">Дедуплицировано: ${snapshot.distribution.deduplicatedEvents}</span>
      </div>
      <div class="kpi-card" style="--kpi-rgb: 110, 168, 214;">
        <span class="kpi-label">Доступных диалогов</span>
        <span class="kpi-value">${contacts.length}</span>
        <span class="kpi-trend">${accounts.length} аккаунтов в зоне видимости</span>
      </div>
      <div class="kpi-card" style="--kpi-rgb: 217, 167, 90;">
        <span class="kpi-label">Среднее время ответа</span>
        <span class="kpi-value">${escapeHtml(tr.avgReplyTime)}</span>
        <span class="kpi-trend" style="color:var(--accent-gold);">Имитация живой паузы</span>
      </div>
      <div class="kpi-card" style="--kpi-rgb: 83, 184, 150;">
        <span class="kpi-label">Доля статуса «Готов»</span>
        <span class="kpi-value">${isOperator ? 'Скрыто' : escapeHtml(tr.conversionRate)}</span>
        <span class="kpi-trend">${isOperator ? 'Только для Владельца' : 'Конверсия воронки'}</span>
      </div>
    </div>

    <div class="traffic-split-grid">
      <section class="traffic-panel">
        <div class="traffic-panel-head">
          <h2 class="traffic-panel-title">Пульс по часам (${escapeHtml(tr.period)})</h2>
        </div>
        <div class="hourly-chart">
          ${tr.hourly
            .map(
              (bar) => `
            <div class="chart-bar-col">
              <div class="chart-bar" style="height:${bar.value}%;"></div>
              <span class="chart-bar-label">${escapeHtml(bar.label)}:00</span>
            </div>
          `
            )
            .join('')}
        </div>
      </section>

      <section class="traffic-panel">
        <div class="traffic-panel-head">
          <h2 class="traffic-panel-title">Трафик по площадкам</h2>
        </div>
        <div class="platform-share-list">
          ${tr.byPlatform
            .map((row) => {
              const plat = PLATFORMS[row.platform];
              if (!plat) return '';
              return `
                <div class="platform-share-item">
                  <div class="platform-share-top">
                    <span style="color:rgb(${plat.rgb});">${escapeHtml(plat.name)}</span>
                    <span>${row.messages} (${row.percent}%)</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${row.percent}%; background:rgb(${plat.rgb});"></div>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>
    </div>

    <section class="traffic-panel">
      <div class="traffic-panel-head">
        <h2 class="traffic-panel-title">Воронка перелива «Откуда → Куда»</h2>
      </div>
      ${
        isOperator
          ? `<div class="media-empty-cat">Финансовая аналитика перелива доступна только для роли <strong>Админ</strong>.</div>`
          : `<div class="funnel-flows-grid">
              ${tr.funnelFlows
                .map((f) => {
                  const fromPlat = PLATFORMS[f.from];
                  const toPlat = PLATFORMS[f.to];
                  if (!fromPlat || !toPlat) return '';
                  return `
                <div class="funnel-flow-card">
                  <div class="funnel-flow-route">
                    <span>${escapeHtml(fromPlat.name)}</span>
                    <span>→</span>
                    <span>${escapeHtml(toPlat.name)}</span>
                  </div>
                  <div class="funnel-flow-stats">
                    <span>Лидов: ${f.leads} · Конверсия: ${f.converted}</span>
                    <strong style="color:var(--accent-mint);">${escapeHtml(f.rate)}</strong>
                  </div>
                </div>
              `;
                })
                .join('')}
            </div>`
      }
    </section>
  `;
}

function renderMediaTab(
  snapshot: ClientSnapshotState,
  accounts: Account[],
  options?: { embedded?: boolean }
): string {
  const embedded = Boolean(options?.embedded);
  const maxMs = ui.studioMode === 'circle' ? 60_000 : 180_000;
  const maxLabel = ui.studioMode === 'circle' ? '1:00' : '3:00';
  const progressPct = Math.min(100, Math.round((ui.recordedElapsedMs / maxMs) * 100));
  const timerLabel = formatMediaDuration(ui.recordedElapsedMs);
  const waveHeights = [28, 52, 74, 42, 86, 62, 34, 78, 92, 54, 68, 38, 82, 48, 64, 30, 56, 40];

  const mediaVoiceCount = snapshot.mediaItems.filter((m) => m.type === 'voice').length;
  const mediaCircleCount = snapshot.mediaItems.filter((m) => m.type === 'circle').length;
  const mediaReadyPct = snapshot.mediaItems.length > 0 ? Math.min(100, Math.round((snapshot.mediaItems.length / 8) * 100)) : 0;

  return `
    ${
      embedded
        ? ''
        : `
      ${renderV60Hero({
        kicker: `Медиатека · ${snapshot.mediaCategories.length} категории`,
        title: 'База',
        subtitle: `Студия записи ГС и кружков с микрофона/камеры прямо в приложении, хранение локально и анти-повтор (${snapshot.mediaItems.length})`,
        metrics: [
          { label: 'Всего файлов', value: String(snapshot.mediaItems.length) },
          { label: 'Голосовые ГС', value: String(mediaVoiceCount) },
          { label: 'Видео-кружки', value: String(mediaCircleCount) },
        ],
        actionsHtml: `
          <button class="btn btn-primary btn-sm" type="button" id="toggle-add-media-btn">
            ${ICONS.plus}
            <span>${ui.mediaFormOpen ? 'Скрыть студию' : 'Записать ГС / Кружок'}</span>
          </button>
        `,
        ringPercent: mediaReadyPct,
        ringLabel: `${snapshot.mediaItems.length}`,
        ringSub: 'Записей',
      })}

      ${renderDistributionBanner(snapshot, accounts.length)}
    `
    }

    ${
      ui.mediaFormOpen
        ? `
      <div class="connection-wizard-panel" style="margin-bottom:16px; --card-rgb: 148, 163, 184;">
        <div class="wizard-header-row">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
            <strong style="font-size:14.5px; color:var(--text-primary);">Студия записи ГС и видео-кружков</strong>
            ${
              ui.isRecording
                ? `<span class="rec-badge-live"><span class="rec-dot-pulse"></span><span>${ui.isRecordPaused ? 'ПАУЗА' : 'ЗАПИСЬ'} · ${timerLabel}</span></span>`
                : ''
            }
          </div>
          <button class="icon-square-btn" type="button" id="close-add-media-btn" aria-label="Закрыть">✕</button>
        </div>

        <div class="segmented-group">
          <button type="button" class="segmented-btn ${ui.studioMode === 'voice' ? 'is-active' : ''}" data-studio-mode="voice" style="--card-rgb: 110, 168, 214;">
            ${ICONS.mic} <span>Записать ГС</span>
          </button>
          <button type="button" class="segmented-btn ${ui.studioMode === 'circle' ? 'is-active' : ''}" data-studio-mode="circle" style="--card-rgb: 217, 167, 90;">
            ${ICONS.video} <span>Записать кружок</span>
          </button>
          <button type="button" class="segmented-btn ${ui.studioMode === 'file' ? 'is-active' : ''}" data-studio-mode="file" style="--card-rgb: 148, 163, 184;">
            <span>Загрузить файл</span>
          </button>
        </div>

        ${
          ui.studioMode === 'file'
            ? `
          <label class="media-dropzone" id="media-dropzone" style="margin-bottom:4px;">
            <span class="media-dropzone-icon">${ICONS.plus}</span>
            <span style="flex:1;">
              <strong style="color:var(--text-primary); display:block;">Перетащите аудио или видео сюда</strong>
              <span style="font-size:11.5px; color:var(--text-muted);">Поддерживаются MP3, OGG, WAV, WEBM, MP4 — определим тип автоматически</span>
            </span>
            <span class="btn btn-outline btn-sm">Выбрать файл</span>
            <input type="file" id="media-file-input" accept="audio/*,video/*" style="display:none;" />
          </label>
          ${
            ui.recordedPreviewUrl
              ? ui.recordedType === 'circle'
                ? `<div style="display:flex; justify-content:center; padding:8px 0;"><div class="rec-circle-frame"><video class="rec-circle-video" src="${escapeHtml(ui.recordedPreviewUrl)}" controls playsinline loop></video></div></div>`
                : `<audio class="rec-audio-preview" src="${escapeHtml(ui.recordedPreviewUrl)}" controls></audio>`
              : ''
          }
        `
            : `
          <div class="recorder-pane">
            <div class="rec-studio-header">
              <span class="rec-timer-pill" id="rec-timer-pill">${timerLabel} / ${maxLabel}</span>
              ${
                ui.studioMode === 'circle'
                  ? `
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <button class="btn btn-outline btn-sm" type="button" id="rec-preview-cam-btn" ${ui.isRecording ? 'disabled' : ''}>
                    ${ui.isCameraPreviewOn ? 'Камера активна' : 'Включить камеру'}
                  </button>
                  <button class="btn btn-outline btn-sm" type="button" id="rec-flip-cam-btn" ${ui.isRecording ? 'disabled' : ''}>
                    ${ui.cameraFacingMode === 'user' ? 'Камера: Фронт' : 'Камера: Тыл'}
                  </button>
                  <button class="btn btn-outline btn-sm" type="button" id="rec-mirror-btn">
                    ${ui.mirrorCamera ? 'Зеркало: ВКЛ' : 'Зеркало: ВЫКЛ'}
                  </button>
                </div>
              `
                  : `<span style="font-size:11.5px; color:var(--text-muted);">Шумоподавление микрофона включено</span>`
              }
            </div>

            ${
              ui.availableMics.length > 0 || (ui.studioMode === 'circle' && ui.availableCams.length > 0)
                ? `
              <div class="rec-device-row">
                <div>
                  <label class="field-label" for="rec-mic-select">Микрофон</label>
                  <select class="widget-input" id="rec-mic-select" ${ui.isRecording ? 'disabled' : ''}>
                    <option value="">По умолчанию (система)</option>
                    ${ui.availableMics.map((m) => `<option value="${escapeHtml(m.id)}" ${ui.selectedMicId === m.id ? 'selected' : ''}>${escapeHtml(m.label)}</option>`).join('')}
                  </select>
                </div>
                ${
                  ui.studioMode === 'circle'
                    ? `
                  <div>
                    <label class="field-label" for="rec-cam-select">Камера</label>
                    <select class="widget-input" id="rec-cam-select" ${ui.isRecording ? 'disabled' : ''}>
                      <option value="">Фронтальная по умолчанию</option>
                      ${ui.availableCams.map((c) => `<option value="${escapeHtml(c.id)}" ${ui.selectedCamId === c.id ? 'selected' : ''}>${escapeHtml(c.label)}</option>`).join('')}
                    </select>
                  </div>
                `
                    : ''
                }
              </div>
            `
                : ''
            }

            ${
              ui.studioMode === 'circle'
                ? `
              <div class="rec-circle-frame ${ui.isRecording ? 'is-recording' : ''}">
                ${
                  ui.isRecording || ui.isCameraPreviewOn
                    ? `<video id="rec-live-video" class="rec-circle-video ${ui.mirrorCamera ? 'is-mirrored' : ''}" autoplay muted playsinline></video>`
                    : ui.recordedPreviewUrl && ui.recordedType === 'circle'
                      ? `<video id="rec-play-video" class="rec-circle-video ${ui.mirrorCamera ? 'is-mirrored' : ''}" src="${escapeHtml(ui.recordedPreviewUrl)}" controls playsinline loop></video>`
                      : `<div class="rec-circle-placeholder">${ICONS.video}<span>Нажмите «Включить камеру» или «Начать запись»</span></div>`
                }
              </div>
            `
                : ''
            }

            <div class="rec-voice-bar-wrap">
              <div class="rec-meter-bars" id="rec-meter-bars">
                ${waveHeights
                  .map(
                    (h) =>
                      `<span class="rec-meter-bar" data-base-h="${h}" style="height:${ui.isRecording ? h : 18}%;"></span>`
                  )
                  .join('')}
              </div>
            </div>

            ${
              ui.studioMode === 'voice' && ui.recordedPreviewUrl && !ui.isRecording
                ? `<audio class="rec-audio-preview" src="${escapeHtml(ui.recordedPreviewUrl)}" controls></audio>`
                : ''
            }

            <div class="rec-progress-track">
              <div class="rec-progress-fill ${ui.isRecording ? 'is-recording' : ''}" id="rec-progress-fill" style="width:${progressPct}%;"></div>
            </div>

            <div class="rec-controls-row">
              ${
                !ui.isRecording
                  ? `
                <button class="btn btn-primary btn-sm" type="button" id="rec-start-btn">
                  ${ui.studioMode === 'circle' ? ICONS.video : ICONS.mic}
                  <span>${ui.recordedPreviewUrl ? 'Перезаписать' : ui.studioMode === 'circle' ? 'Начать запись кружка' : 'Начать запись ГС'}</span>
                </button>
                ${
                  ui.recordedPreviewUrl
                    ? `<button class="btn btn-outline btn-sm" type="button" id="rec-clear-take-btn">Очистить дубль</button>`
                    : ''
                }
              `
                  : `
                <button class="btn btn-outline btn-sm" type="button" id="rec-pause-btn">
                  ${ui.isRecordPaused ? ICONS.play : ICONS.pause}
                  <span>${ui.isRecordPaused ? 'Продолжить' : 'Пауза'}</span>
                </button>
                <button class="btn btn-cyan btn-sm" type="button" id="rec-stop-btn">
                  ${ICONS.stop}
                  <span>Готово (${timerLabel})</span>
                </button>
                <button class="btn btn-danger-ghost btn-sm" type="button" id="rec-cancel-btn">Отмена</button>
              `
              }
            </div>

            <div class="rec-status-text ${ui.recorderStatusError ? 'is-error' : ''}" id="rec-status-text">
              ${escapeHtml(ui.recorderStatusText)}
            </div>

            <div style="display:flex; justify-content:center; margin-top:4px;">
              <label class="btn btn-outline btn-sm" style="cursor:pointer;">
                <span>${ui.studioMode === 'circle' ? 'Открыть системную камеру (если браузер блокирует)' : 'Открыть диктофон / файл устройства'}</span>
                <input
                  type="file"
                  id="rec-native-capture-input"
                  accept="${ui.studioMode === 'circle' ? 'video/*' : 'audio/*'}"
                  capture="${ui.studioMode === 'circle' ? 'user' : 'microphone'}"
                  style="display:none;"
                />
              </label>
            </div>
          </div>
        `
        }

        <form id="add-media-form" style="display:flex; flex-direction:column; gap:10px;">
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="med-type">Тип</label>
              <select class="widget-input" id="med-type">
                <option value="voice" ${ui.recordedType === 'voice' ? 'selected' : ''}>Голосовое (ГС)</option>
                <option value="circle" ${ui.recordedType === 'circle' ? 'selected' : ''}>Видео-кружок</option>
              </select>
            </div>
            <div>
              <label class="field-label" for="med-cat">Категория</label>
              <select class="widget-input" id="med-cat">
                ${snapshot.mediaCategories.map((c) => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="med-title">Название</label>
              <input class="widget-input" id="med-title" value="${escapeHtml(ui.recordedFileName ? (ui.recordedType === 'circle' ? `Кружок ${ui.recordedDuration}` : `ГС ${ui.recordedDuration}`) : '')}" placeholder="${ui.recordedType === 'circle' ? 'Например: Утренний кружок (или авто)' : 'Например: Тёплое ГС (или авто)'}" />
            </div>
            <div>
              <label class="field-label" for="med-group">Группа вариаций (анти-повтор)</label>
              <input class="widget-input" id="med-group" value="как_дела" placeholder="как_дела" />
            </div>
          </div>
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="med-trigger">Триггер для ИИ</label>
              <input class="widget-input" id="med-trigger" required value="Когда спрашивают как дела и настроение" placeholder="Когда спрашивают как дела" />
            </div>
            <div>
              <label class="field-label" for="med-transcript">Тезис / Расшифровка</label>
              <input class="widget-input" id="med-transcript" placeholder="Привет! Всё супер, записываю тебе лично..." />
            </div>
          </div>
          <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
            <span style="font-size:11.5px; color:var(--text-muted);">
              ${ui.recordedFileName ? `Файл готов: <code>${escapeHtml(ui.recordedFileName)}</code> (${escapeHtml(ui.recordedDuration)})` : 'Можно сохранить с записью или как шаблон'}
            </span>
            <button class="btn btn-primary btn-sm" type="submit" ${ui.isRecording ? 'disabled' : ''}>Сохранить в базу</button>
          </div>
        </form>
      </div>
    `
        : ''
    }

    <div class="traffic-panel" style="margin-bottom:16px;">
      <div class="traffic-panel-head">
        <h2 class="traffic-panel-title">Тестовый симулятор ИИ (прогрев + выбор медиа)</h2>
      </div>
      <form id="media-sim-form" style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
        <input class="widget-input" id="media-sim-input" placeholder="Напишите фразу от лица собеседника (напр.: Как дела?)" style="flex:1; min-width:220px;" value="Привет, как дела?" />
        <select class="widget-input" id="media-sim-contact" style="max-width:220px;">
          <option value="">Без привязки к истории контакта</option>
          ${snapshot.contacts.map((c) => `<option value="${c.id}">${escapeHtml(c.displayName)} (отпр: ${c.sentMediaHistory.length})</option>`).join('')}
        </select>
        <button class="btn btn-cyan btn-sm" type="submit">Проверить подбор ИИ</button>
      </form>
      ${
        ui.mediaSimResult
          ? `
        <div style="margin-top:10px; font-size:12.5px; color:var(--text-secondary);">
          Статус: <strong style="color:var(--accent-gold);">${escapeHtml(WARMUP_META[ui.mediaSimResult.warmupStatus].label)}</strong> ·
          Выбран файл: <strong style="color:var(--text-primary);">${escapeHtml(ui.mediaSimResult.mediaTitle || 'Подходящих не осталось (anti-repeat)')}</strong> ·
          ${escapeHtml(ui.mediaSimResult.reason)}
        </div>
      `
          : ''
      }
    </div>

    <div class="media-categories-list">
      ${snapshot.mediaCategories
        .map((cat) => {
          const items = snapshot.mediaItems.filter((m) => m.categoryId === cat.id);
          return `
            <section class="media-category ${cat.collapsed ? 'is-collapsed' : ''}" style="--cat-hex:${cat.accentHex};">
              <div class="media-category-header" data-toggle-media-cat="${cat.id}">
                <div class="media-category-left">
                  <span class="bio-group-chevron">${ICONS.chevronDown}</span>
                  <span class="media-cat-dot"></span>
                  <div>
                    <div class="media-cat-title-row">
                      <span class="media-cat-name">${escapeHtml(cat.name)}</span>
                      <span class="media-cat-count">${items.length}</span>
                    </div>
                    <div class="media-cat-rule">${escapeHtml(cat.aiRule)}</div>
                  </div>
                </div>
              </div>
              <div class="media-category-body">
                ${
                  items.length === 0
                    ? `<div class="media-empty-cat">В этой категории пока нет записей. Запишите ГС или кружок выше.</div>`
                    : `
                  <div class="media-items-grid">
                    ${items
                      .map((item) => {
                        const isPlaying = ui.playingMediaId === item.id;
                        const mediaUrl = localBlobPreviewUrls.get(item.id) || (item.storageKey && (item.storageKey.startsWith('blob:') || item.storageKey.startsWith('data:')) ? item.storageKey : null);
                        return `
                      <article class="media-item-card">
                        <div class="media-item-top">
                          <span class="media-type-badge ${item.type === 'voice' ? 'is-voice' : 'is-circle'}">
                            ${item.type === 'voice' ? 'ГС' : 'Кружок'}
                          </span>
                          <span class="media-duration-pill">${escapeHtml(item.duration)}</span>
                        </div>
                        <div class="media-preview-row">
                          ${
                            item.type === 'circle'
                              ? `
                            <div class="circle-preview-ring ${isPlaying ? 'is-playing' : ''}" data-preview-media-id="${item.id}" data-preview-media="${escapeHtml(item.title)}" title="Нажмите для воспроизведения">
                              ${
                                mediaUrl && isPlaying
                                  ? `<video class="circle-video-el" src="${escapeHtml(mediaUrl)}" playsinline loop data-circle-player="${item.id}"></video>`
                                  : `<div class="circle-placeholder-inner">${isPlaying ? ICONS.pause : ICONS.play}</div>`
                              }
                            </div>
                          `
                              : `
                            <button class="media-play-btn" type="button" data-preview-media-id="${item.id}" data-preview-media="${escapeHtml(item.title)}">
                              ${isPlaying ? ICONS.pause : ICONS.play}
                            </button>
                            <div class="voice-wave ${isPlaying ? 'is-playing' : ''}">
                              ${[36, 72, 54, 88, 62, 94, 48, 76, 40, 68].map((h, idx) => `<span class="voice-wave-bar" style="height:${h}%; animation-delay:${idx * 55}ms;"></span>`).join('')}
                            </div>
                          `
                          }
                          <div class="circle-meta-box" style="flex:1;">
                            <div class="media-item-title">${escapeHtml(item.title)}</div>
                            <div class="media-file-name">${escapeHtml(item.fileName)}${mediaUrl ? ' · запись готова' : ''}</div>
                          </div>
                        </div>
                        <div class="media-ai-box">
                          <span class="media-ai-label">Триггер ИИ</span>
                          <div class="media-ai-trigger">${escapeHtml(item.aiTrigger)}</div>
                          <div class="media-ai-transcript">«${escapeHtml(item.transcript)}»</div>
                        </div>
                        <div class="media-rotation-row">
                          <button type="button" class="rotation-badge ${item.antiRepeat ? 'is-on' : ''}" data-toggle-media-antirepeat="${item.id}">
                            ${ICONS.repeat}
                            <span>${item.antiRepeat ? 'Анти-повтор ВКЛ' : 'Повтор разрешён'}</span>
                          </button>
                          <span class="rotation-badge">${escapeHtml(item.variationGroup)}</span>
                        </div>
                        <div class="media-item-footer">
                          <select class="media-move-select" data-move-media-cat="${item.id}" aria-label="Категория">
                            ${snapshot.mediaCategories.map((c) => `<option value="${c.id}" ${c.id === item.categoryId ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
                          </select>
                          ${
                            mediaUrl
                              ? `<button type="button" class="icon-square-btn" data-download-media="${item.id}" title="Скачать файл">${ICONS.download}</button>`
                              : ''
                          }
                          <button type="button" class="icon-square-btn" data-delete-media="${item.id}" title="Удалить запись">${ICONS.trash}</button>
                        </div>
                      </article>
                    `;
                      })
                      .join('')}
                  </div>
                `
                }
              </div>
            </section>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderPostsWorkspace(accounts: Account[], postCampaigns: PostCampaignItem[]): string {
  const state = syncClient.getState();
  const caps = getCapabilitiesForRole(state.session.role);
  const op = state.roleSettings.operator;
  return `
    ${
      ui.postFormOpen
        ? `
      <div class="connection-wizard-panel" style="margin-bottom:16px; --card-rgb: 217, 167, 90;">
        <div class="wizard-header-row">
          <strong style="font-size:14.5px; color:var(--text-primary);">Выставить пост или рекламу</strong>
          <button class="icon-square-btn" type="button" id="close-add-post-btn" aria-label="Закрыть">✕</button>
        </div>
        <form id="add-post-form" style="display:flex; flex-direction:column; gap:10px;">
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="post-kind">Формат публикации</label>
              <select class="widget-input" id="post-kind">
                <option value="post">Обычный пост</option>
                <option value="ad">Реклама / Промо</option>
              </select>
            </div>
            <div>
              <label class="field-label" for="post-account">Аккаунт публикации</label>
              <select class="widget-input" id="post-account" required>
                ${accounts.map((a) => `<option value="${a.id}">${escapeHtml(a.name)} (${escapeHtml(PLATFORMS[a.platform].name)})</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="post-title">Заголовок</label>
              <input class="widget-input" id="post-title" required placeholder="Например: Вечерний пост / Промо-ссылка" />
            </div>
            <div>
              <label class="field-label" for="post-status">Режим выхода</label>
              <select class="widget-input" id="post-status">
                <option value="published">Опубликовать сразу</option>
                <option value="scheduled">Поставить в расписание</option>
              </select>
            </div>
          </div>
          <div>
            <label class="field-label" for="post-text">Текст поста / рекламного объявления</label>
            <textarea class="widget-textarea" id="post-text" rows="3" required placeholder="Текст для аудитории, призыв к действию..."></textarea>
          </div>
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="post-url">Ссылка / CTA (необязательно)</label>
              <input class="widget-input" id="post-url" value="${escapeHtml(state.session.role === 'operator' ? op.defaultTargetUrl : '')}" placeholder="https://..." />
            </div>
            <div>
              <label class="field-label" for="post-tag">Тег / UTM-метка</label>
              <input class="widget-input" id="post-tag" value="${escapeHtml(state.session.role === 'operator' ? op.defaultPromoTag : '')}" placeholder="#promo / UTM" />
            </div>
          </div>
          <div>
            <button class="btn btn-primary btn-sm" type="submit">Опубликовать пост / рекламу</button>
          </div>
        </form>
      </div>
    `
        : ''
    }

    <section class="cards-section-panel">
      ${
        postCampaigns.length === 0
          ? `<div class="media-empty-cat">Пока нет постов и рекламных кампаний — нажмите «Выставить пост / рекламу».</div>`
          : `
        <div class="cards-grid-3">
          ${postCampaigns
            .map((p) => {
              const plat = PLATFORMS[p.platform];
              const acc = accounts.find((a) => a.id === p.accountId);
              const statusLabel =
                p.status === 'published'
                  ? 'Опубликовано'
                  : p.status === 'scheduled'
                    ? 'Запланировано'
                    : 'На паузе';
              const modStatus = p.moderationStatus ?? 'approved';
              const modLabel =
                modStatus === 'pending'
                  ? 'На проверке'
                  : modStatus === 'rejected'
                    ? 'Отклонён'
                    : 'Одобрено';
              return `
                <article class="bio-card" style="--card-rgb:${plat.rgb}; --card-hex:${plat.hex};">
                  <div class="bio-card-top">
                    <div class="bio-card-head-row">
                      <span class="platform-badge" style="--plat-rgb:${plat.rgb};">
                        <span style="display:inline-flex; align-items:center; transform:scale(0.78);">${PLATFORM_ICONS[p.platform]}</span>
                        <span>${escapeHtml(plat.name)}</span>
                      </span>
                      <span class="status-pill ${p.status === 'published' ? 'is-active' : 'is-busy'}">
                        <span class="dot"></span>
                        <span>${escapeHtml(statusLabel)}</span>
                      </span>
                    </div>
                    <div class="bio-name-btn-row" style="margin-top:4px;">
                      <span class="bio-meta-line">${p.kind === 'ad' ? 'Реклама' : 'Пост'} · ${escapeHtml(modLabel)}${p.promoTag ? ` · ${escapeHtml(p.promoTag)}` : ''}</span>
                      ${acc ? `<button type="button" class="bio-name-btn" data-jump-account-card="${acc.id}" data-tooltip="Аккаунт · ${escapeHtml(PLATFORMS[acc.platform].name)}">${escapeHtml(acc.name)}</button>` : ''}
                    </div>
                    <div class="bio-card-name" style="margin-top:4px;">${escapeHtml(p.title)}</div>
                    <p class="bio-card-desc">${escapeHtml(p.text)}</p>
                    ${p.moderationNote ? `<div style="font-size:11px; color:var(--accent-gold);">${escapeHtml(p.moderationNote)}</div>` : ''}
                    ${p.targetUrl ? `<div style="font-size:11.5px; color:var(--accent-cyan); word-break:break-all;">${escapeHtml(p.targetUrl)}</div>` : ''}
                  </div>
                  <div class="bio-card-bottom">
                    <div class="bio-card-actions-row">
                      ${
                        caps.canModeratePosts && modStatus === 'pending'
                          ? `
                        <button class="btn btn-primary btn-sm" type="button" data-moderate-post="${p.id}" data-mod-decision="approved">Одобрить</button>
                        <button class="btn btn-danger-ghost btn-sm" type="button" data-moderate-post="${p.id}" data-mod-decision="rejected">Отклонить</button>
                      `
                          : `
                        <button class="bio-card-action-btn" type="button" data-toggle-post-status="${p.id}">
                          <span>${p.status === 'published' ? 'Пауза' : 'Опубликовать'}</span>
                        </button>
                      `
                      }
                      <button class="icon-square-btn" type="button" data-delete-post="${p.id}" title="Удалить публикацию">
                        ${ICONS.trash}
                      </button>
                    </div>
                  </div>
                </article>
              `;
            })
            .join('')}
        </div>
      `
      }
    </section>
  `;
}

function renderPostsTab(
  snapshot: ClientSnapshotState,
  accounts: Account[],
  postCampaigns: PostCampaignItem[]
): string {
  const byPlat = postCampaigns.filter((p) => p.platform === ui.platformFilter);
  const visible = byPlat.length > 0 ? byPlat : postCampaigns;

  const publishedCount = visible.filter((p) => p.moderationStatus === 'approved').length;
  const pubPct = visible.length > 0 ? Math.round((publishedCount / visible.length) * 100) : 100;

  return `
    ${renderV60Hero({
      kicker: `Кампании · ${PLATFORMS[ui.platformFilter].name}`,
      title: 'Посты и реклама',
      subtitle: `Публикация постов и рекламных кампаний через подключённые аккаунты (${visible.length})`,
      metrics: [
        { label: 'Кампаний', value: String(visible.length) },
        { label: 'Одобрено', value: String(publishedCount) },
        { label: 'Аккаунтов', value: String(accounts.length) },
      ],
      actionsHtml: `
        <button class="btn btn-primary btn-sm" type="button" id="toggle-add-post-btn">
          ${ICONS.plus}
          <span>${ui.postFormOpen ? 'Скрыть форму' : 'Выставить пост / рекламу'}</span>
        </button>
      `,
      ringPercent: pubPct,
      ringLabel: `${pubPct}%`,
      ringSub: 'Одобрено',
    })}

    ${renderDistributionBanner(snapshot, accounts.length)}
    ${renderOperatorParamsBanner(snapshot, accounts, postCampaigns)}

    ${renderPostsWorkspace(accounts, visible)}
  `;
}

function renderSettingsTab(snapshot: ClientSnapshotState): string {
  const role = snapshot.session.role;
  const isTech = role === 'tech_admin';
  const isOwner = role === 'owner';
  const isWorkerGl = role === 'worker_gl';
  const isGirl = role === 'girl';
  const isOperator = role === 'operator';
  const isAutomatedWorker = isWorkerGl || isGirl;
  const assigned = new Set(snapshot.session.assignedAccountIds);
  const rs = snapshot.roleSettings;

  return `
      ${renderV60Hero({
        kicker: 'Доступы и параметры',
        title: `Настройки · ${ROLE_LABELS[role]}`,
        subtitle: 'Права 5 ролей (Техадмин → Админ → Воркер гл / Девушки → Воркер) и параметры вашей роли',
        metrics: [
          { label: 'Текущая роль', value: ROLE_LABELS[role] },
          { label: 'Исполнитель', value: snapshot.session.displayName },
          { label: 'Аккаунтов в доступе', value: String(assigned.size || snapshot.accounts.length) },
        ],
        actionsHtml: `
          <button class="btn btn-danger-ghost" type="button" id="settings-reset-btn">Сбросить демо-данные</button>
        `,
        ringPercent: 100,
        ringLabel: '5 ролей',
        ringSub: 'Матрица',
      })}

      <div class="account-grid">
        <div class="account-card" style="--acc-rgb: 217, 167, 90;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${ICONS.shield}</div>
              <div>
                <div class="account-title">Роли и Матрица доступов</div>
                <div class="account-sub">Техадмин → Админ → Воркер гл & Девушки → Воркер</div>
              </div>
            </div>
          </div>

          <div>
            <span class="field-label">Активная роль</span>
            <div class="segmented-group">
              <button type="button" class="segmented-btn ${isTech ? 'is-active' : ''}" data-role-switch="tech_admin" style="--card-rgb: 83, 184, 150;">Техадмин</button>
              <button type="button" class="segmented-btn ${isOwner ? 'is-active' : ''}" data-role-switch="owner" style="--card-rgb: 217, 167, 90;">Админ</button>
              <button type="button" class="segmented-btn ${isWorkerGl ? 'is-active' : ''}" data-role-switch="worker_gl" style="--card-rgb: 110, 168, 214;">Воркер гл</button>
              <button type="button" class="segmented-btn ${isGirl ? 'is-active' : ''}" data-role-switch="girl" style="--card-rgb: 201, 100, 122;">Девушки</button>
              <button type="button" class="segmented-btn ${isOperator ? 'is-active' : ''}" data-role-switch="operator" style="--card-rgb: 148, 163, 184;">Воркер</button>
            </div>
          </div>

          <div style="font-size:12px; color:var(--text-secondary); line-height:1.5;">
            ${
                isTech
                  ? '<strong>Техадмин:</strong> главный уровень. Контролирует Админа, Воркеров гл, Девушек и Воркеров, настраивает промпты, нейросети, пул прокси, стоп-кран и ключи доступа.'
                  : isOwner
                    ? '<strong>Админ:</strong> видит Воркера гл, Девушек и Воркеров, трафик, модерацию постов и стабильность ИИ. Настройка промптов и нейросетей заблокирована.'
                    : isAutomatedWorker
                      ? '<strong>Воркер гл / Девушки (единые права):</strong> Профиль, Общение, Нейросеть, База, Настройки + вкладка контроля Воркеров.'
                      : '<strong>Воркер:</strong> только подключение аккаунтов и выставление постов/рекламы.'
            }
          </div>

          ${
            !isOperator
              ? `
            <div>
              <span class="field-label">Назначенные аккаунты для выбранного рабочего контура</span>
              <div class="chips-list">
                ${snapshot.accounts
                  .map(
                    (acc) => `
                  <button
                    type="button"
                    class="chip-toggle ${assigned.has(acc.id) ? 'is-on' : ''}"
                    style="--card-rgb: 110, 168, 214;"
                    data-toggle-assigned="${acc.id}"
                  >${escapeHtml(acc.name)}</button>
                `
                  )
                  .join('')}
              </div>
            </div>
          `
              : ''
          }
        </div>

        <div class="account-card" style="--acc-rgb: ${isTech ? '83, 184, 150' : isOwner ? '217, 167, 90' : isAutomatedWorker ? '110, 168, 214' : '148, 163, 184'};">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${ICONS.settings}</div>
              <div>
                <div class="account-title">${isAutomatedWorker ? 'Настройки «Воркер гл / Девушки» (единые права)' : `Настройки для роли «${escapeHtml(ROLE_LABELS[role])}»`}</div>
                <div class="account-sub">${isAutomatedWorker ? 'Единый рабочий контур: автоматизация ИИ, студия ГС, чаты и контроль воркеров' : 'Персональные параметры и правила рабочего контура'}</div>
              </div>
            </div>
          </div>

          ${
            isTech
              ? `
            <div class="account-fields">
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-tech-fallback" ${rs.techAdmin.globalModelFallback ? 'checked' : ''} />
                <span>Автоматический fallback на локальную персону при сбое AI API</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-tech-stopwords" ${rs.techAdmin.strictStopWordsGuard ? 'checked' : ''} />
                <span>Жёсткий системный фильтр стоп-слов для чатов и постов</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-tech-audit" ${rs.techAdmin.autoPromptAudit ? 'checked' : ''} />
                <span>Авто-аудит стабильности промптов и задержек каждые 15 мин</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--accent-red);">
                <input type="checkbox" id="rs-tech-killswitch" ${rs.techAdmin.automationPaused ? 'checked' : ''} />
                <span>СТОП-КРАН: глобальная пауза автоответов ИИ и постинга</span>
              </label>
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="rs-tech-fast-model">Модель для авто-Био (быстрая)</label>
                  <input class="widget-input is-mono" id="rs-tech-fast-model" value="${escapeHtml(rs.techAdmin.fastBioModel)}" />
                </div>
                <div>
                  <label class="field-label" for="rs-tech-vip-model">Модель для VIP-чатов</label>
                  <input class="widget-input is-mono" id="rs-tech-vip-model" value="${escapeHtml(rs.techAdmin.vipChatModel)}" />
                </div>
              </div>
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="rs-tech-temp">Базовая temperature ИИ</label>
                  <input class="widget-input is-mono" type="number" min="0" max="2" step="0.1" id="rs-tech-temp" value="${rs.techAdmin.defaultTemperature}" />
                </div>
                <div>
                  <label class="field-label" for="rs-tech-tokens">Макс. токенов ответа</label>
                  <input class="widget-input is-mono" type="number" min="64" max="2000" step="16" id="rs-tech-tokens" value="${rs.techAdmin.maxPromptTokens}" />
                </div>
              </div>
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="rs-tech-quota">Суточная квота токенов команды</label>
                  <input class="widget-input is-mono" type="number" min="10000" step="5000" id="rs-tech-quota" value="${rs.techAdmin.dailyTokenQuota}" />
                </div>
                <div>
                  <label class="field-label" for="rs-tech-global-stop">Глобальный стоп-лист (через запятую)</label>
                  <input class="widget-input" id="rs-tech-global-stop" value="${escapeHtml(rs.techAdmin.globalStopWords.join(', '))}" />
                </div>
              </div>
              <div>
                <label class="field-label" for="rs-tech-bio-prompt">Промпт авто-анализа Био собеседника</label>
                <input class="widget-input" id="rs-tech-bio-prompt" value="${escapeHtml(rs.techAdmin.bioPromptTemplate)}" />
              </div>
            </div>
          `
              : isOwner
                ? `
            <div class="account-fields">
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-owner-rebalance" ${rs.owner.autoRebalanceChats ? 'checked' : ''} />
                <span>Автобалансировка новых входящих диалогов между воркерами</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-owner-alert" ${rs.owner.alertOnConversionDrop ? 'checked' : ''} />
                <span>Уведомлять при падении конверсии воркера ниже 25%</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-owner-approval" ${rs.owner.requirePostApproval ? 'checked' : ''} />
                <span>Премодерация постов и рекламы обычных Воркеров</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-owner-shifts" ${rs.owner.shiftRosterEnabled ? 'checked' : ''} />
                <span>Контроль смен и переназначение аккаунтов в ветках команды</span>
              </label>
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="rs-owner-sla">Целевой SLA ответа (сек)</label>
                  <input class="widget-input is-mono" type="number" min="5" max="300" id="rs-owner-sla" value="${rs.owner.targetReplySlaSec}" />
                </div>
                <div>
                  <label class="field-label" for="rs-owner-quota">Лимит команды (сообщ./день)</label>
                  <input class="widget-input is-mono" type="number" min="20" max="2000" id="rs-owner-quota" value="${rs.owner.maxTeamDailyQuota}" />
                </div>
              </div>
              <div>
                <label class="field-label" for="rs-owner-ready-alert">Алерт в «Пульс», если лид «Готов» ждёт (мин)</label>
                <input class="widget-input is-mono" type="number" min="1" max="120" id="rs-owner-ready-alert" value="${rs.owner.readyLeadAlertMinutes}" />
              </div>
              <div class="ai-persona-text" style="color:var(--accent-gold);">
                Настройка системных промптов, моделей и AI API заблокирована для Админа (доступно только Техадмину).
              </div>
            </div>
          `
                : `
            <div class="account-fields">
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="rs-aw-shift">Рабочий статус на смене</label>
                  <select class="widget-input" id="rs-aw-shift">
                    <option value="online" ${rs.automatedWorker.workerShiftStatus === 'online' ? 'selected' : ''}>Онлайн · Принимаю чаты</option>
                    <option value="busy" ${rs.automatedWorker.workerShiftStatus === 'busy' ? 'selected' : ''}>Занят в активных диалогах</option>
                    <option value="break" ${rs.automatedWorker.workerShiftStatus === 'break' ? 'selected' : ''}>Перерыв</option>
                  </select>
                </div>
                <div>
                  <label class="field-label" for="rs-aw-aimode">Режим ИИ по умолчанию</label>
                  <select class="widget-input" id="rs-aw-aimode">
                    <option value="autopilot" ${rs.automatedWorker.defaultAiMode === 'autopilot' ? 'selected' : ''}>Автоответ ИИ</option>
                    <option value="drafts" ${rs.automatedWorker.defaultAiMode === 'drafts' ? 'selected' : ''}>Черновики ИИ</option>
                    <option value="manual" ${rs.automatedWorker.defaultAiMode === 'manual' ? 'selected' : ''}>Только вручную</option>
                  </select>
                </div>
              </div>
              <div class="wizard-grid-2">
                <div>
                  <label class="field-label" for="rs-aw-camera">Камера студии кружков</label>
                  <select class="widget-input" id="rs-aw-camera">
                    <option value="user" ${rs.automatedWorker.studioDefaultCamera === 'user' ? 'selected' : ''}>Фронтальная (селфи)</option>
                    <option value="environment" ${rs.automatedWorker.studioDefaultCamera === 'environment' ? 'selected' : ''}>Основная (задняя)</option>
                  </select>
                </div>
                <div>
                  <label class="field-label" for="rs-aw-stoptopics">Личные стоп-темы образа</label>
                  <input class="widget-input" id="rs-aw-stoptopics" value="${escapeHtml(rs.automatedWorker.personalStopTopics)}" />
                </div>
              </div>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-aw-manual" ${rs.automatedWorker.manualOverridePausedAi ? 'checked' : ''} />
                <span>Работаю вручную (временно поставить автоответ ИИ на паузу)</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-aw-autoready" ${rs.automatedWorker.autoSendMediaOnReady ? 'checked' : ''} />
                <span>Автоподбор ГС/кружка из «Базы» при переходе лида в статус «Готов»</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-aw-subalerts" ${rs.automatedWorker.alertOnSubWorkerFailures ? 'checked' : ''} />
                <span>Уведомлять при слёте 2FA/прокси у подопечных Воркеров</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-aw-sound" ${rs.automatedWorker.soundNotifications ? 'checked' : ''} />
                <span>Звуковые оповещения о новых сообщениях и статусе «Готов»</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-aw-preview" ${rs.automatedWorker.autoPlayMediaPreview ? 'checked' : ''} />
                <span>Автоматическое превью записанных ГС и кружков</span>
              </label>
              <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--text-primary);">
                <input type="checkbox" id="rs-aw-compact" ${rs.automatedWorker.compactWorkspace ? 'checked' : ''} />
                <span>Компактное меню навигации (узкий сайдбар)</span>
              </label>
            </div>
          `
          }

          <div class="account-footer">
            <button class="btn btn-primary btn-sm" type="button" id="cfg-save-role-settings-btn">Сохранить настройки роли</button>
          </div>
        </div>

      <div class="account-card" style="--acc-rgb: 110, 168, 214;">
        <div class="account-card-head">
          <div class="account-card-id">
            <div class="account-icon-box">${ICONS.key}</div>
            <div>
              <div class="account-title">Синхронизация и Нативный Bridge</div>
              <div class="account-sub">Платформа: ${escapeHtml(platformCtx.platform)} · Tauri: ${platformCtx.isTauri ? 'Да' : 'Web fallback'}</div>
            </div>
          </div>
        </div>

        ${
          !isTech
            ? `<div class="media-empty-cat">Ключи API и настройка системного бриджа доступны только для роли <strong>Техадмин</strong>.</div>`
            : `
          <div class="account-fields">
            <div>
              <label class="field-label" for="cfg-backend-url">Backend URL</label>
              <input class="widget-input is-mono" id="cfg-backend-url" value="${escapeHtml(snapshot.backendUrl)}" />
            </div>
            <div>
              <label class="field-label" for="cfg-api-token">Токен сессии (пусто = локальный режим ролей; owner-demo-token)</label>
              <input class="widget-input is-mono" type="password" id="cfg-api-token" value="${escapeHtml(ui.savedApiToken)}" placeholder="Оставьте пустым или укажите owner-demo-token" />
            </div>
          </div>
          <div class="account-footer">
            <button class="btn btn-cyan btn-sm" type="button" id="cfg-save-sync-btn">Сохранить и переподключить</button>
            <button class="btn btn-outline btn-sm" type="button" id="cfg-test-notify-btn">Тест уведомления</button>
          </div>
        `
        }
      </div>

      <div class="account-card" style="--acc-rgb: 83, 184, 150; grid-column: 1 / -1;">
        <div class="account-card-head">
          <div class="account-card-id">
            <div class="account-icon-box">${ICONS.link}</div>
            <div>
              <div class="account-title">Официальные OAuth-приложения платформ</div>
              <div class="account-sub">Настройте Client ID и Secret один раз для входа в 1 клик через официальный сайт</div>
            </div>
          </div>
          <span class="bio-meta-line">${ui.oauthApps.filter((a) => a.configured).length}/${ui.oauthApps.length || 6} настроено</span>
        </div>
        ${
          !isTech
            ? `<div class="media-empty-cat">Управление системными OAuth-ключами доступно только для роли <strong>Техадмин</strong>.</div>`
            : `
          <div class="account-summary-list">
            ${ui.oauthApps
              .map(
                (entry) => `
              <div class="account-summary-row" style="flex-wrap:wrap;">
                <div style="display:flex; align-items:center; gap:10px; min-width:200px;">
                  <span>${PLATFORM_ICONS[entry.platform]}</span>
                  <div>
                    <strong style="color:var(--text-primary); font-size:13px;">${escapeHtml(entry.name)}</strong>
                    <div style="font-size:11.5px; color:var(--text-muted);">
                      ${
                        entry.configured
                          ? `Client ID: ${escapeHtml(entry.app?.clientId || '')}${entry.app?.hasClientSecret ? ' · Secret сохранён' : ''}`
                          : 'Не настроено'
                      }
                    </div>
                  </div>
                </div>
                <div style="display:flex; gap:8px; flex-wrap:wrap;">
                  <button class="btn btn-outline btn-sm" type="button" data-setup-oauth-platform="${entry.platform}">
                    ${entry.configured ? 'Изменить' : 'Настроить'}
                  </button>
                  <button class="btn btn-outline btn-sm" type="button" data-open-dev-portal="${entry.developerPortalUrl}">
                    Портал разработчика ${ICONS.external}
                  </button>
                </div>
              </div>
            `
              )
              .join('')}
          </div>
        `
        }
      </div>
    </div>
  `;
}

function renderTechAdminTab(snapshot: ClientSnapshotState): string {
  const adminViews = syncClient.getAdminSupervisorViews();
  const stability = syncClient.getAiStabilityReport();
  const expandedAdmin = ui.expandedAdminManagerId
    ? adminViews.find((v) => v.admin.id === ui.expandedAdminManagerId) ?? null
    : null;
  const editingAiWorker = ui.aiEditingWorkerId
    ? snapshot.aiWorkers.find((w) => w.id === ui.aiEditingWorkerId) ?? null
    : null;
  const killPaused = snapshot.roleSettings.techAdmin.automationPaused;
  const sub = ui.techSubSection;
  const healthyProxies = snapshot.proxyPool.filter((p) => p.status === 'healthy').length;
  const filteredAudit =
    ui.auditRoleFilter === 'all'
      ? snapshot.auditLog
      : snapshot.auditLog.filter((a) => a.actorRole === ui.auditRoleFilter);

  return `
    ${renderV60Hero({
      kicker: 'FAPMEN CONTROL CENTER · V60',
      title: 'Панель Техадмина · Главный контроль',
      subtitle: 'Команда, ключи ролей, пул прокси, стоп-кран, песочница ИИ, аудит-лог и JSON-бэкап',
      metrics: [
        { label: 'Админов', value: String(adminViews.length) },
        { label: 'Воркеров', value: `${snapshot.teamWorkers.length + snapshot.workerGlSeats.length + snapshot.girlSeats.length}` },
        { label: 'Пул прокси', value: `${healthyProxies}/${snapshot.proxyPool.length}` },
        { label: 'Задержка ИИ', value: `${stability.avgLatencyMs} мс` },
      ],
      actionsHtml: `
        <button class="btn ${killPaused ? 'btn-cyan' : 'btn-danger-ghost'} btn-sm" type="button" id="tech-killswitch-btn">
          <span>${killPaused ? 'Снять СТОП-КРАН' : 'СТОП-КРАН (Пауза ИИ и постов)'}</span>
        </button>
        <button class="btn btn-outline btn-sm" type="button" id="tech-toggle-add-admin-btn">
          ${ICONS.plus}
          <span>${ui.adminFormOpen ? 'Скрыть форму' : 'Добавить Админа'}</span>
        </button>
        <button class="btn btn-primary btn-sm" type="button" id="tech-open-ai-center-btn">
          ${ICONS.key}
          <span>${ui.aiProviderOpen ? 'Скрыть AI API' : `Настроить AI API (${snapshot.aiProvider.enabled && snapshot.aiProvider.hasApiKey ? escapeHtml(snapshot.aiProvider.model) : 'локально'})`}</span>
        </button>
      `,
      ringPercent: stability.clusterUptimePercent,
      ringLabel: `${stability.clusterUptimePercent}%`,
      ringSub: 'ИИ Кластер',
    })}

    ${renderDistributionBanner(snapshot, snapshot.accounts.length)}

    <div style="margin-bottom:16px;">
      <div class="segmented-group">
        <button type="button" class="segmented-btn ${sub === 'overview' ? 'is-active' : ''}" data-tech-sub="overview" style="--card-rgb: 83, 184, 150;">Обзор, Админы и ИИ</button>
        <button type="button" class="segmented-btn ${sub === 'infra' ? 'is-active' : ''}" data-tech-sub="infra" style="--card-rgb: 110, 168, 214;">Пул прокси (${snapshot.proxyPool.length}) и ключи</button>
        <button type="button" class="segmented-btn ${sub === 'ai' ? 'is-active' : ''}" data-tech-sub="ai" style="--card-rgb: 217, 167, 90;">A/B Песочница ИИ и версии (${snapshot.promptVersions.length})</button>
        <button type="button" class="segmented-btn ${sub === 'audit' ? 'is-active' : ''}" data-tech-sub="audit" style="--card-rgb: 148, 163, 184;">Аудит-лог (${snapshot.auditLog.length}) и Бэкап</button>
      </div>
    </div>

    ${
      ui.adminFormOpen
        ? `
      <div class="connection-wizard-panel" style="margin-bottom:16px; --card-rgb: 83, 184, 150;">
        <div class="wizard-header-row">
          <strong style="font-size:14.5px; color:var(--text-primary);">Новый Админ смены</strong>
          <button class="icon-square-btn" type="button" id="close-add-admin-btn" aria-label="Закрыть">✕</button>
        </div>
        <form id="add-admin-seat-form" style="display:flex; flex-direction:column; gap:10px;">
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="adm-name">Имя Админа</label>
              <input class="widget-input" id="adm-name" required placeholder="Например: Алексей · Админ" />
            </div>
            <div>
              <label class="field-label" for="adm-shift">Смена / Направление</label>
              <input class="widget-input" id="adm-shift" required value="Дневная смена · Команда и трафик" />
            </div>
          </div>
          <div>
            <label class="field-label" for="adm-notes">Заметка по ответственности</label>
            <input class="widget-input" id="adm-notes" placeholder="Какие воркеры и площадки на контроле..." />
          </div>
          <div>
            <button class="btn btn-primary btn-sm" type="submit">Создать Админа</button>
          </div>
        </form>
      </div>
    `
        : ''
    }

    ${ui.aiProviderOpen ? renderAiProviderFormPanel(snapshot) : ''}

    ${
      sub === 'infra'
        ? `
      <div class="account-grid">
        <div class="account-card" style="--acc-rgb: 110, 168, 214;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${ICONS.link}</div>
              <div>
                <div class="account-title">Пул прокси команды (${healthyProxies}/${snapshot.proxyPool.length} активно)</div>
                <div class="account-sub">Проверка пинга и автовыдача свободных прокси при подключении</div>
              </div>
            </div>
            <button class="btn btn-cyan btn-sm" type="button" id="check-proxy-pool-btn">Проверить пул</button>
          </div>
          <form id="add-proxy-pool-form" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
            <input class="widget-input is-mono" id="px-pool-url" required placeholder="socks5://user:pass@ip:port" style="flex:2; min-width:190px;" />
            <input class="widget-input" id="px-pool-label" placeholder="Метка (напр. DE-Mobile #5)" style="flex:1; min-width:130px;" />
            <button class="btn btn-primary btn-sm" type="submit">Добавить</button>
          </form>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${snapshot.proxyPool
              .map((px) => {
                const boundAcc = px.assignedAccountId
                  ? snapshot.accounts.find((a) => a.id === px.assignedAccountId)
                  : null;
                return `
                  <div class="account-summary-row" style="padding:8px 10px; border:1px solid var(--border-subtle); border-radius:var(--radius-sm);">
                    <div style="min-width:0; flex:1;">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                        <strong style="color:var(--text-primary); font-size:12.5px;">${escapeHtml(px.label)}</strong>
                        <span class="bio-meta-line">${px.latencyMs > 0 ? `${px.latencyMs} мс` : 'offline'} · ${boundAcc ? `Занят: ${escapeHtml(boundAcc.name)}` : 'Свободен'}</span>
                      </div>
                      <div class="is-mono" style="font-size:11px; color:var(--text-muted); margin-top:2px; word-break:break-all;">${escapeHtml(px.url)}</div>
                    </div>
                    <button class="icon-square-btn" type="button" data-remove-proxy="${px.id}" title="Удалить прокси">${ICONS.trash}</button>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="account-card" style="--acc-rgb: 217, 167, 90;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${ICONS.key}</div>
              <div>
                <div class="account-title">Ключи доступа по ролям (${snapshot.roleAccessKeys.length})</div>
                <div class="account-sub">Выдача персональных токенов для входа строго под выбранной ролью</div>
              </div>
            </div>
          </div>
          <form id="create-access-key-form" style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
            <select class="widget-input" id="key-role-select" style="max-width:165px;">
              <option value="owner">Админ</option>
              <option value="worker_gl">Воркер гл</option>
              <option value="girl">Девушки</option>
              <option value="operator">Воркер</option>
              <option value="tech_admin">Техадмин</option>
            </select>
            <input class="widget-input" id="key-label-input" placeholder="Кому выдан ключ..." style="flex:1; min-width:140px;" />
            <button class="btn btn-primary btn-sm" type="submit">Выпустить ключ</button>
          </form>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${snapshot.roleAccessKeys
              .map(
                (k) => `
              <div class="account-summary-row" style="padding:8px 10px; border:1px solid var(--border-subtle); border-radius:var(--radius-sm);">
                <div style="min-width:0; flex:1;">
                  <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                    <span class="bio-meta-line">${escapeHtml(ROLE_LABELS[k.role])}</span>
                    <strong style="color:var(--text-primary); font-size:12.5px;">${escapeHtml(k.label)}</strong>
                    <span class="status-pill ${k.active ? 'is-active' : 'is-bad'}" style="font-size:10.5px;"><span>${k.active ? 'Активен' : 'Отозван'}</span></span>
                  </div>
                  <div class="is-mono" style="font-size:11.5px; color:var(--accent-cyan); margin-top:3px;">${escapeHtml(k.token)}</div>
                </div>
                <button class="btn btn-outline btn-sm" type="button" data-toggle-access-key="${k.id}">
                  ${k.active ? 'Отозвать' : 'Включить'}
                </button>
              </div>
            `
              )
              .join('')}
          </div>
        </div>
      </div>
    `
        : sub === 'ai'
          ? `
      <div class="account-grid">
        <div class="account-card" style="--acc-rgb: 217, 167, 90;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${ICONS['ai-chat']}</div>
              <div>
                <div class="account-title">A/B Песочница тестирования промпта ИИ</div>
                <div class="account-sub">Проверка ответа, выбранной модели, токенов и стоп-слов без отправки в живые чаты</div>
              </div>
            </div>
          </div>
          <div class="account-fields">
            <div>
              <label class="field-label" for="sandbox-worker-select">Персона ИИ</label>
              <select class="widget-input" id="sandbox-worker-select">
                ${snapshot.aiWorkers.map((w) => `<option value="${w.id}" ${ui.sandboxWorkerId === w.id ? 'selected' : ''}>${escapeHtml(w.name)} · ${escapeHtml(w.roleTitle)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="field-label" for="sandbox-test-input">Тестовое сообщение клиента</label>
              <textarea class="widget-textarea" id="sandbox-test-input" rows="2">${escapeHtml(ui.sandboxInput)}</textarea>
            </div>
            <div style="display:flex; gap:8px;">
              <button class="btn btn-primary btn-sm" type="button" id="run-sandbox-test-btn">Прогнать тест ИИ</button>
            </div>
            ${
              ui.sandboxResult
                ? `
              <div class="ai-persona-box" style="margin-top:4px;">
                <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
                  <span class="bio-meta-line">Модель: ${escapeHtml(ui.sandboxResult.modelUsed)} · ${ui.sandboxResult.latencyMs} мс · ~${ui.sandboxResult.estTokens} ток.</span>
                  ${
                    ui.sandboxResult.stopWordsHit.length > 0
                      ? `<span class="status-pill is-bad">Стоп-слова: ${escapeHtml(ui.sandboxResult.stopWordsHit.join(', '))}</span>`
                      : `<span class="status-pill is-active">Стоп-слова: чисто</span>`
                  }
                </div>
                <div class="ai-persona-text" style="color:var(--text-primary);">${escapeHtml(ui.sandboxResult.reply)}</div>
              </div>
            `
                : ''
            }
          </div>
        </div>

        <div class="account-card" style="--acc-rgb: 83, 184, 150;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${ICONS.reset}</div>
              <div>
                <div class="account-title">История версий и откат системных промптов</div>
                <div class="account-sub">Автоматически сохраняется при каждом изменении системного промпта Техадмином</div>
              </div>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px;">
            ${
              snapshot.promptVersions.length === 0
                ? `<div class="media-empty-cat">История изменений пока пуста — отредактируйте системный промпт персоны.</div>`
                : snapshot.promptVersions
                    .map(
                      (pv) => `
                  <div class="account-summary-row" style="padding:8px 10px; border:1px solid var(--border-subtle); border-radius:var(--radius-sm); align-items:flex-start;">
                    <div style="min-width:0; flex:1;">
                      <strong style="color:var(--text-primary); font-size:12.5px;">${escapeHtml(pv.workerName)}</strong>
                      <span style="font-size:11px; color:var(--text-muted); margin-left:6px;">(${escapeHtml(pv.savedBy)})</span>
                      <div style="font-size:11.5px; color:var(--text-secondary); margin-top:3px;">${escapeHtml(pv.systemPrompt)}</div>
                    </div>
                    <button class="btn btn-outline btn-sm" type="button" data-rollback-prompt="${pv.id}">Откатить</button>
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </div>
      </div>
    `
          : sub === 'audit'
            ? `
      <div class="account-grid">
        <div class="account-card" style="--acc-rgb: 148, 163, 184; grid-column: 1 / -1;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${ICONS.shield}</div>
              <div>
                <div class="account-title">Системный аудит-лог команды (${filteredAudit.length})</div>
                <div class="account-sub">Все действия по ролям, подключениям, модерации и изменениям настроек</div>
              </div>
            </div>
            <div class="segmented-group">
              <button type="button" class="segmented-btn ${ui.auditRoleFilter === 'all' ? 'is-active' : ''}" data-audit-role-filter="all">Все</button>
              <button type="button" class="segmented-btn ${ui.auditRoleFilter === 'tech_admin' ? 'is-active' : ''}" data-audit-role-filter="tech_admin">Техадмин</button>
              <button type="button" class="segmented-btn ${ui.auditRoleFilter === 'owner' ? 'is-active' : ''}" data-audit-role-filter="owner">Админ</button>
              <button type="button" class="segmented-btn ${ui.auditRoleFilter === 'operator' ? 'is-active' : ''}" data-audit-role-filter="operator">Воркер</button>
            </div>
          </div>
          <div style="display:flex; flex-direction:column; gap:6px; max-height:300px; overflow:auto;">
            ${filteredAudit
              .map(
                (entry) => `
              <div class="account-summary-row" style="padding:7px 10px; border:1px solid var(--border-subtle); border-radius:var(--radius-sm);">
                <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                  <span class="bio-meta-line">${escapeHtml(ROLE_LABELS[entry.actorRole])}</span>
                  <strong style="color:var(--text-primary); font-size:12.5px;">${escapeHtml(entry.actorName)}</strong>
                  <span style="font-size:12px; color:var(--text-secondary);">${escapeHtml(entry.action)}</span>
                </div>
                <span class="bio-meta-line">${escapeHtml(entry.target)}</span>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <div class="account-card" style="--acc-rgb: 83, 184, 150; grid-column: 1 / -1;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${ICONS.download}</div>
              <div>
                <div class="account-title">Экспорт и импорт конфигурации (JSON-бэкап)</div>
                <div class="account-sub">Сохранение и восстановление ролей, промптов, пула прокси и ключей</div>
              </div>
            </div>
            <div style="display:flex; gap:8px; flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" type="button" id="tech-export-backup-btn">Выгрузить JSON</button>
              <button class="btn btn-outline btn-sm" type="button" id="tech-import-backup-btn">Восстановить из JSON</button>
            </div>
          </div>
          <textarea class="widget-textarea is-mono" id="tech-backup-json-box" rows="5" placeholder="Нажмите «Выгрузить JSON» или вставьте сюда сохранённый бэкап...">${escapeHtml(ui.backupExportText)}</textarea>
        </div>
      </div>
    `
            : `
    <div class="v60-bento-top">
      <div class="v60-bento-panel">
        <div class="traffic-panel-head">
          <span class="traffic-panel-title">Сводка команды и ИИ-инфраструктуры</span>
          <span class="badge-pill-green">${killPaused ? 'На паузе' : 'Штатный режим'}</span>
        </div>
        <div class="v60-bento-kpis">
          <div class="v60-bento-stat">
            <span class="v60-bento-stat-lbl">Админов в смене</span>
            <span class="v60-bento-stat-val">${adminViews.length}</span>
            <span class="v60-bento-stat-sub">Смены и аудит решений</span>
          </div>
          <div class="v60-bento-stat">
            <span class="v60-bento-stat-lbl">Воркеров в работе</span>
            <span class="v60-bento-stat-val">${snapshot.teamWorkers.length}</span>
            <span class="v60-bento-stat-sub">${snapshot.teamWorkers.filter((w) => w.status === 'online').length} онлайн сейчас</span>
          </div>
          <div class="v60-bento-stat">
            <span class="v60-bento-stat-lbl">Кластер ИИ</span>
            <span class="v60-bento-stat-val" style="color:var(--accent-mint);">${stability.clusterUptimePercent}%</span>
            <span class="v60-bento-stat-sub">Задержка ~${stability.avgLatencyMs} мс</span>
          </div>
        </div>
      </div>

      <div class="v60-accent-card">
        <div class="v60-accent-head">
          <span class="v60-accent-title">Активность сети</span>
          <span class="v60-accent-num">${healthyProxies}/${snapshot.proxyPool.length}</span>
        </div>
        <div class="v60-accent-bars">
          <div class="v60-accent-bar-row">
            <span>Прокси активны (${snapshot.proxyPool.length > 0 ? Math.round((healthyProxies / snapshot.proxyPool.length) * 100) : 0}%) · свободно ${snapshot.proxyPool.filter((p) => !p.assignedAccountId).length}</span>
            <div class="v60-accent-bar-track"><div class="v60-accent-bar-fill" style="width:${snapshot.proxyPool.length > 0 ? Math.round((healthyProxies / snapshot.proxyPool.length) * 100) : 0}%;"></div></div>
          </div>
          <div class="v60-accent-bar-row">
            <span>Обычные воркеры онлайн (${snapshot.teamWorkers.length > 0 ? Math.round((snapshot.teamWorkers.filter((w) => w.status === 'online').length / snapshot.teamWorkers.length) * 100) : 0}%)</span>
            <div class="v60-accent-bar-track"><div class="v60-accent-bar-fill" style="width:${snapshot.teamWorkers.length > 0 ? Math.round((snapshot.teamWorkers.filter((w) => w.status === 'online').length / snapshot.teamWorkers.length) * 100) : 0}%;"></div></div>
          </div>
        </div>
      </div>
    </div>

    <div class="section-divider">
      <span class="section-divider-label">
        <span>1. Отслеживание и управление Админами</span>
        <span class="section-divider-count">${adminViews.length}</span>
      </span>
      <span class="section-divider-line"></span>
    </div>

    <section class="cards-section-panel" style="margin-bottom:20px;">
      <div class="cards-grid-3">
        ${
          expandedAdmin
            ? (() => {
                const { admin, supervisedWorkers, totalAccounts, totalContacts, avgAiStabilityPercent } = expandedAdmin;
                const managedSet = new Set(admin.managedWorkerIds);
                return `
                  <article class="bio-card-expanded" style="--card-rgb: 83, 184, 150;">
                    <div class="expanded-header">
                      <div class="expanded-identity">
                        <div class="expanded-avatar">${escapeHtml(admin.name.slice(0, 2).toUpperCase())}</div>
                        <div>
                          <div class="expanded-title">Контроль Админа: ${escapeHtml(admin.name)} ${admin.blocked ? '(Заблокирован)' : ''}</div>
                          <div class="expanded-handle">${escapeHtml(admin.shiftLabel)} · Курирует ${supervisedWorkers.length} воркеров (${totalAccounts} акк., ${totalContacts} чатов)</div>
                        </div>
                      </div>
                      <div class="expanded-header-actions">
                        <button class="btn ${admin.blocked ? 'btn-primary' : 'btn-danger-ghost'} btn-sm" type="button" data-toggle-admin-block="${admin.id}">
                          ${admin.blocked ? 'Разблокировать' : 'Заблокировать'}
                        </button>
                        <button class="btn btn-cyan btn-sm" type="button" data-impersonate-owner>
                          Войти в панель Админа
                        </button>
                        <button class="icon-square-btn" type="button" data-collapse-admin-manager aria-label="Свернуть">✕</button>
                      </div>
                    </div>

                    <div style="margin-bottom:14px;">
                      <span class="field-label">Назначить команду этому Админу (перепривязка):</span>
                      <div class="chips-list">
                        ${[...snapshot.workerGlSeats, ...snapshot.girlSeats, ...snapshot.teamWorkers]
                          .map((tw) => {
                            const seatMeta = getWorkerSeatMeta(snapshot, tw.id);
                            return `
                          <button
                            type="button"
                            class="chip-toggle ${managedSet.has(tw.id) ? 'is-on' : ''}"
                            data-reassign-admin-worker="${tw.id}"
                            data-reassign-admin-id="${admin.id}"
                            data-tooltip="${escapeHtml(seatMeta.label)}"
                          >${escapeHtml(tw.name)}</button>
                        `;
                          })
                          .join('')}
                      </div>
                    </div>

                    <div class="worker-detail-kpis" style="margin-bottom:14px;">
                      <div class="traffic-avg-box">
                        <span class="traffic-avg-label">KPI смены</span>
                        <span class="traffic-avg-main" style="font-size:18px; color:var(--accent-mint);">${admin.kpiScore}%</span>
                        <span class="traffic-avg-sub">${admin.status === 'online' ? 'На линии' : 'Проверяет отчёты'}</span>
                      </div>
                      <div class="traffic-avg-box">
                        <span class="traffic-avg-label">Курируемых воркеров</span>
                        <span class="traffic-avg-main" style="font-size:18px;">${supervisedWorkers.length}</span>
                        <span class="traffic-avg-sub">${totalAccounts} аккаунтов под контролем</span>
                      </div>
                      <div class="traffic-avg-box">
                        <span class="traffic-avg-label">Чатов в смене</span>
                        <span class="traffic-avg-main" style="font-size:18px;">${totalContacts}</span>
                        <span class="traffic-avg-sub">Контроль без правки промптов ИИ</span>
                      </div>
                      <div class="traffic-avg-box">
                        <span class="traffic-avg-label">Стабильность ИИ у смены</span>
                        <span class="traffic-avg-main" style="font-size:18px; color:var(--accent-gold);">${avgAiStabilityPercent}%</span>
                        <span class="traffic-avg-sub">Срез по моделям воркеров</span>
                      </div>
                    </div>

                    <div class="worker-detail-split">
                      <div class="ai-persona-box">
                        <span class="ai-persona-section-label">Воркеры под управлением (${supervisedWorkers.length})</span>
                        ${supervisedWorkers
                          .map((sv) => {
                            const seatMeta = getWorkerSeatMeta(snapshot, sv.worker.id);
                            return `
                          <div class="account-summary-row" style="padding:8px 0; border-bottom:1px solid var(--border-subtle);">
                            <div>
                              <strong style="color:var(--text-primary); font-size:13px;">${escapeHtml(sv.worker.name)}</strong>
                              <span class="bio-meta-line" style="margin-left:6px;">${escapeHtml(seatMeta.label)}</span>
                              <div style="font-size:11.5px; color:var(--text-muted);">${sv.accounts.length} акк. · ${sv.contacts.length} чатов · ИИ: ${escapeHtml(sv.aiWorker?.name || '—')}</div>
                            </div>
                            <button class="btn btn-outline btn-sm" type="button" data-tech-jump-worker="${sv.worker.id}" data-tooltip="${escapeHtml(seatMeta.label)}">Открыть</button>
                          </div>
                        `;
                          })
                          .join('')}
                      </div>

                      <div class="ai-persona-box">
                        <span class="ai-persona-section-label">Журнал действий Админа</span>
                        ${admin.recentActions
                          .map(
                            (act) => `
                          <div class="ai-persona-text" style="padding:6px 0; border-bottom:1px solid var(--border-subtle);">
                            <strong style="color:var(--accent-gold);">[${escapeHtml(act.time)}]</strong> ${escapeHtml(act.text)}
                          </div>
                        `
                          )
                          .join('')}
                        ${admin.notes ? `<div class="ai-persona-text" style="color:var(--text-muted); margin-top:4px;">${escapeHtml(admin.notes)}</div>` : ''}
                      </div>
                    </div>
                  </article>
                `;
              })()
            : ''
        }

        ${adminViews
          .map(({ admin, supervisedWorkers, avgAiStabilityPercent }) => {
            const isOnline = admin.status === 'online' && !admin.blocked;
            return `
              <article class="bio-card" style="--card-rgb: 83, 184, 150;">
                <div class="bio-card-top">
                  <div class="bio-card-head-row">
                    <span class="status-pill ${admin.blocked ? 'is-bad' : isOnline ? 'is-active' : 'is-busy'}">
                      <span class="dot"></span>
                      <span>${admin.blocked ? 'Заблокирован' : isOnline ? 'Админ активен' : 'Проверяет смену'}</span>
                    </span>
                    <span class="bio-meta-line">KPI ${admin.kpiScore}% · ИИ ${avgAiStabilityPercent}%</span>
                  </div>
                  <div class="bio-card-identity">
                    <div class="bio-avatar">${escapeHtml(admin.name.slice(0, 2).toUpperCase())}</div>
                    <div class="bio-card-names">
                      <div class="bio-card-name">${escapeHtml(admin.name)}</div>
                      <div class="bio-card-handle">${escapeHtml(admin.shiftLabel)}</div>
                    </div>
                  </div>
                  <p class="bio-card-desc">${escapeHtml(admin.notes || 'Курирует смены воркеров.')}</p>
                </div>
                <div class="bio-card-bottom">
                  <div class="bio-name-btn-row">
                    ${
                      supervisedWorkers.length > 0
                        ? supervisedWorkers
                            .map((sv) => {
                              const seatMeta = getWorkerSeatMeta(snapshot, sv.worker.id);
                              return `<button type="button" class="bio-name-btn" data-tech-jump-worker="${sv.worker.id}" data-tooltip="${escapeHtml(seatMeta.label)}" aria-label="${escapeHtml(sv.worker.name)} — ${escapeHtml(seatMeta.label)}">${escapeHtml(sv.worker.name)}</button>`;
                            })
                            .join('')
                        : `<span class="bio-meta-line">Нет назначенных</span>`
                    }
                  </div>
                  <div class="bio-card-actions-row">
                    <button class="bio-card-action-btn" type="button" data-expand-admin-manager="${admin.id}">
                      ${ICONS.expand}
                      <span>Раскрыть</span>
                    </button>
                    <button class="icon-square-btn" type="button" data-impersonate-owner title="Открыть панель Админа">
                      ${ICONS.external}
                    </button>
                  </div>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    </section>

    <div class="section-divider">
      <span class="section-divider-label">
        <span>2. Отслеживание всех Воркеров и их ИИ-промптов</span>
        <span class="section-divider-count">${snapshot.teamWorkers.length}</span>
      </span>
      <span class="section-divider-line"></span>
    </div>

    <section class="cards-section-panel" style="margin-bottom:20px;">
      <div class="cards-grid-3">
        ${snapshot.teamWorkers
          .map((tw) => {
            const view = syncClient.getWorkerWorkspaceView(tw.id);
            const accCount = view?.accounts.length ?? 0;
            const chatCount = view?.contacts.length ?? 0;
            const aiName = view?.aiWorker?.name ?? 'Нейросеть';
            const isOnline = tw.status === 'online';
            return `
              <article class="bio-card" style="--card-rgb: 217, 167, 90;">
                <div class="bio-card-top">
                  <div class="bio-card-head-row">
                    <span class="status-pill ${isOnline ? 'is-active' : 'is-busy'}">
                      <span class="dot"></span>
                      <span>${isOnline ? 'Воркер активен' : 'В диалоге'}</span>
                    </span>
                    <span class="bio-meta-line">${accCount} акк. · ${chatCount} чатов</span>
                  </div>
                  <div class="bio-card-identity">
                    <div class="bio-avatar">${escapeHtml(tw.name.slice(0, 2).toUpperCase())}</div>
                    <div class="bio-card-names">
                      <div class="bio-card-name">${escapeHtml(tw.name)}</div>
                      <div class="bio-card-handle">${escapeHtml(tw.roleLabel)}</div>
                    </div>
                  </div>
                  <p class="bio-card-desc">${escapeHtml(view?.aiWorker?.systemPrompt || tw.notes || '')}</p>
                </div>
                <div class="bio-card-bottom">
                  ${
                    view?.aiWorker
                      ? `<div class="bio-name-btn-row"><button type="button" class="bio-name-btn" data-tech-edit-ai="${view.aiWorker.id}" data-tooltip="Нейросеть">${escapeHtml(aiName)}</button></div>`
                      : `<div class="bio-meta-line">${escapeHtml(aiName)}</div>`
                  }
                  <div class="bio-card-actions-row">
                    <button class="bio-card-action-btn" type="button" data-tech-jump-worker="${tw.id}" data-tooltip="Воркер">
                      ${ICONS.expand}
                      <span>Раскрыть воркера</span>
                    </button>
                    ${
                      view?.aiWorker
                        ? `<button class="icon-square-btn" type="button" data-tech-edit-ai="${view.aiWorker.id}" title="Настроить промпт и ИИ">${ICONS.key}</button>`
                        : ''
                    }
                  </div>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    </section>

    <div class="section-divider">
      <span class="section-divider-label">
        <span>3. Полный доступ к нейросетям и системным промптам (только Техадмин)</span>
        <span class="section-divider-count">${snapshot.aiWorkers.length}</span>
      </span>
      <span class="section-divider-line"></span>
    </div>

    ${ui.aiWorkerFormOpen && editingAiWorker ? renderAiWorkerFormPanel(snapshot, editingAiWorker, snapshot.accounts) : ''}

    <section class="cards-section-panel">
      <div class="cards-grid-3">
        ${snapshot.aiWorkers
          .map(
            (w) => `
          <article class="bio-card" style="--card-rgb: 110, 168, 214;">
            <div class="bio-card-top">
              <div class="bio-card-head-row">
                <span class="bio-meta-line">${escapeHtml(w.roleTitle)}</span>
              </div>
              <div class="bio-card-identity">
                <div class="bio-avatar">${escapeHtml(w.name.slice(0, 2).toUpperCase())}</div>
                <div class="bio-card-names">
                  <div class="bio-card-name">${escapeHtml(w.name)}</div>
                  <div class="bio-card-handle">Стиль: ${escapeHtml(w.speakingStyle)}</div>
                </div>
              </div>
              <p class="bio-card-desc">${escapeHtml(w.systemPrompt)}</p>
            </div>
            <div class="bio-card-bottom">
              <div class="bio-card-actions-row">
                <button class="bio-card-action-btn" type="button" data-tech-edit-ai="${w.id}">
                  ${ICONS.key}
                  <span>Настроить промпт / ИИ</span>
                </button>
              </div>
            </div>
          </article>
        `
          )
          .join('')}
      </div>
    </section>
  `
    }
  `;
}

function renderTeamRosterTab(
  snapshot: ClientSnapshotState,
  rosterKind: 'worker_gl' | 'girl' | 'worker' = 'worker',
  options?: { embeddedRegularIn?: 'worker_gl' | 'girl' }
): string {
  if ((rosterKind === 'worker_gl' || rosterKind === 'girl') && ui.rosterShowRegularWorkers) {
    return renderTeamRosterTab(snapshot, 'worker', { embeddedRegularIn: rosterKind });
  }

  const embeddedParent = options?.embeddedRegularIn;
  const seatList =
    rosterKind === 'worker_gl'
      ? snapshot.workerGlSeats
      : rosterKind === 'girl'
        ? snapshot.girlSeats
        : snapshot.teamWorkers;

  const meta =
    rosterKind === 'worker_gl'
      ? {
          title: 'Воркер гл · Воркеры с автоматизацией',
          subtitle:
            'Управление воркерами с автоматизацией (профиль, общение, нейросеть, база и доступ к вкладке Воркер)',
          addBtn: 'Добавить воркера гл',
          formTitle: 'Новый воркер гл (с автоматизацией)',
          roleDefault: 'Воркер гл · Автоматизация и диалоги',
          kpiLabel: 'Воркеров гл',
          cardRgb: '110, 168, 214',
          targetRole: 'worker_gl' as TeamRole,
          impersonateBtn: 'Войти как этот Воркер гл',
        }
      : rosterKind === 'girl'
        ? {
            title: 'Девушки',
            subtitle:
              'Карточки девушек (моделей): профили, чаты, нейросеть, база и контроль воркеров',
            addBtn: 'Добавить девушку',
            formTitle: 'Новая карточка девушки',
            roleDefault: 'Девушка · Профиль, чаты и База',
            kpiLabel: 'Девушек в команде',
            cardRgb: '201, 100, 122',
            targetRole: 'girl' as TeamRole,
            impersonateBtn: 'Войти как эта девушка',
          }
        : {
            title: 'Воркеры · Аккаунты, посты и реклама',
            subtitle:
              'Обычные воркеры занимаются подключением аккаунтов и выставлением постов или рекламы',
            addBtn: 'Добавить воркера',
            formTitle: 'Новый воркер (аккаунты и посты)',
            roleDefault: 'Воркер · Аккаунты и посты',
            kpiLabel: 'Обычных воркеров',
            cardRgb: '217, 167, 90',
            targetRole: 'operator' as TeamRole,
            impersonateBtn: 'Войти в интерфейс этого воркера',
          };

  const expandedSeat = ui.expandedTeamWorkerId
    ? seatList.find((w) => w.id === ui.expandedTeamWorkerId) ?? null
    : null;
  const expandedView = expandedSeat ? syncClient.getWorkerWorkspaceView(expandedSeat.id) : null;
  const caps = getCapabilitiesForRole(snapshot.session.role);
  const pendingModeration = snapshot.postCampaigns.filter((p) => p.moderationStatus === 'pending');
  const isSubAlertRole = snapshot.session.role === 'worker_gl' || snapshot.session.role === 'girl';
  const brokenWorkerAccounts = snapshot.accounts.filter((a) =>
    a.connectionState === 'challenge_required' ||
    a.connectionState === 'error' ||
    a.connectionState === 'rate_limited' ||
    a.connectionState === 'disconnected'
  );

  const onlineSeatCount = seatList.filter((w) => w.status === 'online').length;
  const seatPct = seatList.length > 0 ? Math.round((onlineSeatCount / seatList.length) * 100) : 0;

  return `
    ${renderV60Hero({
      kicker: `Команда · ${meta.kpiLabel}`,
      title: meta.title,
      subtitle: meta.subtitle,
      metrics: [
        { label: meta.kpiLabel, value: String(seatList.length) },
        { label: 'На линии', value: String(onlineSeatCount) },
        { label: 'Проблемы акк.', value: String(brokenWorkerAccounts.length) },
      ],
      actionsHtml: `
        <button class="btn btn-primary btn-sm" type="button" id="toggle-add-team-worker-btn">
          ${ICONS.plus}
          <span>${ui.teamWorkerFormOpen ? 'Закрыть форму' : meta.addBtn}</span>
        </button>
      `,
      ringPercent: seatPct,
      ringLabel: `${seatPct}%`,
      ringSub: 'Онлайн',
    })}

    ${renderDistributionBanner(snapshot, snapshot.accounts.length)}

    ${
      rosterKind === 'worker_gl' || rosterKind === 'girl' || embeddedParent
        ? (() => {
            const parentKind = embeddedParent ?? (rosterKind as 'worker_gl' | 'girl');
            const parentLabel = parentKind === 'worker_gl' ? `Воркеры гл (${snapshot.workerGlSeats.length})` : `Девушки (${snapshot.girlSeats.length})`;
            const parentRgb = parentKind === 'worker_gl' ? '110, 168, 214' : '201, 100, 122';
            const showingRegular = Boolean(embeddedParent);
            return `
              <div style="margin-bottom:14px;">
                <div class="segmented-group">
                  <button type="button" class="segmented-btn ${!showingRegular ? 'is-active' : ''}" data-roster-regular-tab="0" style="--card-rgb: ${parentRgb};">${escapeHtml(parentLabel)}</button>
                  <button type="button" class="segmented-btn ${showingRegular ? 'is-active' : ''}" data-roster-regular-tab="1" style="--card-rgb: 217, 167, 90;">Обычные воркеры (${snapshot.teamWorkers.length})</button>
                </div>
              </div>
            `;
          })()
        : ''
    }

    ${
      rosterKind === 'worker' && caps.canModeratePosts && pendingModeration.length > 0
        ? `
      <div class="account-card" style="--acc-rgb: 217, 167, 90; margin-bottom:16px;">
        <div class="account-card-head">
          <div class="account-card-id">
            <div class="account-icon-box">${ICONS.shield}</div>
            <div>
              <div class="account-title">Очередь модерации постов Воркеров (${pendingModeration.length})</div>
              <div class="account-sub">Одобрите или отклоните рекламные публикации обычных воркеров</div>
            </div>
          </div>
        </div>
        <div style="display:flex; flex-direction:column; gap:8px;">
          ${pendingModeration
            .map(
              (p) => `
            <div class="account-summary-row" style="padding:8px 10px; border:1px solid var(--border-subtle); border-radius:var(--radius-sm);">
              <div style="min-width:0; flex:1;">
                <strong style="color:var(--text-primary); font-size:12.5px;">${escapeHtml(p.title)}</strong>
                <span class="bio-meta-line" style="margin-left:6px;">${escapeHtml(p.authorName || 'Воркер')} · ${escapeHtml(PLATFORMS[p.platform].name)}</span>
                <div style="font-size:11.5px; color:var(--text-secondary); margin-top:2px;">${escapeHtml(p.text)}</div>
              </div>
              <div style="display:flex; gap:6px;">
                <button class="btn btn-primary btn-sm" type="button" data-moderate-post="${p.id}" data-mod-decision="approved">Одобрить</button>
                <button class="btn btn-danger-ghost btn-sm" type="button" data-moderate-post="${p.id}" data-mod-decision="rejected">Отклонить</button>
              </div>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    `
        : ''
    }

    ${
      rosterKind === 'worker' && isSubAlertRole && snapshot.roleSettings.automatedWorker.alertOnSubWorkerFailures && brokenWorkerAccounts.length > 0
        ? `
      <div class="account-card" style="--acc-rgb: 207, 91, 110; margin-bottom:16px;">
        <div class="account-card-head">
          <div class="account-card-id">
            <div class="account-icon-box">${ICONS.bell}</div>
            <div>
              <div class="account-title">Алерты по аккаунтам Воркеров (${brokenWorkerAccounts.length})</div>
              <div class="account-sub">Требуется подтверждение 2FA/QR, обновление прокси или переподключение</div>
            </div>
          </div>
        </div>
        <div class="chips-list">
          ${brokenWorkerAccounts
            .map(
              (a) =>
                `<span class="status-pill is-bad"><span class="dot"></span><span>${escapeHtml(a.name)} · ${escapeHtml(CONNECTION_STATE_LABELS[a.connectionState].label)}</span></span>`
            )
            .join('')}
        </div>
      </div>
    `
        : ''
    }

    <div class="kpi-grid">
      <div class="kpi-card" style="--kpi-rgb: ${meta.cardRgb};">
        <span class="kpi-label">${escapeHtml(meta.kpiLabel)}</span>
        <span class="kpi-value">${seatList.length}</span>
        <span class="kpi-trend">${seatList.filter((w) => w.status === 'online').length} на линии сейчас</span>
      </div>
      <div class="kpi-card" style="--kpi-rgb: 110, 168, 214;">
        <span class="kpi-label">Всего аккаунтов</span>
        <span class="kpi-value">${snapshot.accounts.length}</span>
        <span class="kpi-trend">${snapshot.accounts.filter((a) => a.connectionState === 'connected').length} подключено</span>
      </div>
      <div class="kpi-card" style="--kpi-rgb: 83, 184, 150;">
        <span class="kpi-label">Постов и реклам</span>
        <span class="kpi-value">${snapshot.postCampaigns.length}</span>
        <span class="kpi-trend">${snapshot.postCampaigns.filter((p) => p.status === 'published').length} опубликовано</span>
      </div>
      <div class="kpi-card" style="--kpi-rgb: 148, 163, 184;">
        <span class="kpi-label">Активных чатов</span>
        <span class="kpi-value">${snapshot.contacts.length}</span>
        <span class="kpi-trend">${snapshot.contacts.filter((c) => !c.aiPaused).length} на автоответе ИИ</span>
      </div>
    </div>

    ${
      ui.teamWorkerFormOpen
        ? `
      <div class="connection-wizard-panel" style="margin-bottom:16px; --card-rgb: ${meta.cardRgb};">
        <div class="wizard-header-row">
          <strong style="font-size:14.5px; color:var(--text-primary);">${escapeHtml(meta.formTitle)}</strong>
          <button class="icon-square-btn" type="button" id="close-add-team-worker-btn" aria-label="Закрыть">✕</button>
        </div>
        <form id="add-team-worker-form" data-roster-kind="${rosterKind}" style="display:flex; flex-direction:column; gap:10px;">
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="tw-name">Имя</label>
              <input class="widget-input" id="tw-name" required placeholder="Например: Максим" />
            </div>
            <div>
              <label class="field-label" for="tw-role">Специализация / Направление</label>
              <input class="widget-input" id="tw-role" value="${escapeHtml(meta.roleDefault)}" required />
            </div>
          </div>
          <div>
            <label class="field-label" for="tw-notes">Заметка</label>
            <input class="widget-input" id="tw-notes" placeholder="Какие площадки и задачи ведёт..." />
          </div>
          <div>
            <button class="btn btn-primary btn-sm" type="submit">Создать карточку</button>
          </div>
        </form>
      </div>
    `
        : ''
    }

    <section class="cards-section-panel">
      <div class="cards-grid-3">
        ${
          expandedView
            ? (() => {
                const { worker, accounts: wAccounts, contacts: wContacts, aiWorker } = expandedView;
                const assignedSet = new Set(worker.assignedAccountIds);
                const wAccIds = new Set(wAccounts.map((a) => a.id));
                const wPosts = snapshot.postCampaigns.filter((p) => wAccIds.has(p.accountId));
                const sub = ui.adminWorkerSubtab;
                const isRegularWorkersTab = rosterKind === 'worker';
                const showAcc = sub === 'all' || sub === 'accounts';
                const showPosts = sub === 'all' || sub === 'posts';
                const showChat = !isRegularWorkersTab && (sub === 'all' || sub === 'chats');
                const showAi = !isRegularWorkersTab && (sub === 'all' || sub === 'ai');
                const showMedia = !isRegularWorkersTab && (sub === 'all' || sub === 'media');
                const showWorkers = !isRegularWorkersTab && (sub === 'all' || sub === 'workers');

                return `
                  <article class="bio-card-expanded" style="--card-rgb: ${meta.cardRgb};">
                    <div class="expanded-header">
                      <div class="expanded-identity">
                        <div class="expanded-avatar">${escapeHtml(worker.name.slice(0, 2).toUpperCase())}</div>
                        <div>
                          <div class="expanded-title">${escapeHtml(worker.name)}</div>
                          <div class="expanded-handle">${escapeHtml(worker.roleLabel)} · Доступно: ${wAccounts.length} акк.${isRegularWorkersTab ? `, ${wPosts.length} постов` : `, ${wContacts.length} чатов`}</div>
                        </div>
                      </div>
                      <div class="expanded-header-actions">
                        <button class="btn btn-cyan btn-sm" type="button" data-impersonate-worker="${worker.id}" data-impersonate-role="${meta.targetRole}">
                          ${escapeHtml(meta.impersonateBtn)}
                        </button>
                        <button class="icon-square-btn" type="button" data-collapse-team-worker aria-label="Свернуть">✕</button>
                      </div>
                    </div>

                    <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:16px;">
                      <div class="segmented-group">
                        <button type="button" class="segmented-btn ${sub === 'all' ? 'is-active' : ''}" data-admin-subtab="all" style="--card-rgb: ${meta.cardRgb};">Всё доступное</button>
                        <button type="button" class="segmented-btn ${sub === 'accounts' ? 'is-active' : ''}" data-admin-subtab="accounts" style="--card-rgb: 110, 168, 214;">Аккаунты (${wAccounts.length})</button>
                        ${
                          isRegularWorkersTab
                            ? `<button type="button" class="segmented-btn ${sub === 'posts' ? 'is-active' : ''}" data-admin-subtab="posts" style="--card-rgb: 217, 167, 90;">Посты и реклама (${wPosts.length})</button>`
                            : `
                          <button type="button" class="segmented-btn ${sub === 'chats' ? 'is-active' : ''}" data-admin-subtab="chats" style="--card-rgb: 83, 184, 150;">Общение (${wContacts.length})</button>
                          <button type="button" class="segmented-btn ${sub === 'ai' ? 'is-active' : ''}" data-admin-subtab="ai" style="--card-rgb: 148, 163, 184;">Нейросеть</button>
                          <button type="button" class="segmented-btn ${sub === 'media' ? 'is-active' : ''}" data-admin-subtab="media" style="--card-rgb: 201, 100, 122;">База (${snapshot.mediaItems.length})</button>
                          <button type="button" class="segmented-btn ${sub === 'workers' ? 'is-active' : ''}" data-admin-subtab="workers" style="--card-rgb: 217, 167, 90;">Обычные воркеры (${snapshot.teamWorkers.length})</button>
                        `
                        }
                      </div>
                      ${
                        caps.canManageTeamShifts
                          ? `
                        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                          <select class="widget-input" data-set-worker-status="${worker.id}" style="width:auto; padding:5px 10px; font-size:12px;">
                            <option value="online" ${worker.status === 'online' ? 'selected' : ''}>Смена: Онлайн</option>
                            <option value="busy" ${worker.status === 'busy' ? 'selected' : ''}>Смена: Занят</option>
                            <option value="offline" ${worker.status === 'offline' ? 'selected' : ''}>Смена: Офлайн</option>
                          </select>
                          <select class="widget-input" data-assign-worker-ai="${worker.id}" style="width:auto; padding:5px 10px; font-size:12px;" title="Готовый пресет ИИ">
                            ${snapshot.aiWorkers.map((aw) => `<option value="${aw.id}" ${worker.aiWorkerId === aw.id ? 'selected' : ''}>Пресет ИИ: ${escapeHtml(aw.name)}</option>`).join('')}
                          </select>
                        </div>
                      `
                          : `<span style="font-size:12px; color:var(--text-muted);">${escapeHtml(worker.notes || 'Управление рабочим пространством')}</span>`
                      }
                    </div>

                    ${
                      showAcc
                        ? `
                      <div class="section-divider">
                        <span class="section-divider-label">
                          <span>1. Подключённые аккаунты</span>
                          <span class="section-divider-count">${wAccounts.length}</span>
                        </span>
                        <span class="section-divider-line"></span>
                      </div>
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; margin-bottom:12px;">
                        <div style="flex:1; min-width:240px;">
                          <span class="field-label">Назначенные аккаунты для «${escapeHtml(worker.name)}»:</span>
                          <div class="chips-list">
                            ${snapshot.accounts
                              .map(
                                (acc) => `
                              <button
                                type="button"
                                class="chip-toggle ${assignedSet.has(acc.id) ? 'is-on' : ''}"
                                data-assign-tw-account="${acc.id}"
                                data-assign-tw-id="${worker.id}"
                              >${escapeHtml(acc.name)} (${escapeHtml(PLATFORMS[acc.platform].name)})</button>
                            `
                              )
                              .join('')}
                          </div>
                        </div>
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                          <button class="btn official-login-btn btn-sm" type="button" id="quick-official-login-btn">
                            ${PLATFORM_ICONS[ui.platformFilter]}
                            <span>Войти через ${escapeHtml(PLATFORMS[ui.platformFilter].name)}</span>
                            ${ICONS.external}
                          </button>
                          <button class="btn btn-primary btn-sm" type="button" id="open-new-wizard-btn">
                            ${ICONS.plus}
                            <span>Подключить аккаунт</span>
                          </button>
                        </div>
                      </div>
                      ${ui.wizardOpen ? renderWizardPanel(snapshot) : ''}
                      <div class="cards-grid-3" style="margin-bottom:18px;">
                        ${wAccounts.map((acc) => renderAccountCard(acc)).join('')}
                        <button class="bio-add-placeholder" type="button" id="placeholder-new-wizard-btn">
                          ${ICONS.plus}
                          <span>Добавить аккаунт</span>
                        </button>
                      </div>
                    `
                        : ''
                    }

                    ${
                      isRegularWorkersTab && showPosts
                        ? `
                      <div class="section-divider">
                        <span class="section-divider-label">
                          <span>2. Посты и реклама воркера</span>
                          <span class="section-divider-count">${wPosts.length}</span>
                        </span>
                        <span class="section-divider-line"></span>
                      </div>
                      <div style="display:flex; justify-content:flex-end; margin-bottom:12px;">
                        <button class="btn btn-primary btn-sm" type="button" id="toggle-add-post-btn">
                          ${ICONS.plus}
                          <span>${ui.postFormOpen ? 'Скрыть форму' : 'Выставить пост / рекламу'}</span>
                        </button>
                      </div>
                      ${renderPostsWorkspace(wAccounts.length > 0 ? wAccounts : snapshot.accounts, wPosts)}
                    `
                        : ''
                    }

                    ${
                      showChat
                        ? `
                      <div class="section-divider">
                        <span class="section-divider-label">
                          <span>2. Общение воркера (полное управление диалогами и био)</span>
                          <span class="section-divider-count">${wContacts.length}</span>
                        </span>
                        <span class="section-divider-line"></span>
                      </div>
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
                        <div style="display:flex; gap:8px; flex-wrap:wrap;">
                          <button class="btn btn-outline btn-sm" type="button" id="toggle-inbound-sim-btn">Тест входящего (ИИ)</button>
                          <button class="btn btn-primary btn-sm" type="button" id="toggle-add-contact-btn">
                            ${ICONS.plus}
                            <span>Добавить контакт</span>
                          </button>
                        </div>
                        <div class="segmented-group">
                          <button type="button" class="segmented-btn ${ui.chatViewMode === 'grid' ? 'is-active' : ''}" data-chat-view="grid" style="--card-rgb: 110, 168, 214;">Сетка</button>
                          <button type="button" class="segmented-btn ${ui.chatViewMode === 'kanban' ? 'is-active' : ''}" data-chat-view="kanban" style="--card-rgb: 201, 100, 122;">Воронка</button>
                        </div>
                      </div>
                      <div style="margin-bottom:18px;">
                        ${renderChatControlsAndCards(wAccounts, wContacts, true)}
                      </div>
                    `
                        : ''
                    }

                    ${
                      showAi
                        ? `
                      <div class="section-divider">
                        <span class="section-divider-label">
                          <span>3. Нейросеть воркера (${snapshot.session.role === 'tech_admin' ? 'полное управление промптами и API' : 'только просмотр — настройка у Техадмина'})</span>
                        </span>
                        <span class="section-divider-line"></span>
                      </div>
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
                        <span style="font-size:12px; color:var(--text-muted);">
                          ${
                            snapshot.session.role === 'tech_admin'
                              ? 'Техадмин может редактировать системные промпты, характер, стиль и AI API этого воркера.'
                              : 'Админ может просматривать диалоги нейросети, но редактирование промптов и настроек ИИ доступно только Техадмину.'
                          }
                        </span>
                        ${
                          snapshot.session.role === 'tech_admin'
                            ? `
                          <div style="display:flex; gap:8px; flex-wrap:wrap;">
                            <button class="btn btn-outline btn-sm" type="button" id="toggle-ai-provider-btn">
                              ${ICONS.key}
                              <span>${ui.aiProviderOpen ? 'Скрыть API' : snapshot.aiProvider.enabled && snapshot.aiProvider.hasApiKey ? `API: ${escapeHtml(snapshot.aiProvider.model)}` : 'Подключить AI API'}</span>
                            </button>
                            ${
                              aiWorker
                                ? `
                              <button class="btn btn-primary btn-sm" type="button" id="edit-active-worker-btn">
                                <span>${ui.aiWorkerFormOpen ? 'Закрыть настройку' : 'Настроить характер / промпт'}</span>
                              </button>
                            `
                                : ''
                            }
                          </div>
                        `
                            : `<span class="bio-tag-secondary">🔒 Настройка ИИ и промптов — только Техадмин</span>`
                        }
                      </div>
                      ${renderAiChatTab(
                        snapshot,
                        wAccounts,
                        wContacts,
                        aiWorker ? [aiWorker] : snapshot.aiWorkers,
                        { embedded: true }
                      )}
                    `
                        : ''
                    }

                    ${
                      showMedia
                        ? `
                      <div class="section-divider" style="margin-top:18px;">
                        <span class="section-divider-label">
                          <span>4. База воркера</span>
                          <span class="section-divider-count">${snapshot.mediaItems.length}</span>
                        </span>
                        <span class="section-divider-line"></span>
                      </div>
                      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; margin-bottom:12px;">
                        <span style="font-size:12px; color:var(--text-muted);">
                          Запись голосовых сообщений и видео-кружков воркера с анти-повтором и отправкой в чаты.
                        </span>
                        <button class="btn btn-primary btn-sm" type="button" id="toggle-add-media-btn">
                          ${ICONS.plus}
                          <span>${ui.mediaFormOpen ? 'Скрыть студию' : 'Записать ГС / Кружок'}</span>
                        </button>
                      </div>
                      ${renderMediaTab(snapshot, wAccounts, { embedded: true })}
                    `
                        : ''
                    }

                    ${
                      showWorkers
                        ? `
                      <div class="section-divider" style="margin-top:18px;">
                        <span class="section-divider-label">
                          <span>5. Обычные воркеры (аккаунты и посты)</span>
                          <span class="section-divider-count">${snapshot.teamWorkers.length}</span>
                        </span>
                        <span class="section-divider-line"></span>
                      </div>
                      <div class="cards-grid-3" style="margin-top:10px;">
                        ${snapshot.teamWorkers
                          .map((rw) => {
                            const rwAccIds = new Set(rw.assignedAccountIds);
                            const rwAccs = snapshot.accounts.filter((a) => rwAccIds.has(a.id));
                            const rwPosts = snapshot.postCampaigns.filter((p) => rwAccIds.has(p.accountId));
                            const rwOnline = rw.status === 'online';
                            return `
                              <article class="bio-card" style="--card-rgb: 217, 167, 90;">
                                <div class="bio-card-top">
                                  <div class="bio-card-head-row">
                                    <span class="status-pill ${rwOnline ? 'is-active' : 'is-busy'}">
                                      <span class="dot"></span>
                                      <span>${rwOnline ? 'На линии' : 'Занят'}</span>
                                    </span>
                                    <span class="bio-meta-line">${rwAccs.length} акк. · ${rwPosts.length} постов</span>
                                  </div>
                                  <div class="bio-card-identity">
                                    <div class="bio-avatar">${escapeHtml(rw.name.slice(0, 2).toUpperCase())}</div>
                                    <div class="bio-card-names">
                                      <div class="bio-card-name">${escapeHtml(rw.name)}</div>
                                      <div class="bio-card-handle">${escapeHtml(rw.roleLabel)}</div>
                                    </div>
                                  </div>
                                  <p class="bio-card-desc">${escapeHtml(rw.notes || 'Подключение аккаунтов и публикации.')}</p>
                                </div>
                                <div class="bio-card-bottom">
                                  <div class="bio-card-actions-row">
                                    <button class="bio-card-action-btn" type="button" data-tech-jump-worker="${rw.id}">
                                      ${ICONS.expand}
                                      <span>Открыть воркера</span>
                                    </button>
                                    <button class="icon-square-btn" type="button" data-impersonate-worker="${rw.id}" data-impersonate-role="operator" title="Войти как обычный воркер">
                                      ${ICONS.external}
                                    </button>
                                  </div>
                                </div>
                              </article>
                            `;
                          })
                          .join('')}
                      </div>
                    `
                        : ''
                    }
                  </article>
                `;
              })()
            : ''
        }

        ${seatList
          .map((tw) => {
            const view = syncClient.getWorkerWorkspaceView(tw.id);
            const accCount = view?.accounts.length ?? 0;
            const chatCount = view?.contacts.length ?? 0;
            const wAccSet = new Set(tw.assignedAccountIds);
            const postCount = snapshot.postCampaigns.filter((p) => wAccSet.has(p.accountId)).length;
            const aiName = view?.aiWorker?.name ?? 'Нейросеть';
            const isOnline = tw.status === 'online';

            return `
              <article class="bio-card" style="--card-rgb: ${meta.cardRgb};">
                <div class="bio-card-top">
                  <div class="bio-card-head-row">
                    <span class="status-pill ${isOnline ? 'is-active' : 'is-busy'}">
                      <span class="dot"></span>
                      <span>${isOnline ? 'На линии' : 'Занят'}</span>
                    </span>
                    <span class="bio-meta-line">${accCount} акк. · ${rosterKind === 'worker' ? `${postCount} постов` : `${chatCount} чатов`}</span>
                  </div>
                  <div class="bio-card-identity">
                    <div class="bio-avatar">${escapeHtml(tw.name.slice(0, 2).toUpperCase())}</div>
                    <div class="bio-card-names">
                      <div class="bio-card-name">${escapeHtml(tw.name)}</div>
                      <div class="bio-card-handle">${escapeHtml(tw.roleLabel)}</div>
                    </div>
                  </div>
                  <p class="bio-card-desc">${escapeHtml(tw.notes || view?.aiWorker?.speakingStyle || 'Работает с назначенными площадками.')}</p>
                </div>
                <div class="bio-card-bottom">
                  <div class="bio-name-btn-row">
                    ${
                      rosterKind !== 'worker' && view?.aiWorker
                        ? `<button type="button" class="bio-name-btn" data-jump-worker-sub="${tw.id}" data-jump-subtab="ai" data-tooltip="Нейросеть">${escapeHtml(aiName)}</button>`
                        : ''
                    }
                    ${(view?.accounts ?? [])
                      .slice(0, 2)
                      .map(
                        (a) =>
                          `<button type="button" class="bio-name-btn" data-jump-worker-account="${a.id}" data-jump-worker-id="${tw.id}" data-tooltip="Аккаунт · ${escapeHtml(PLATFORMS[a.platform].name)}">${escapeHtml(a.name)}</button>`
                      )
                      .join('')}
                    ${rosterKind === 'worker' && (view?.accounts ?? []).length === 0 ? `<span class="bio-meta-line">${postCount} постов</span>` : ''}
                  </div>
                  <div class="bio-card-actions-row">
                    <button class="bio-card-action-btn" type="button" data-expand-team-worker="${tw.id}" data-tooltip="${rosterKind === 'worker_gl' ? 'Воркер гл' : rosterKind === 'girl' ? 'Девушка' : 'Воркер'}">
                      ${ICONS.expand}
                      <span>Раскрыть</span>
                    </button>
                    <button class="icon-square-btn" type="button" data-impersonate-worker="${tw.id}" data-impersonate-role="${meta.targetRole}" title="${escapeHtml(meta.impersonateBtn)}">
                      ${ICONS.external}
                    </button>
                  </div>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    </section>
  `;
}

function renderAdminWorkersTab(snapshot: ClientSnapshotState): string {
  return renderTeamRosterTab(snapshot, 'worker');
}

function resolveActiveAiWorker(aiWorkers: AiWorkerProfile[]): AiWorkerProfile | null {
  return (ui.activeWorkerId ? aiWorkers.find((w) => w.id === ui.activeWorkerId) : undefined) ?? aiWorkers[0] ?? null;
}

function renderAiProviderFormPanel(snapshot: ClientSnapshotState): string {
  const provider = snapshot.aiProvider;
  const apiReady = Boolean(provider.enabled && provider.hasApiKey);
  return `
      <div class="connection-wizard-panel" style="margin-bottom:16px; --card-rgb: 110, 168, 214;">
        <div class="wizard-header-row">
          <div>
            <strong style="font-size:14.5px; color:var(--text-primary);">Подключение нейросети по API (OpenAI-compatible)</strong>
            <p style="font-size:12px; color:var(--text-muted); margin-top:3px;">
              Поддерживается OpenAI, OpenRouter, Groq, локальный Ollama/LM Studio. Если API выключен — работает локальная персона для всех чатов.
            </p>
          </div>
          <span class="conn-state-badge ${apiReady ? 'is-connected' : 'is-disconnected'}">
            <span class="dot"></span>
            <span>${apiReady ? `API активен (${escapeHtml(provider.model)})` : 'Локальный режим'}</span>
          </span>
        </div>
        <form id="ai-provider-form" style="display:flex; flex-direction:column; gap:10px;">
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="ai-prov-name">Провайдер</label>
              <input class="widget-input" id="ai-prov-name" value="${escapeHtml(provider.providerName)}" placeholder="OpenAI / OpenRouter / Ollama" />
            </div>
            <div>
              <label class="field-label" for="ai-prov-url">Base URL (до /v1)</label>
              <input class="widget-input is-mono" id="ai-prov-url" value="${escapeHtml(provider.apiUrl)}" placeholder="https://api.openai.com/v1" />
            </div>
          </div>
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="ai-prov-model">Модель</label>
              <input class="widget-input is-mono" id="ai-prov-model" value="${escapeHtml(provider.model)}" placeholder="gpt-4o-mini" />
            </div>
            <div>
              <label class="field-label" for="ai-prov-key">API Key (${provider.hasApiKey ? `сохранён: ${escapeHtml(provider.maskedApiKey || '***')}` : 'не задан'})</label>
              <input class="widget-input is-mono" type="password" id="ai-prov-key" placeholder="${provider.hasApiKey ? 'Оставьте пустым, чтобы не менять ключ' : 'sk-...'}" />
            </div>
          </div>
          <div class="wizard-grid-2" style="align-items:center;">
            <div>
              <label class="field-label" for="ai-prov-temp">Креативность (temperature: ${provider.temperature})</label>
              <input class="widget-input is-mono" type="number" min="0" max="2" step="0.1" id="ai-prov-temp" value="${provider.temperature}" />
            </div>
            <label style="display:flex; align-items:center; gap:8px; font-size:12.5px; color:var(--accent-mint); font-weight:600; margin-top:14px;">
              <input type="checkbox" id="ai-prov-enabled" ${provider.enabled ? 'checked' : ''} />
              <span>Отправлять ответы во все чаты через внешний AI API</span>
            </label>
          </div>
          <div style="display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
            <button class="btn btn-primary btn-sm" type="submit">Сохранить настройки API</button>
            <button class="btn btn-cyan btn-sm" type="button" id="ai-provider-test-btn">Проверить подключение API</button>
            ${
              ui.aiProviderTestResult
                ? `<span style="font-size:12px; color:var(--text-secondary);">${escapeHtml(ui.aiProviderTestResult)}</span>`
                : ''
            }
          </div>
        </form>
      </div>
    `;
}

function renderAiWorkerFormPanel(
  snapshot: ClientSnapshotState,
  editingWorker: AiWorkerProfile,
  accounts: Account[]
): string {
  const isTechAdmin = snapshot.session.role === 'tech_admin';
  return `
      <div class="connection-wizard-panel" style="margin-bottom:16px; --card-rgb: 148, 163, 184;">
        <div class="wizard-header-row">
          <strong style="font-size:14.5px; color:var(--text-primary);">Настройка характера, стиля и промпта нейросети: ${escapeHtml(editingWorker.name)}</strong>
          <button class="icon-square-btn" type="button" id="close-worker-form-btn" aria-label="Закрыть">✕</button>
        </div>
        <form id="ai-worker-form" style="display:flex; flex-direction:column; gap:10px;">
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="wrk-name">Отображаемое имя</label>
              <input class="widget-input" id="wrk-name" required value="${escapeHtml(editingWorker.name)}" placeholder="Например: Вика" />
            </div>
            <div>
              <label class="field-label" for="wrk-role">Роль</label>
              <input class="widget-input" id="wrk-role" required value="${escapeHtml(editingWorker.roleTitle)}" placeholder="Единый ИИ-ассистент для всех чатов" />
            </div>
          </div>
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="wrk-mood">Текущее настроение</label>
              <input class="widget-input" id="wrk-mood" value="${escapeHtml(editingWorker.mood)}" />
            </div>
            <div>
              <label class="field-label" for="wrk-account">Охват</label>
              <select class="widget-input" id="wrk-account">
                <option value="">Распределена на все чаты и аккаунты</option>
                ${accounts.map((a) => `<option value="${a.id}" ${editingWorker.linkedAccountId === a.id ? 'selected' : ''}>${escapeHtml(a.name)} (${escapeHtml(PLATFORMS[a.platform].name)})</option>`).join('')}
              </select>
            </div>
          </div>
          <div>
            <label class="field-label" for="wrk-life">О жизни и бэкграунде (что рассказывает о себе)</label>
            <textarea class="widget-textarea" id="wrk-life" rows="2">${escapeHtml(editingWorker.lifeBackstory)}</textarea>
          </div>
          <div class="wizard-grid-2">
            <div>
              <label class="field-label" for="wrk-traits">Характер</label>
              <textarea class="widget-textarea" id="wrk-traits" rows="2">${escapeHtml(editingWorker.characterTraits)}</textarea>
            </div>
            <div>
              <label class="field-label" for="wrk-style">Стиль речи и хобби (через запятую)</label>
              <input class="widget-input" id="wrk-style" value="${escapeHtml(editingWorker.speakingStyle)}" style="margin-bottom:6px;" />
              <input class="widget-input" id="wrk-hobbies" value="${escapeHtml(editingWorker.hobbies.join(', '))}" />
            </div>
          </div>
          ${
            isTechAdmin
              ? `
            <div>
              <label class="field-label" for="wrk-sysprompt">Системный промпт для API (доступно Техадмину)</label>
              <input class="widget-input" id="wrk-sysprompt" value="${escapeHtml(editingWorker.systemPrompt)}" />
            </div>
          `
              : `<input type="hidden" id="wrk-sysprompt" value="${escapeHtml(editingWorker.systemPrompt)}" />`
          }
          <div style="display:flex; gap:10px;">
            <button class="btn btn-primary btn-sm" type="submit">Сохранить изменения</button>
          </div>
        </form>
      </div>
    `;
}

function renderAiChatTab(
  snapshot: ClientSnapshotState,
  accounts: Account[],
  contacts: Contact[],
  aiWorkers: AiWorkerProfile[],
  options?: { embedded?: boolean }
): string {
  const embedded = Boolean(options?.embedded);
  const role = snapshot.session.role;
  const isTechAdmin = role === 'tech_admin';
  const isOwnerLocked = role === 'owner';
  const canEditPersona = isTechAdmin || role === 'worker_gl' || role === 'girl';
  const primaryWorker = resolveActiveAiWorker(aiWorkers);
  const activeContact = ui.activeAiContactId
    ? contacts.find((c) => c.id === ui.activeAiContactId) ?? null
    : null;
  const editingWorker = ui.aiEditingWorkerId
    ? aiWorkers.find((w) => w.id === ui.aiEditingWorkerId) ?? primaryWorker
    : null;
  const messages = primaryWorker ? snapshot.aiChats[primaryWorker.id] ?? [] : [];
  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant') ?? null;
  const provider = snapshot.aiProvider;
  const apiReady = Boolean(provider.enabled && provider.hasApiKey);
  const activeChatsCount = contacts.filter((c) => !c.aiPaused).length;
  const pausedChatsCount = contacts.length - activeChatsCount;

  const starters = [
    'Расскажи немного о своей жизни',
    'Какой у тебя характер?',
    'Как проходит твой день?',
    'Какие у тебя увлечения и привычки?',
    'Покажи свой стиль общения во всех чатах',
  ];

  const aiDistPct = contacts.length > 0 ? Math.round((activeChatsCount / contacts.length) * 100) : 0;
  return `
    ${
      embedded
        ? ''
        : `
      ${renderV60Hero({
        kicker: `ИИ-ассистент · ${apiReady ? provider.model : 'Локальный движок'}`,
        title: 'Нейросеть · Распределение по чатам',
        subtitle: `Общение полностью распределяется на все подключённые чаты (${activeChatsCount}/${contacts.length} активно) · Подключение через API`,
        metrics: [
          { label: 'Активно в чатах', value: `${activeChatsCount}/${contacts.length}` },
          { label: 'Пауза', value: String(pausedChatsCount) },
          { label: 'Персона', value: primaryWorker ? primaryWorker.name : '—' },
        ],
        actionsHtml: `
          ${
            isTechAdmin
              ? `
            <button class="btn btn-outline" type="button" id="toggle-ai-provider-btn">
              ${ICONS.key}
              <span>${ui.aiProviderOpen ? 'Скрыть API' : apiReady ? `API: ${escapeHtml(provider.model)}` : 'Подключить AI API'}</span>
            </button>
          `
              : ''
          }
          ${
            primaryWorker && canEditPersona
              ? `
            <button class="btn btn-primary" type="button" id="edit-active-worker-btn">
              <span>${ui.aiWorkerFormOpen ? 'Закрыть настройку' : isTechAdmin ? 'Настроить промпты и ИИ' : 'Настроить характер ИИ'}</span>
            </button>
          `
              : ''
          }
        `,
        ringPercent: aiDistPct,
        ringLabel: `${aiDistPct}%`,
        ringSub: 'Чатов',
      })}

      ${renderDistributionBanner(snapshot, accounts.length)}
    `
    }

    ${ui.aiProviderOpen && isTechAdmin ? renderAiProviderFormPanel(snapshot) : ''}

    ${ui.aiWorkerFormOpen && editingWorker && canEditPersona ? renderAiWorkerFormPanel(snapshot, editingWorker, accounts) : ''}

    <div class="ai-chat-layout">
      <aside class="ai-workers-sidebar">
        <div class="ai-workers-panel">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
            <strong style="font-size:13.5px; color:var(--text-primary);">Все чаты (${contacts.length})</strong>
            <span class="bio-meta-line">${activeChatsCount} авто</span>
          </div>

          <button type="button" class="ai-worker-item ${activeContact === null ? 'is-active' : ''}" data-select-ai-contact="">
            <span class="ai-worker-avatar" style="background:var(--accent-espresso); color:#fff7ee;">${ICONS.chat}</span>
            <span class="ai-worker-meta">
              <span class="ai-worker-name" style="display:block;">Все чаты (общее распределение)</span>
              <span class="ai-worker-role" style="display:block;">Активно в ${activeChatsCount} из ${contacts.length} диалогов</span>
            </span>
          </button>

          ${
            pausedChatsCount > 0
              ? `
            <button class="btn btn-cyan btn-sm" type="button" id="enable-ai-all-chats-btn" style="width:100%;">
              Включить ИИ во всех чатах (${pausedChatsCount} на паузе)
            </button>
          `
              : ''
          }

          ${contacts
            .map((c) => {
              const plat = PLATFORMS[c.platform];
              const linked = accounts.find((a) => a.id === c.linkedAccountId);
              const isSelected = activeContact?.id === c.id;
              return `
                <button type="button" class="ai-worker-item ${isSelected ? 'is-active' : ''}" data-select-ai-contact="${c.id}">
                  <span class="ai-worker-avatar" style="background:rgba(${plat.rgb}, 0.2); border-color:rgba(${plat.rgb}, 0.45); color:rgb(${plat.rgb});">${escapeHtml(c.displayName.slice(0, 2).toUpperCase())}</span>
                  <span class="ai-worker-meta">
                    <span class="ai-worker-name" style="display:block;">${escapeHtml(c.displayName)}</span>
                    <span class="ai-worker-role" style="display:block;">${escapeHtml(plat.name)}${linked ? ` · ${escapeHtml(linked.name)}` : ''}</span>
                  </span>
                  <span class="status-pill ${c.aiPaused ? 'is-busy' : 'is-active'}" style="font-size:10px; padding:2px 7px;">
                    <span>${c.aiPaused ? 'Пауза' : 'Авто'}</span>
                  </span>
                </button>
              `;
            })
            .join('')}
        </div>

        ${
          primaryWorker
            ? `
          <div class="ai-workers-panel">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
              <strong style="font-size:13.5px; color:var(--text-primary);">Характер ИИ для всех чатов</strong>
              ${
                isOwnerLocked
                  ? `<span class="bio-meta-line">Только чтение</span>`
                  : `<button class="btn btn-outline btn-sm" type="button" id="edit-active-worker-panel-btn">Изменить</button>`
              }
            </div>
            <div class="ai-persona-box">
              <span class="ai-persona-section-label">Характер</span>
              <div class="ai-persona-text">${escapeHtml(primaryWorker.characterTraits)}</div>
            </div>
            <div class="ai-persona-box">
              <span class="ai-persona-section-label">О жизни</span>
              <div class="ai-persona-text">${escapeHtml(primaryWorker.lifeBackstory)}</div>
            </div>
            <div class="ai-persona-box">
              <span class="ai-persona-section-label">Стиль и увлечения</span>
              <div class="ai-persona-text">${escapeHtml(primaryWorker.speakingStyle)}</div>
              <div class="bio-meta-line" style="margin-top:4px;">
                ${primaryWorker.hobbies.map((h) => escapeHtml(h)).join(' · ')}
              </div>
            </div>
          </div>
        `
            : ''
        }
      </aside>

      <section class="ai-chat-panel">
        ${
          primaryWorker
            ? `
          <div class="ai-chat-header">
            <div style="display:flex; align-items:center; gap:11px; min-width:0;">
              <span class="ai-worker-avatar" style="background:var(--accent-espresso); color:#fff7ee;">${activeContact ? escapeHtml(activeContact.displayName.slice(0, 2).toUpperCase()) : ICONS['ai-chat']}</span>
              <div style="min-width:0;">
                <strong style="font-size:15px; color:var(--text-primary); display:block;">
                  ${activeContact ? `${escapeHtml(activeContact.displayName)} · ${escapeHtml(PLATFORMS[activeContact.platform].name)}` : `Нейросеть (${escapeHtml(primaryWorker.name)})`}
                </strong>
                <span style="font-size:12px; color:var(--text-muted); display:block;">
                  ${activeContact ? `Статус: ${escapeHtml(WARMUP_META[activeContact.warmupStatus].label)} · ${activeContact.aiPaused ? 'ИИ на паузе' : 'ИИ отвечает автоматически'}` : `Распределена на все чаты (${activeChatsCount}/${contacts.length}) · Настроение: ${escapeHtml(primaryWorker.mood)}`}
                </span>
              </div>
            </div>
            <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
              ${
                activeContact
                  ? `
                <button class="btn btn-outline btn-sm" type="button" data-toggle-aipause="${activeContact.id}">
                  ${activeContact.aiPaused ? 'Включить ИИ в чате' : 'Пауза ИИ'}
                </button>
                <button class="btn btn-outline btn-sm" type="button" data-jump-chat="${activeContact.id}">Открыть в «Общение»</button>
              `
                  : ''
              }
              <span class="conn-state-badge ${apiReady ? 'is-connected' : 'is-authorizing'}">
                <span class="dot"></span>
                <span>${apiReady ? `API: ${escapeHtml(provider.model)}` : 'Локальный движок'}</span>
              </span>
              <button class="btn btn-outline btn-sm" type="button" id="clear-worker-chat-btn">Очистить</button>
            </div>
          </div>

          ${
            activeContact
              ? `
            <div class="ai-persona-box" style="flex-direction:row; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px;">
              <div style="min-width:0; flex:1;">
                <span class="ai-persona-section-label">Последнее сообщение в чате (${escapeHtml(activeContact.handle)})</span>
                <div class="ai-persona-text">${escapeHtml(activeContact.lastMessagePreview || activeContact.warmupReason)}</div>
              </div>
              ${
                lastAssistantMsg
                  ? `<button class="btn btn-cyan btn-sm" type="button" data-send-ai-to-contact="${activeContact.id}">Отправить ответ ИИ в этот чат</button>`
                  : ''
              }
            </div>
          `
              : ''
          }

          <div class="ai-chat-feed" id="ai-chat-feed">
            ${
              messages.length === 0
                ? `<div class="media-empty-cat">Чат пуст. Спросите нейросеть о жизни, характере или проверьте ответ для всех чатов!</div>`
                : messages
                    .map(
                      (msg) => `
                  <article class="ai-bubble ${msg.role === 'user' ? 'is-user' : 'is-assistant'}">
                    <div>${escapeHtml(msg.content)}</div>
                    <div class="ai-bubble-meta">
                      <span>${msg.role === 'user' ? 'Вы' : escapeHtml(primaryWorker.name)}</span>
                      <span>${msg.role === 'assistant' ? (msg.source === 'api' ? `API · ${escapeHtml(msg.model || provider.model)}` : 'Нейросеть · Все чаты') : ''}</span>
                    </div>
                  </article>
                `
                    )
                    .join('')
            }
          </div>

          <div class="ai-starters-row">
            ${starters
              .map(
                (q) =>
                  `<button type="button" class="ai-starter-chip" data-ai-starter="${escapeHtml(q)}">${escapeHtml(q)}</button>`
              )
              .join('')}
          </div>

          <form id="ai-chat-form" class="ai-chat-composer">
            <input
              class="widget-input"
              id="ai-chat-input"
              placeholder="${activeContact ? `Тест ответа для ${escapeHtml(activeContact.displayName)} или вопрос нейросети...` : 'Напишите нейросети — например: «Расскажи о своей жизни и характере»...'}"
              ${ui.aiChatSending ? 'disabled' : ''}
            />
            <button class="btn btn-primary" type="submit" ${ui.aiChatSending ? 'disabled' : ''}>
              <span>${ui.aiChatSending ? 'Думает...' : 'Отправить'}</span>
            </button>
          </form>
        `
            : `<div class="media-empty-cat">Профиль нейросети не найден.</div>`
        }
      </section>
    </div>
  `;
}

function renderTabBadge(
  tabId: AppTab,
  snapshot: ClientSnapshotState,
  accountsCount: number,
  contactsCount: number,
  postsCount: number
): string {
  switch (tabId) {
    case 'tech-panel':
      return `<span class="nav-count-pill">${snapshot.adminSeats.length + snapshot.teamWorkers.length}</span>`;
    case 'worker-gl':
      return `<span class="nav-count-pill">${snapshot.workerGlSeats.length}</span>`;
    case 'girls':
      return `<span class="nav-count-pill">${snapshot.girlSeats.length}</span>`;
    case 'admin-workers':
      return `<span class="nav-count-pill">${snapshot.teamWorkers.length}</span>`;
    case 'profile':
      return `<span class="nav-count-pill">${accountsCount}</span>`;
    case 'chat':
      return `<span class="nav-count-pill">${contactsCount}</span>`;
    case 'media':
      return `<span class="nav-count-pill">${snapshot.mediaItems.length}</span>`;
    case 'posts':
      return `<span class="nav-count-pill">${postsCount}</span>`;
    case 'traffic':
      return `<span class="status-dot is-online"></span>`;
    default:
      return '';
  }
}

function renderSidebarQuickActions(snapshot: ClientSnapshotState): string {
  const role = snapshot.session.role;
  const healthyProxies = snapshot.proxyPool.filter((p) => p.status === 'healthy').length;
  const pendingPosts = snapshot.postCampaigns.filter((p) => p.moderationStatus === 'pending').length;

  if (role === 'tech_admin') {
    return `
      <div class="sb-quick-actions">
        <button class="nav-item is-primary-pill" type="button" id="sb-quick-connect-btn" data-tooltip="Подключить аккаунт">
          <span class="nav-item-icon">${ICONS.plus}</span>
          <span class="nav-item-label">Подключить аккаунт</span>
        </button>
        <button class="nav-item" type="button" id="sb-quick-posts-btn" data-tooltip="Посты / Реклама">
          <span class="nav-item-icon">${ICONS.posts}</span>
          <span class="nav-item-label">Посты / Реклама</span>
          <span class="nav-item-meta"><span class="nav-count-pill">${snapshot.postCampaigns.length}</span></span>
        </button>
        <button class="nav-item" type="button" id="sb-quick-proxy-btn" data-tooltip="Пул прокси">
          <span class="nav-item-icon">${ICONS.link}</span>
          <span class="nav-item-label">Пул прокси</span>
          <span class="nav-item-meta"><span class="nav-count-pill">${healthyProxies}/${snapshot.proxyPool.length}</span></span>
        </button>
      </div>
    `;
  }

  if (role === 'owner') {
    return `
      <div class="sb-quick-actions">
        <button class="nav-item is-primary-pill" type="button" id="sb-quick-connect-btn" data-tooltip="Подключить аккаунт">
          <span class="nav-item-icon">${ICONS.plus}</span>
          <span class="nav-item-label">Подключить аккаунт</span>
        </button>
        <button class="nav-item" type="button" id="sb-quick-mod-btn" data-tooltip="Модерация постов">
          <span class="nav-item-icon">${ICONS.posts}</span>
          <span class="nav-item-label">Модерация постов</span>
          ${pendingPosts > 0 ? `<span class="nav-item-meta"><span class="nav-count-pill">${pendingPosts}</span></span>` : ''}
        </button>
        <button class="nav-item" type="button" id="sb-quick-traffic-btn" data-tooltip="Трафик команды">
          <span class="nav-item-icon">${ICONS.traffic}</span>
          <span class="nav-item-label">Трафик команды</span>
        </button>
      </div>
    `;
  }

  if (role === 'worker_gl' || role === 'girl') {
    return `
      <div class="sb-quick-actions">
        <button class="nav-item is-primary-pill" type="button" id="sb-quick-connect-btn" data-tooltip="Подключить аккаунт">
          <span class="nav-item-icon">${ICONS.plus}</span>
          <span class="nav-item-label">Подключить аккаунт</span>
        </button>
        <button class="nav-item" type="button" id="sb-quick-media-btn" data-tooltip="Записать ГС / Кружок">
          <span class="nav-item-icon">${ICONS.mic}</span>
          <span class="nav-item-label">Записать ГС / Кружок</span>
        </button>
        <button class="nav-item" type="button" id="sb-quick-workers-btn" data-tooltip="Контроль Воркеров">
          <span class="nav-item-icon">${ICONS['admin-workers']}</span>
          <span class="nav-item-label">Контроль Воркеров</span>
        </button>
      </div>
    `;
  }

  return `
    <div class="sb-quick-actions">
      <button class="nav-item is-primary-pill" type="button" id="sb-quick-connect-btn" data-tooltip="Подключить аккаунт">
        <span class="nav-item-icon">${ICONS.plus}</span>
        <span class="nav-item-label">Подключить аккаунт</span>
      </button>
      <button class="nav-item" type="button" id="sb-quick-newpost-btn" data-tooltip="Выставить пост / рекламу">
        <span class="nav-item-icon">${ICONS.posts}</span>
        <span class="nav-item-label">Выставить пост / рекламу</span>
      </button>
    </div>
  `;
}

function renderSidebarNavGroups(
  role: TeamRole,
  visibleTabs: Array<{ id: AppTab; label: string; mobileLabel: string }>,
  snapshot: ClientSnapshotState,
  accountsCount: number,
  contactsCount: number,
  postsCount: number
): string {
  const byId = new Map(visibleTabs.map((t) => [t.id, t]));
  const groups: Array<{ title: string; ids: AppTab[] }> =
    role === 'tech_admin' || role === 'owner'
      ? [
          { title: 'Управление', ids: ['tech-panel', 'worker-gl', 'girls', 'admin-workers'] },
          { title: 'Аналитика', ids: ['traffic'] },
        ]
      : role === 'worker_gl' || role === 'girl'
        ? [
            { title: 'Рабочий контур', ids: ['profile', 'chat', 'ai-chat', 'media'] },
            { title: 'Команда', ids: ['admin-workers'] },
          ]
        : [{ title: 'Рабочий контур', ids: ['profile', 'posts'] }];

  return groups
    .map((group) => {
      const items = group.ids
        .map((id) => byId.get(id))
        .filter((t): t is { id: AppTab; label: string; mobileLabel: string } => Boolean(t));
      if (items.length === 0) return '';
      return `
        <div class="nav-section">
          <div class="nav-section-title">${escapeHtml(group.title)}</div>
          ${items
            .map((tab) => {
              const badge = renderTabBadge(tab.id, snapshot, accountsCount, contactsCount, postsCount);
              const navLabel =
                tab.id === 'admin-workers' && (role === 'worker_gl' || role === 'girl')
                  ? 'Обычные воркеры'
                  : tab.label;
              return `
                <button class="nav-item ${ui.activeTab === tab.id ? 'is-active' : ''}" type="button" data-tab="${tab.id}" data-tooltip="${escapeHtml(navLabel)}">
                  <span class="nav-item-icon">${ICONS[tab.id]}</span>
                  <span class="nav-item-label">${escapeHtml(navLabel)}</span>
                  <span class="nav-item-meta">${badge}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      `;
    })
    .join('');
}

function renderQuickSearchPopover(
  visibleTabs: Array<{ id: AppTab; label: string; mobileLabel: string }>,
  accounts: Account[],
  contacts: Contact[]
): string {
  if (!ui.quickSearchOpen) return '';
  const q = ui.quickSearchQuery.trim().toLowerCase();
  const matchedTabs = visibleTabs.filter((t) => !q || t.label.toLowerCase().includes(q));
  const matchedPlatforms = PLATFORM_IDS.filter(
    (pid) => !q || PLATFORMS[pid].name.toLowerCase().includes(q)
  ).slice(0, 4);
  const matchedAccounts = accounts
    .filter((a) => !q || a.name.toLowerCase().includes(q) || a.handle.toLowerCase().includes(q))
    .slice(0, 3);
  const matchedContacts = contacts
    .filter((c) => !q || c.displayName.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q))
    .slice(0, 3);

  return `
    <div class="hdr-search-popover" id="hdr-search-popover">
      <input
        class="widget-input"
        id="hdr-search-input"
        value="${escapeHtml(ui.quickSearchQuery)}"
        placeholder="Быстрый переход: раздел, площадка, аккаунт..."
        autofocus
      />
      <div class="hdr-search-results">
        ${matchedTabs
          .map(
            (t) => `
          <button type="button" class="hdr-search-item" data-quick-jump-tab="${t.id}">
            <span>${escapeHtml(t.label)}</span>
            <span style="font-size:10.5px; color:#6b7280;">Раздел</span>
          </button>
        `
          )
          .join('')}
        ${matchedPlatforms
          .map(
            (pid) => `
          <button type="button" class="hdr-search-item" data-quick-jump-plat="${pid}">
            <span>${escapeHtml(PLATFORMS[pid].name)}</span>
            <span style="font-size:10.5px; color:#6b7280;">Площадка</span>
          </button>
        `
          )
          .join('')}
        ${matchedAccounts
          .map(
            (a) => `
          <button type="button" class="hdr-search-item" data-quick-jump-acc="${a.id}" data-quick-jump-plat="${a.platform}">
            <span>${escapeHtml(a.name)} (${escapeHtml(a.handle)})</span>
            <span style="font-size:10.5px; color:#6b7280;">Аккаунт</span>
          </button>
        `
          )
          .join('')}
        ${matchedContacts
          .map(
            (c) => `
          <button type="button" class="hdr-search-item" data-quick-jump-cnt="${c.id}" data-quick-jump-plat="${c.platform}">
            <span>${escapeHtml(c.displayName)}</span>
            <span style="font-size:10.5px; color:#6b7280;">Чат</span>
          </button>
        `
          )
          .join('')}
      </div>
    </div>
  `;
}

function formatCallTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getChannelInitials(title: string): string {
  const words = title
    .replace(/[·()]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return title.slice(0, 2).toUpperCase();
}

function renderContactAdminTab(snapshot: ClientSnapshotState): string {
  const allChannels = snapshot.adminCommChannels;
  const searchQ = ui.adminCommSearch.trim().toLowerCase();

  const sortedChannels = [...allChannels].sort((a, b) => {
    if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
    const ta = a.lastActivityAt || '';
    const tb = b.lastActivityAt || '';
    return tb.localeCompare(ta);
  });

  const filteredChannels = sortedChannels.filter((ch) => {
    if (ui.adminCommFolder === 'direct' && ch.kind === 'group_room') return false;
    if (ui.adminCommFolder === 'groups' && ch.kind !== 'group_room') return false;
    if (ui.adminCommFolder === 'unread' && ch.unreadCount <= 0) return false;
    if (!searchQ) return true;
    const msgs = snapshot.adminCommMessages[ch.id] ?? [];
    const lastMsgText = msgs[msgs.length - 1]?.text || '';
    return (
      ch.title.toLowerCase().includes(searchQ) ||
      ch.subtitle.toLowerCase().includes(searchQ) ||
      lastMsgText.toLowerCase().includes(searchQ)
    );
  });

  const activeChannel =
    allChannels.find((ch) => ch.id === ui.adminCommChannelId) ??
    filteredChannels[0] ??
    allChannels[0] ??
    null;
  const rawMessages = activeChannel ? snapshot.adminCommMessages[activeChannel.id] ?? [] : [];
  const msgSearchQ = ui.adminCommMsgSearch.trim().toLowerCase();
  const messages =
    ui.adminCommMsgSearchOpen && msgSearchQ
      ? rawMessages.filter(
          (m) =>
            (m.text || '').toLowerCase().includes(msgSearchQ) ||
            m.senderName.toLowerCase().includes(msgSearchQ) ||
            (m.attachmentName || '').toLowerCase().includes(msgSearchQ)
        )
      : rawMessages;

  const pinnedMsg =
    activeChannel?.pinnedMessageId
      ? rawMessages.find((m) => m.id === activeChannel.pinnedMessageId) ?? null
      : null;

  const replyTarget =
    ui.adminCommReplyToId
      ? rawMessages.find((m) => m.id === ui.adminCommReplyToId) ?? null
      : null;

  const editingTarget =
    ui.adminCommEditingMsgId
      ? rawMessages.find((m) => m.id === ui.adminCommEditingMsgId) ?? null
      : null;

  const totalUnread = allChannels.reduce((sum, ch) => sum + ch.unreadCount, 0);
  const activeCall = snapshot.activeAdminCall;
  const tabLabel = snapshot.adminCommTabLabel || 'Чаты · Связь';
  const isLiveServer = snapshot.mode === 'live';
  const selfActorName = snapshot.session.displayName || ROLE_LABELS[snapshot.session.role];

  const quickPeerPresets: Array<{ name: string; role: TeamRole }> = [
    { name: 'Виктор', role: 'owner' },
    { name: 'Техадмин', role: 'tech_admin' },
    ...snapshot.workerGlSeats.map((w) => ({ name: w.name, role: 'worker_gl' as TeamRole })),
    ...snapshot.girlSeats.map((g) => ({ name: g.name, role: 'girl' as TeamRole })),
    ...snapshot.teamWorkers.map((w) => ({ name: w.name, role: 'operator' as TeamRole })),
  ];

  const rosterInviteCandidates = Array.from(
    new Set([
      'Виктор (Админ)',
      'Техадмин',
      ...snapshot.workerGlSeats.map((w) => `${w.name} (Воркер гл)`),
      ...snapshot.girlSeats.map((g) => `${g.name} (Девушки)`),
      ...snapshot.teamWorkers.map((w) => `${w.name} (Воркер)`),
    ])
  ).filter(
    (name) =>
      !activeCall ||
      !activeCall.participants.some((p) =>
        p.name.toLowerCase().includes(name.split(' ')[0].toLowerCase())
      )
  );

  const reactionPalette = ['👍', '❤️', '🔥', '😂', '👏', '⚡'];

  return `
    ${renderV60Hero({
      kicker: `Мессенджер команды · ${isLiveServer ? 'Сервер Online' : 'Локальный режим (готово к серверу)'}`,
      title: tabLabel,
      subtitle: 'Чаты как в Telegram для всей команды: личка с Админом и участниками, группы, реакции, ответы, войсы и звонки',
      metrics: [
        { label: 'Чаты', value: String(allChannels.length) },
        { label: 'Непрочитано', value: String(totalUnread) },
        { label: 'Созвон', value: activeCall ? formatCallTimer(ui.adminCommCallElapsedSec) : 'Онлайн' },
      ],
      actionsHtml: `
        <button class="btn btn-outline btn-sm" type="button" id="admin-comm-rename-toggle-btn">
          <span>${ui.adminCommRenameOpen ? 'Скрыть название' : 'Переименовать вкладку'}</span>
        </button>
        <button class="btn btn-cyan btn-sm" type="button" id="admin-call-audio-btn">
          ${ICONS.phone}
          <span>Позвонить админу</span>
        </button>
        <button class="btn btn-outline btn-sm" type="button" id="admin-call-video-btn">
          ${ICONS.video}
          <span>Видеозвонок</span>
        </button>
        <button class="btn btn-primary btn-sm" type="button" id="admin-call-group-btn">
          ${ICONS.users}
          <span>Групповой звонок</span>
        </button>
      `,
      ringPercent: activeCall ? 100 : isLiveServer ? 100 : 90,
      ringLabel: activeCall ? 'LIVE' : isLiveServer ? 'SRV' : 'TG',
      ringSub: activeCall ? 'В звонке' : 'Чаты',
    })}

    ${
      ui.adminCommRenameOpen
        ? `
      <form id="admin-comm-rename-form" class="admin-comm-inline-card">
        <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap;">
          <strong style="font-size:13px; color:var(--text-primary);">Название нижней вкладки (можно поменять под себя)</strong>
          <span style="font-size:11.5px; color:var(--text-muted);">Сохраняется локально в браузере и на сервере</span>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
          <input class="widget-input" id="admin-comm-rename-input" value="${escapeHtml(tabLabel)}" maxlength="32" placeholder="Например: Чаты / Связь с админом" style="flex:1; min-width:200px;" />
          <button class="btn btn-primary btn-sm" type="submit">Сохранить название</button>
          <button class="btn btn-outline btn-sm" type="button" id="admin-comm-rename-cancel-btn">Отмена</button>
        </div>
      </form>
    `
        : ''
    }

    ${
      activeCall
        ? `
      <section class="admin-call-stage">
        <div class="admin-call-stage-head">
          <div style="display:flex; align-items:center; gap:10px; min-width:0; flex-wrap:wrap;">
            <span class="admin-call-live-pill">
              <span class="admin-call-live-dot"></span>
              <span>${activeCall.isGroup ? 'Групповой звонок' : 'Звонок 1-на-1'}</span>
            </span>
            <strong style="font-size:15px; color:#fff7ee;">${escapeHtml(activeCall.title)}</strong>
            <span class="admin-call-timer" id="admin-call-timer-text">${formatCallTimer(ui.adminCommCallElapsedSec)}</span>
          </div>
          <span style="font-size:11.5px; color:rgba(255,240,224,0.78);">
            ${activeCall.signalingTransport === 'webrtc_server' ? 'WebRTC · Сервер' : 'Локальный микрофон/камера · Готово к серверу'}
          </span>
        </div>

        <div class="admin-call-participants-grid ${activeCall.participants.length <= 2 ? 'is-duo' : ''}">
          ${activeCall.participants
            .map(
              (p) => `
            <div class="admin-call-tile ${p.speaking && !p.muted ? 'is-speaking' : ''}">
              ${
                p.isSelf && activeCall.cameraEnabled
                  ? `<video id="admin-call-local-video" class="admin-call-video-el" autoplay muted playsinline></video>`
                  : `
                <div class="admin-call-avatar-circle">
                  ${escapeHtml(p.name.slice(0, 2).toUpperCase())}
                </div>
              `
              }
              <div class="admin-call-tile-footer">
                <div style="min-width:0;">
                  <div class="admin-call-peer-name">${escapeHtml(p.name)}</div>
                  <div class="admin-call-peer-role">${escapeHtml(ROLE_LABELS[p.role])}</div>
                </div>
                <div style="display:flex; align-items:center; gap:5px;">
                  <span class="admin-call-badge ${p.muted ? 'is-muted' : 'is-live'}">${p.muted ? 'Без звука' : 'Говорит'}</span>
                  ${
                    !p.isSelf
                      ? `<button type="button" class="admin-call-mini-btn" data-toggle-peer-mute="${p.id}" title="${p.muted ? 'Включить звук участника' : 'Заглушить участника'}">${p.muted ? '🔇' : '🔊'}</button>`
                      : ''
                  }
                </div>
              </div>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="admin-call-invite-row">
          <span style="font-size:12px; color:rgba(255,240,224,0.82); font-weight:600;">Добавить в групповой звонок:</span>
          ${rosterInviteCandidates
            .slice(0, 4)
            .map(
              (cand) => `
            <button type="button" class="admin-call-invite-chip" data-invite-call-name="${escapeHtml(cand)}">+ ${escapeHtml(cand)}</button>
          `
            )
            .join('')}
          <form id="admin-call-custom-invite-form" style="display:inline-flex; gap:6px; align-items:center;">
            <input class="admin-call-invite-input" id="admin-call-custom-invite-input" placeholder="Имя участника..." />
            <button class="admin-call-invite-chip" type="submit">Позвать</button>
          </form>
        </div>

        <div class="admin-call-controls">
          <button type="button" class="admin-call-ctrl-btn ${activeCall.micMuted ? 'is-off' : ''}" id="admin-call-toggle-mic-btn">
            ${ICONS.mic}
            <span>${activeCall.micMuted ? 'Микрофон выкл' : 'Микрофон вкл'}</span>
          </button>
          <button type="button" class="admin-call-ctrl-btn ${!activeCall.cameraEnabled ? 'is-off' : ''}" id="admin-call-toggle-cam-btn">
            ${ICONS.video}
            <span>${activeCall.cameraEnabled ? 'Камера вкл' : 'Камера выкл'}</span>
          </button>
          <button type="button" class="admin-call-ctrl-btn ${activeCall.speakerMuted ? 'is-off' : ''}" id="admin-call-toggle-spk-btn">
            <span>${activeCall.speakerMuted ? 'Динамик выкл' : 'Динамик вкл'}</span>
          </button>
          <button type="button" class="admin-call-ctrl-btn is-hangup" id="admin-call-end-btn">
            <span>Завершить звонок</span>
          </button>
        </div>
      </section>
    `
        : ''
    }

    <div class="tg-messenger-shell ${ui.adminCommMobileView === 'chat' ? 'is-mobile-chat-open' : ''}">
      <aside class="tg-sidebar">
        <div class="tg-sidebar-top">
          <div class="tg-search-row">
            <input
              type="text"
              class="tg-search-input"
              id="tg-chat-search-input"
              value="${escapeHtml(ui.adminCommSearch)}"
              placeholder="Поиск чатов и людей..."
            />
            <button
              type="button"
              class="tg-icon-circle-btn ${ui.adminCommNewChatOpen ? 'is-active' : ''}"
              id="tg-new-chat-btn"
              title="Начать личный чат"
            >
              ${ICONS.plus}
            </button>
            <button
              type="button"
              class="tg-icon-circle-btn ${ui.adminCommGroupFormOpen ? 'is-active' : ''}"
              id="admin-comm-new-group-btn"
              title="Создать группу"
            >
              ${ICONS.users}
            </button>
          </div>

          <div class="tg-folders-bar">
            ${(
              [
                { id: 'all', label: 'Все' },
                { id: 'direct', label: 'Личные' },
                { id: 'groups', label: 'Группы' },
                { id: 'unread', label: `Непрочит.${totalUnread > 0 ? ` (${totalUnread})` : ''}` },
              ] as const
            )
              .map(
                (f) => `
              <button
                type="button"
                class="tg-folder-tab ${ui.adminCommFolder === f.id ? 'is-active' : ''}"
                data-tg-folder="${f.id}"
              >${escapeHtml(f.label)}</button>
            `
              )
              .join('')}
          </div>
        </div>

        ${
          ui.adminCommNewChatOpen
            ? `
          <div class="tg-inline-panel">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
              <strong style="font-size:12.5px;">Новый личный чат</strong>
              <button type="button" class="btn btn-outline btn-sm" id="tg-close-new-chat-btn" style="padding:2px 8px;">✕</button>
            </div>
            <div class="tg-quick-peers">
              ${quickPeerPresets
                .map(
                  (p) => `
                <button
                  type="button"
                  class="tg-peer-chip"
                  data-tg-start-dm="${escapeHtml(p.name)}"
                  data-tg-start-role="${p.role}"
                >${escapeHtml(p.name)} · ${escapeHtml(ROLE_LABELS[p.role])}</button>
              `
                )
                .join('')}
            </div>
            <form id="tg-custom-dm-form" style="display:flex; gap:6px; flex-wrap:wrap;">
              <input class="widget-input" id="tg-custom-dm-name" placeholder="Или имя собеседника..." style="flex:1; min-width:120px;" required />
              <select class="underlined-select" id="tg-custom-dm-role" style="width:auto;">
                <option value="operator">Воркер</option>
                <option value="worker_gl">Воркер гл</option>
                <option value="girl">Девушки</option>
                <option value="owner">Админ</option>
                <option value="tech_admin">Техадмин</option>
              </select>
              <button class="btn btn-primary btn-sm" type="submit">Открыть</button>
            </form>
          </div>
        `
            : ''
        }

        ${
          ui.adminCommGroupFormOpen
            ? `
          <form id="admin-comm-create-group-form" class="tg-inline-panel">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
              <strong style="font-size:12.5px;">Создать группу как в Telegram</strong>
              <button type="button" class="btn btn-outline btn-sm" id="admin-comm-cancel-group-btn" style="padding:2px 8px;">✕</button>
            </div>
            <input class="widget-input" id="admin-grp-title" placeholder="Название группы (напр.: Ночной трафик)" required />
            <input class="widget-input" id="admin-grp-members" placeholder="Участники: Артур, Вика, Денис" />
            <button class="btn btn-primary btn-sm" type="submit">Создать группу</button>
          </form>
        `
            : ''
        }

        <div class="tg-chat-list">
          ${
            filteredChannels.length === 0
              ? `<div class="media-empty-cat" style="margin:12px;">Чаты не найдены</div>`
              : filteredChannels
                  .map((ch) => {
                    const isSelected = activeChannel?.id === ch.id;
                    const chMsgs = snapshot.adminCommMessages[ch.id] ?? [];
                    const lastMsg = chMsgs[chMsgs.length - 1] ?? null;
                    const previewText = lastMsg
                      ? lastMsg.kind === 'voice'
                        ? `🎤 Голосовое сообщение (${lastMsg.voiceDuration || '0:05'})`
                        : lastMsg.kind === 'file'
                          ? `📎 ${lastMsg.attachmentName || 'Файл'}`
                          : lastMsg.kind === 'call_log'
                            ? `📞 ${lastMsg.text || 'Звонок'}`
                            : lastMsg.text || ''
                      : ch.subtitle;
                    const lastTime = lastMsg?.time || '';
                    const avatarBg = ch.avatarColorHex || '#d45b12';
                    const isSaved = ch.kind === 'saved_messages';
                    const isGroup = ch.kind === 'group_room';

                    return `
                      <button
                        type="button"
                        class="tg-chat-row ${isSelected ? 'is-active' : ''}"
                        data-select-admin-channel="${ch.id}"
                      >
                        <div class="tg-avatar" style="background:${avatarBg};">
                          ${isSaved ? '★' : isGroup ? ICONS.users : escapeHtml(getChannelInitials(ch.title))}
                          ${!isSaved ? `<span class="tg-online-dot"></span>` : ''}
                        </div>
                        <div class="tg-chat-row-body">
                          <div class="tg-chat-row-top">
                            <span class="tg-chat-row-title">
                              ${ch.muted ? '🔕 ' : ''}${escapeHtml(ch.title)}
                            </span>
                            <span class="tg-chat-row-time">
                              ${lastMsg?.senderRole === snapshot.session.role ? '<span class="tg-checks">✓✓</span> ' : ''}${escapeHtml(lastTime)}
                            </span>
                          </div>
                          <div class="tg-chat-row-bottom">
                            <span class="tg-chat-row-preview">
                              ${lastMsg && isGroup && lastMsg.kind !== 'call_log' ? `<strong>${escapeHtml(lastMsg.senderName.split(' ')[0])}:</strong> ` : ''}${escapeHtml(previewText)}
                            </span>
                            <span class="tg-chat-row-badges">
                              ${ch.isPinned ? `<span class="tg-pin-tag" title="Закреплено">📌</span>` : ''}
                              ${
                                ch.unreadCount > 0
                                  ? `<span class="tg-unread-badge ${ch.muted ? 'is-muted' : ''}">${ch.unreadCount}</span>`
                                  : ''
                              }
                            </span>
                          </div>
                        </div>
                      </button>
                    `;
                  })
                  .join('')
          }
        </div>
      </aside>

      <section class="tg-chat-window">
        ${
          activeChannel
            ? `
          <header class="tg-chat-header">
            <div class="tg-chat-header-left">
              <button type="button" class="tg-mobile-back-btn" id="tg-mobile-back-btn" aria-label="К списку чатов">
                ${ICONS.chevronLeft}
              </button>
              <div class="tg-avatar is-sm" style="background:${activeChannel.avatarColorHex || '#d45b12'};">
                ${activeChannel.kind === 'saved_messages' ? '★' : activeChannel.kind === 'group_room' ? ICONS.users : escapeHtml(getChannelInitials(activeChannel.title))}
              </div>
              <div style="min-width:0;">
                <div class="tg-chat-header-title">${escapeHtml(activeChannel.title)}</div>
                <div class="tg-chat-header-sub">
                  ${
                    activeChannel.kind === 'saved_messages'
                      ? 'Облачное хранилище сообщений и медиа'
                      : activeChannel.kind === 'group_room'
                        ? `${activeChannel.participantNames.length} участников · ${activeChannel.onlineCount} в сети`
                        : `в сети · ${escapeHtml(ROLE_LABELS[snapshot.session.role])} ↔ ${escapeHtml(activeChannel.participantNames[0] || '')}`
                  }
                </div>
              </div>
            </div>

            <div class="tg-chat-header-actions">
              <button
                type="button"
                class="tg-hdr-icon-btn ${ui.adminCommMsgSearchOpen ? 'is-active' : ''}"
                id="tg-msg-search-toggle-btn"
                title="Поиск в чате"
              >
                🔍
              </button>
              <button
                type="button"
                class="tg-hdr-icon-btn ${activeChannel.isPinned ? 'is-active' : ''}"
                id="tg-pin-channel-btn"
                title="${activeChannel.isPinned ? 'Открепить чат' : 'Закрепить чат сверху'}"
              >
                📌
              </button>
              <button
                type="button"
                class="tg-hdr-icon-btn ${activeChannel.muted ? 'is-active' : ''}"
                id="tg-mute-channel-btn"
                title="${activeChannel.muted ? 'Включить уведомления' : 'Отключить уведомления'}"
              >
                ${activeChannel.muted ? '🔕' : '🔔'}
              </button>
              <button type="button" class="btn btn-outline btn-sm" id="tg-sim-reply-btn" title="Тест входящего ответа от собеседника">
                Ответ собеседника
              </button>
              <button type="button" class="btn btn-outline btn-sm" data-channel-call="audio" title="Аудиозвонок">${ICONS.phone}</button>
              <button type="button" class="btn btn-outline btn-sm" data-channel-call="video" title="Видеозвонок">${ICONS.video}</button>
              <button type="button" class="btn btn-cyan btn-sm" data-channel-call="group" title="Групповой звонок">${ICONS.users}</button>
            </div>
          </header>

          ${
            ui.adminCommMsgSearchOpen
              ? `
            <div class="tg-msg-search-bar">
              <input
                class="widget-input"
                id="tg-msg-search-input"
                value="${escapeHtml(ui.adminCommMsgSearch)}"
                placeholder="Поиск по сообщениям в этом чате..."
                style="flex:1;"
              />
              <button type="button" class="btn btn-outline btn-sm" id="tg-msg-search-clear-btn">Закрыть</button>
            </div>
          `
              : ''
          }

          ${
            pinnedMsg
              ? `
            <div class="tg-pinned-bar">
              <button type="button" class="tg-pinned-jump" data-scroll-msg="${pinnedMsg.id}">
                <span class="tg-pinned-label">Закреплённое сообщение</span>
                <span class="tg-pinned-preview">
                  ${escapeHtml(
                    pinnedMsg.kind === 'voice'
                      ? `🎤 Голосовое сообщение (${pinnedMsg.voiceDuration || '0:05'})`
                      : pinnedMsg.kind === 'file'
                        ? `📎 ${pinnedMsg.attachmentName || 'Файл'}`
                        : pinnedMsg.text || ''
                  )}
                </span>
              </button>
              <button type="button" class="tg-pinned-unpin" data-pin-msg="${pinnedMsg.id}" title="Открепить">✕</button>
            </div>
          `
              : ''
          }

          <div class="tg-feed" id="admin-comm-feed">
            <div class="tg-date-divider"><span>Сегодня</span></div>
            ${
              messages.length === 0
                ? `<div class="media-empty-cat" style="margin:auto;">Сообщений пока нет. Напишите что-нибудь или отправьте войс!</div>`
                : messages
                    .map((msg) => {
                      const isSelf =
                        activeChannel.kind === 'saved_messages' ||
                        msg.senderRole === snapshot.session.role;
                      if (msg.kind === 'call_log' && msg.callSummary) {
                        return `
                          <div class="admin-call-log-pill" id="msg-${msg.id}">
                            <span>${msg.callSummary.mode === 'video' ? ICONS.video : ICONS.phone}</span>
                            <span>${escapeHtml(msg.text || 'Звонок')} · ${formatCallTimer(msg.callSummary.durationSec)} · ${escapeHtml(msg.callSummary.participants.join(', '))}</span>
                            <span style="opacity:0.7;">${escapeHtml(msg.time)}</span>
                          </div>
                        `;
                      }

                      const reactionsEntries = Object.entries(msg.reactions || {}).filter(
                        ([, users]) => users.length > 0
                      );
                      const isImageFile =
                        msg.kind === 'file' &&
                        Boolean(msg.attachmentMimeType?.startsWith('image/')) &&
                        Boolean(msg.attachmentDataUrl || localBlobPreviewUrls.get(msg.id));
                      const imgSrc = localBlobPreviewUrls.get(msg.id) || msg.attachmentDataUrl || '';

                      return `
                        <div class="tg-msg-row ${isSelf ? 'is-out' : 'is-in'}" id="msg-${msg.id}">
                          <article class="tg-bubble ${isSelf ? 'is-out' : 'is-in'} ${msg.pinned ? 'is-pinned' : ''}">
                            ${
                              !isSelf && activeChannel.kind === 'group_room'
                                ? `<div class="tg-bubble-author">${escapeHtml(msg.senderName)}</div>`
                                : ''
                            }

                            ${
                              msg.replyToMessageId
                                ? `
                              <button type="button" class="tg-reply-quote" data-scroll-msg="${msg.replyToMessageId}">
                                <span class="tg-reply-quote-author">${escapeHtml(msg.replyToSenderName || 'Сообщение')}</span>
                                <span class="tg-reply-quote-text">${escapeHtml(msg.replyToPreview || '...')}</span>
                              </button>
                            `
                                : ''
                            }

                            ${
                              msg.kind === 'voice'
                                ? `
                              <div class="admin-voice-row">
                                <button
                                  type="button"
                                  class="admin-voice-play-btn ${ui.adminCommPlayingVoiceId === msg.id ? 'is-playing' : ''}"
                                  data-play-admin-voice="${msg.id}"
                                  aria-label="${ui.adminCommPlayingVoiceId === msg.id ? 'Пауза' : 'Слушать войс'}"
                                >
                                  ${ui.adminCommPlayingVoiceId === msg.id ? ICONS.pause : ICONS.play}
                                </button>
                                <div class="admin-voice-wave-wrap">
                                  <div class="admin-voice-wave ${ui.adminCommPlayingVoiceId === msg.id ? 'is-playing' : ''}">
                                    <span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span>
                                  </div>
                                  <div class="admin-voice-meta-line">
                                    <strong>Войс · ${escapeHtml(msg.voiceDuration || '0:05')}</strong>
                                    <span>${escapeHtml(msg.voiceFileName || 'voice.webm')}</span>
                                  </div>
                                </div>
                              </div>
                            `
                                : msg.kind === 'file'
                                  ? `
                              <div class="tg-attachment-box">
                                ${
                                  isImageFile && imgSrc
                                    ? `<img class="tg-attachment-img" src="${imgSrc}" alt="${escapeHtml(msg.attachmentName || 'Фото')}" />`
                                    : `<div class="tg-attachment-file">
                                        <span class="tg-attachment-icon">📎</span>
                                        <div style="min-width:0;">
                                          <div class="tg-attachment-name">${escapeHtml(msg.attachmentName || 'Файл')}</div>
                                          <div class="tg-attachment-size">${escapeHtml(msg.attachmentSizeLabel || '')}</div>
                                        </div>
                                      </div>`
                                }
                              </div>
                            `
                                  : ''
                            }

                            ${msg.text ? `<div class="tg-bubble-text">${escapeHtml(msg.text)}</div>` : ''}

                            ${
                              reactionsEntries.length > 0
                                ? `
                              <div class="tg-reactions-row">
                                ${reactionsEntries
                                  .map(([emoji, users]) => {
                                    const reactedBySelf = users.includes(selfActorName);
                                    return `
                                      <button
                                        type="button"
                                        class="tg-reaction-pill ${reactedBySelf ? 'is-mine' : ''}"
                                        data-react-msg="${msg.id}"
                                        data-react-emoji="${emoji}"
                                        title="${escapeHtml(users.join(', '))}"
                                      >${emoji} <span>${users.length}</span></button>
                                    `;
                                  })
                                  .join('')}
                              </div>
                            `
                                : ''
                            }

                            <div class="tg-bubble-footer">
                              ${msg.pinned ? '<span title="Закреплено">📌</span>' : ''}
                              ${msg.editedAt ? '<span>изм.</span>' : ''}
                              <span>${escapeHtml(msg.time)}</span>
                              ${isSelf ? `<span class="tg-checks">${msg.status === 'read' ? '✓✓' : '✓'}</span>` : ''}
                            </div>

                            ${
                              ui.adminCommReactionPickerId === msg.id
                                ? `
                              <div class="tg-reaction-picker">
                                ${reactionPalette
                                  .map(
                                    (em) =>
                                      `<button type="button" class="tg-reaction-pick-btn" data-react-msg="${msg.id}" data-react-emoji="${em}">${em}</button>`
                                  )
                                  .join('')}
                              </div>
                            `
                                : ''
                            }
                          </article>

                          <div class="tg-msg-actions">
                            <button type="button" class="tg-msg-act-btn" data-reply-msg="${msg.id}" title="Ответить">↩</button>
                            <button type="button" class="tg-msg-act-btn" data-open-react-msg="${msg.id}" title="Реакция">☺</button>
                            <button type="button" class="tg-msg-act-btn" data-pin-msg="${msg.id}" title="${msg.pinned ? 'Открепить' : 'Закрепить'}">📌</button>
                            ${
                              isSelf && msg.kind === 'text'
                                ? `<button type="button" class="tg-msg-act-btn" data-edit-msg="${msg.id}" title="Редактировать">✎</button>`
                                : ''
                            }
                            ${
                              isSelf
                                ? `<button type="button" class="tg-msg-act-btn is-del" data-delete-msg="${msg.id}" title="Удалить">✕</button>`
                                : ''
                            }
                          </div>
                        </div>
                      `;
                    })
                    .join('')
            }
          </div>

          ${
            replyTarget
              ? `
            <div class="tg-composer-context-bar">
              <div class="tg-composer-context-info">
                <span class="tg-composer-context-title">Ответ для ${escapeHtml(replyTarget.senderName)}</span>
                <span class="tg-composer-context-text">${escapeHtml(
                  replyTarget.kind === 'voice'
                    ? `🎤 Голосовое сообщение (${replyTarget.voiceDuration || '0:05'})`
                    : replyTarget.kind === 'file'
                      ? `📎 ${replyTarget.attachmentName || 'Файл'}`
                      : replyTarget.text || ''
                )}</span>
              </div>
              <button type="button" class="tg-pinned-unpin" id="tg-cancel-reply-btn">✕</button>
            </div>
          `
              : ''
          }

          ${
            editingTarget
              ? `
            <div class="tg-composer-context-bar is-edit">
              <div class="tg-composer-context-info">
                <span class="tg-composer-context-title">Редактирование сообщения</span>
                <span class="tg-composer-context-text">${escapeHtml(editingTarget.text || '')}</span>
              </div>
              <button type="button" class="tg-pinned-unpin" id="tg-cancel-edit-btn">✕</button>
            </div>
          `
              : ''
          }

          ${
            ui.adminCommVoiceRecording
              ? `
            <div class="admin-voice-recorder-bar" style="margin:0 12px 8px;">
              <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap;">
                <span class="admin-call-live-pill">
                  <span class="admin-call-live-dot"></span>
                  <span>${ui.adminCommVoicePaused ? 'Пауза войса' : 'Запись войса'}</span>
                </span>
                <strong class="is-mono" id="admin-voice-timer">${formatMediaDuration(ui.adminCommVoiceElapsedMs)} / 3:00</strong>
                <span style="font-size:12px; color:var(--text-secondary);">${escapeHtml(ui.adminCommVoiceStatus || 'Говорите в микрофон...')}</span>
              </div>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-outline btn-sm" id="admin-voice-pause-btn">${ui.adminCommVoicePaused ? 'Продолжить' : 'Пауза'}</button>
                <button type="button" class="btn btn-primary btn-sm" id="admin-voice-send-btn">Отправить войс</button>
                <button type="button" class="btn btn-danger-ghost btn-sm" id="admin-voice-cancel-btn">Отмена</button>
              </div>
            </div>
          `
              : ''
          }

          <form id="admin-comm-form" class="tg-composer">
            <label class="tg-composer-icon-btn" title="Прикрепить фото, файл или аудио">
              <span>📎</span>
              <input type="file" id="admin-voice-file-input" accept="image/*,audio/*,video/*,.pdf,.txt,.doc,.docx,.zip" style="display:none;" />
            </label>
            <input
              class="tg-composer-input"
              id="admin-comm-input"
              value="${editingTarget ? escapeHtml(ui.adminCommEditingText) : ''}"
              placeholder="${editingTarget ? 'Измените текст сообщения...' : `Сообщение в «${escapeHtml(activeChannel.title)}»...`}"
            />
            <button
              type="button"
              class="tg-composer-icon-btn ${ui.adminCommVoiceRecording ? 'is-recording' : ''}"
              id="admin-voice-record-btn"
              title="Записать голосовой войс"
            >
              ${ICONS.mic}
            </button>
            <button class="tg-send-btn" type="submit" title="${editingTarget ? 'Сохранить' : 'Отправить'}">
              ${editingTarget ? '✓' : '➤'}
            </button>
          </form>
        `
            : `<div class="media-empty-cat" style="margin:auto;">Выберите чат слева или создайте новый диалог.</div>`
        }
      </section>
    </div>
  `;
}

function renderApp(snapshot: ClientSnapshotState): void {
  const root = document.getElementById('app');
  if (!root) return;

  const allowedTabs = getAllowedTabsForRole(snapshot.session.role);
  if (!allowedTabs.includes(ui.activeTab)) {
    ui.activeTab = allowedTabs[0];
  }
  const resolvedTabMeta = TAB_META.map((t) =>
    t.id === 'contact-admin'
      ? { ...t, label: snapshot.adminCommTabLabel || t.label }
      : t
  );
  const visibleTabs = resolvedTabMeta.filter((t) => allowedTabs.includes(t.id));

  const { accounts, contacts, pulseEvents, aiWorkers, postCampaigns } = applyRolePartition(snapshot);
  const activeTabMeta = visibleTabs.find((t) => t.id === ui.activeTab) || visibleTabs[0];
  const activePlatLabel = PLATFORMS[ui.platformFilter].name;

  let workspaceHtml = '';
  switch (ui.activeTab) {
    case 'tech-panel':
      workspaceHtml = renderTechAdminTab(snapshot);
      break;
    case 'worker-gl':
      workspaceHtml = renderTeamRosterTab(snapshot, 'worker_gl');
      break;
    case 'girls':
      workspaceHtml = renderTeamRosterTab(snapshot, 'girl');
      break;
    case 'admin-workers':
      workspaceHtml = renderAdminWorkersTab(snapshot);
      break;
    case 'profile':
      workspaceHtml = renderProfileTab(snapshot, accounts);
      break;
    case 'chat':
      workspaceHtml = renderChatTab(snapshot, accounts, contacts);
      break;
    case 'ai-chat':
      workspaceHtml = renderAiChatTab(snapshot, accounts, contacts, aiWorkers);
      break;
    case 'traffic':
      workspaceHtml = renderTrafficTab(snapshot, accounts, contacts);
      break;
    case 'media':
      workspaceHtml = renderMediaTab(snapshot, accounts);
      break;
    case 'posts':
      workspaceHtml = renderPostsTab(snapshot, accounts, postCampaigns);
      break;
    case 'contact-admin':
      workspaceHtml = renderContactAdminTab(snapshot);
      break;
    case 'settings':
      workspaceHtml = renderSettingsTab(snapshot);
      break;
  }

  const showCustomTitlebar = platformCtx.isTauri && !platformCtx.isMobile;
  const contactAdminTab = visibleTabs.find((t) => t.id === 'contact-admin') ?? null;
  const settingsTab = visibleTabs.find((t) => t.id === 'settings') ?? null;
  const adminUnreadCount = snapshot.adminCommChannels.reduce((sum, ch) => sum + ch.unreadCount, 0);
  const activeCallBannerHtml =
    snapshot.activeAdminCall && ui.activeTab !== 'contact-admin'
      ? `
      <div class="admin-call-floating-bar">
        <div style="display:flex; align-items:center; gap:9px; min-width:0;">
          <span class="admin-call-live-pill">
            <span class="admin-call-live-dot"></span>
            <span>${snapshot.activeAdminCall.isGroup ? 'Групповой звонок' : 'Звонок'}</span>
          </span>
          <strong style="font-size:12.5px; color:#fff7ee; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(snapshot.activeAdminCall.title)}</strong>
          <span class="admin-call-timer" id="admin-call-timer-text">${formatCallTimer(ui.adminCommCallElapsedSec)}</span>
        </div>
        <div style="display:flex; align-items:center; gap:6px;">
          <button type="button" class="btn btn-outline btn-sm" id="admin-call-return-btn" style="color:#fff7ee; border-color:rgba(255,240,224,0.34);">Открыть</button>
          <button type="button" class="admin-call-ctrl-btn is-hangup" id="admin-call-end-btn" style="padding:5px 10px; font-size:11.5px;">Завершить</button>
        </div>
      </div>
    `
      : '';
  const canGoBack = ui.tabHistoryIndex > 0;
  const canGoForward = ui.tabHistoryIndex < ui.tabHistory.length - 1;

  root.innerHTML = `
    <header class="global-headerbar" id="global-headerbar" ${showCustomTitlebar ? 'data-tauri-drag-region' : ''}>
      <div class="hdr-left">
        <button class="hdr-brand-btn" id="hdr-brand-menu-btn" type="button" title="FAPMEN After Hours — выбрать роль">
          <img class="hdr-logo" src="assets/logo.jpg" alt="FAPMEN" />
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 12 15 18 9"/></svg>
        </button>

        <div class="mobile-brand-pill" title="FAPMEN After Hours">
          <img class="mobile-brand-logo" src="assets/logo.jpg" alt="FAPMEN" />
          <div class="mobile-brand-text">
            <span class="mobile-brand-name">FAPMEN</span>
            <span class="mobile-brand-tab">${escapeHtml(activeTabMeta.label)}</span>
          </div>
        </div>

        <button class="hdr-icon-btn" id="sidebar-toggle-btn" type="button" title="${ui.sidebarCollapsed ? 'Развернуть сайдбар' : 'Свернуть сайдбар'}" aria-label="Переключить сайдбар">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
        </button>
        <button class="hdr-icon-btn" id="hdr-back-btn" type="button" ${canGoBack ? '' : 'disabled'} title="Назад" aria-label="Назад">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M19 12H5"/><polyline points="12 19 5 12 12 5"/></svg>
        </button>
        <button class="hdr-icon-btn" id="hdr-forward-btn" type="button" ${canGoForward ? '' : 'disabled'} title="Вперёд" aria-label="Вперёд">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 12h14"/><polyline points="12 5 19 12 12 19"/></svg>
        </button>
        <button class="hdr-icon-btn ${ui.quickSearchOpen ? 'is-open' : ''}" id="hdr-search-btn" type="button" title="Быстрый переход" aria-label="Быстрый поиск">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
        </button>
      </div>

      <div class="hdr-mid" ${showCustomTitlebar ? 'data-tauri-drag-region' : ''}>
        <span>${escapeHtml(activeTabMeta.label)}</span>
        <span class="hdr-mid-platform">· ${escapeHtml(activePlatLabel)}</span>
      </div>

      <div class="hdr-right">
        <button
          class="hdr-pill ${ui.messengersOpen ? 'is-open' : ''}"
          id="messengers-toggle-btn"
          type="button"
          aria-expanded="${ui.messengersOpen}"
        >
          <span style="display:inline-flex;">${ICONS.apps}</span>
          <span>Мессенджеры</span>
          <span class="hdr-pill-sub">${escapeHtml(activePlatLabel)}</span>
        </button>

        <div class="role-switcher-wrap">
          <button class="hdr-pill" id="topbar-role-btn" type="button" title="Выбрать роль (Техадмин → Админ → Воркер гл / Девушки → Воркер)">
            <span style="color:var(--accent-gold);">●</span>
            <span>${snapshot.session.role === 'tech_admin' || snapshot.session.role === 'owner' ? ROLE_LABELS[snapshot.session.role] : `${ROLE_LABELS[snapshot.session.role]} · ${escapeHtml(snapshot.session.displayName)}`}</span>
            <span style="display:inline-flex; opacity:0.75;">${ICONS.chevronDown}</span>
          </button>
          ${
            ui.roleMenuOpen
              ? `
            <div class="role-switcher-menu" id="role-switcher-menu">
              ${(
                [
                  { role: 'tech_admin', sub: 'Главный уровень + промпты, прокси и ключи' },
                  { role: 'owner', sub: 'Админ · Воркер гл, Девушки, Воркер, Трафик' },
                  { role: 'worker_gl', sub: 'Единые права с Девушками + вкладка Воркер' },
                  { role: 'girl', sub: 'Единые права с Воркер гл + вкладка Воркер' },
                  { role: 'operator', sub: 'Только подключение аккаунтов и посты/реклама' },
                ] as const
              )
                .map(
                  (r) => `
                <button type="button" class="role-switcher-option ${snapshot.session.role === r.role ? 'is-active' : ''}" data-role-switch="${r.role}">
                  <span>
                    <span class="role-switcher-option-title">${escapeHtml(ROLE_LABELS[r.role])}</span>
                    <span class="role-switcher-option-sub">${escapeHtml(r.sub)}</span>
                  </span>
                  ${snapshot.session.role === r.role ? `<span class="badge-pill-green">Активна</span>` : ''}
                </button>
              `
                )
                .join('')}
            </div>
          `
              : ''
          }
        </div>

        <button class="hdr-pill" id="pulse-toggle-btn" type="button">
          <span style="display:inline-flex; color:var(--accent-cyan);">${ICONS.bell}</span>
          <span>Пульс</span>
          <span style="color:var(--text-muted); font-weight:700;">${pulseEvents.length}</span>
        </button>

        ${
          showCustomTitlebar
            ? `
          <span class="hdr-win-sep"></span>
          <div class="hdr-win-controls">
            <button type="button" class="hdr-icon-btn" id="win-min-btn" aria-label="Свернуть">
              <svg width="11" height="11" viewBox="0 0 12 12"><line x1="2" y1="6.5" x2="10" y2="6.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </button>
            <button type="button" class="hdr-icon-btn" id="win-max-btn" aria-label="Развернуть">
              <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><rect x="2" y="2" width="8" height="8" rx="1.2" stroke="currentColor" stroke-width="1.4"/></svg>
            </button>
            <button type="button" class="hdr-icon-btn is-close" id="win-close-btn" aria-label="Закрыть">
              <svg width="10" height="10" viewBox="0 0 12 12"><path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </button>
          </div>
        `
            : ''
        }
      </div>
    </header>

    ${renderQuickSearchPopover(visibleTabs, accounts, contacts)}

    <div class="app-shell ${ui.lowGlow ? 'is-low-glow' : ''} ${ui.sidebarCollapsed ? 'is-sidebar-collapsed' : ''}" id="app-shell">
      <aside class="sidebar ${ui.sidebarCollapsed ? 'is-collapsed' : ''}" id="sidebar" aria-label="Навигация приложения">
        <div class="sb-v60-brand">
          <span class="sb-v60-mark">FM</span>
          <span class="sb-v60-title">FAPMEN</span>
        </div>
        <nav class="sidebar-nav">
          ${renderSidebarQuickActions(snapshot)}
          ${renderSidebarNavGroups(snapshot.session.role, visibleTabs, snapshot, accounts.length, contacts.length, postCampaigns.length)}
        </nav>

        <div class="sidebar-footer">
          ${
            contactAdminTab
              ? `
            <button class="nav-item is-contact-admin-footer ${ui.activeTab === 'contact-admin' ? 'is-active' : ''}" type="button" data-tab="contact-admin" data-tooltip="${escapeHtml(contactAdminTab.label)}">
              <span class="nav-item-icon">${ICONS['contact-admin']}</span>
              <span class="nav-item-label">${escapeHtml(contactAdminTab.label)}</span>
              <span class="nav-item-meta">
                ${
                  snapshot.activeAdminCall
                    ? `<span class="status-dot is-online" title="Идёт звонок"></span>`
                    : adminUnreadCount > 0
                      ? `<span class="nav-count-pill">${adminUnreadCount}</span>`
                      : ''
                }
              </span>
            </button>
          `
              : ''
          }
          ${
            settingsTab
              ? `
            <button class="nav-item ${ui.activeTab === 'settings' ? 'is-active' : ''}" type="button" data-tab="settings" data-tooltip="${escapeHtml(settingsTab.label)}">
              <span class="nav-item-icon">${ICONS.settings}</span>
              <span class="nav-item-label">${escapeHtml(settingsTab.label)}</span>
            </button>
          `
              : ''
          }
          <button class="sidebar-reset-btn" id="sidebar-reset-btn" type="button" data-tooltip="Сбросить демо">
            <span class="nav-item-icon">${ICONS.reset}</span>
            <span>Сбросить демо</span>
          </button>
        </div>
      </aside>

      <div class="main-area">
        <main class="workspace-content" id="workspace-content">
          <header class="topbar-wrapper">
            <div class="messengers-drawer ${ui.messengersOpen ? 'is-open' : ''}">
              <div class="messengers-drawer-inner">
                <div class="messengers-bar">
                  <div class="messengers-group-items">
                    ${PLATFORM_IDS.map((pid) => {
                      const p = PLATFORMS[pid];
                      return `
                        <button
                          type="button"
                          class="messenger-app-card ${ui.platformFilter === pid ? 'is-selected' : ''}"
                          style="--msg-rgb:${p.rgb};"
                          data-platform-filter="${pid}"
                        >
                          <span class="messenger-app-logo">${PLATFORM_ICONS[pid]}</span>
                          <span class="messenger-app-info">
                            <span class="messenger-app-name">${escapeHtml(p.name)}</span>
                            <span class="messenger-app-meta">${escapeHtml(p.categoryLabel)}</span>
                          </span>
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>
            </div>
          </header>
          ${activeCallBannerHtml}
          ${workspaceHtml}
        </main>
      </div>

      <!-- Mobile Bottom Bar (<= 860px) -->
      <nav class="mobile-bottom-nav" aria-label="Мобильная навигация" style="grid-template-columns:repeat(${visibleTabs.length}, minmax(0, 1fr));">
        ${visibleTabs.map((tab) => {
          const badge =
            tab.id === 'admin-workers'
              ? `<span class="mobile-tab-badge">${snapshot.teamWorkers.length}</span>`
              : tab.id === 'worker-gl'
                ? `<span class="mobile-tab-badge">${snapshot.workerGlSeats.length}</span>`
                : tab.id === 'girls'
                  ? `<span class="mobile-tab-badge">${snapshot.girlSeats.length}</span>`
                  : tab.id === 'profile'
                    ? `<span class="mobile-tab-badge">${accounts.length}</span>`
                    : tab.id === 'chat'
                      ? `<span class="mobile-tab-badge">${contacts.length}</span>`
                      : tab.id === 'posts'
                        ? `<span class="mobile-tab-badge">${postCampaigns.length}</span>`
                        : tab.id === 'contact-admin' && (snapshot.activeAdminCall || adminUnreadCount > 0)
                          ? `<span class="mobile-tab-badge">${snapshot.activeAdminCall ? '●' : adminUnreadCount}</span>`
                          : '';
          return `
            <button
              type="button"
              class="mobile-tab-btn ${ui.activeTab === tab.id ? 'is-active' : ''}"
              data-tab="${tab.id}"
            >
              ${badge}
              <span class="mobile-tab-icon">${ICONS[tab.id]}</span>
              <span class="mobile-tab-label">${escapeHtml(tab.mobileLabel)}</span>
            </button>
          `;
        }).join('')}
      </nav>
    </div>

    <div class="pulse-backdrop ${ui.pulseOpen ? 'is-visible' : ''}" id="pulse-backdrop"></div>
    <aside class="pulse-drawer ${ui.pulseOpen ? 'is-open' : ''}" aria-label="Пульс и уведомления">
      <div class="pulse-drawer-head">
        <div>
          <h2 class="modal-title" style="font-size:16px;">Пульс и уведомления</h2>
          <p style="font-size:11.5px; color:var(--text-muted);">События подключения, склейки и ротации ГС</p>
        </div>
        <button class="icon-square-btn" type="button" id="pulse-close-btn" aria-label="Закрыть">✕</button>
      </div>
      <div class="pulse-events-list">
        ${pulseEvents
          .map(
            (ev) => `
          <div class="pulse-item is-${ev.kind}">
            <div class="pulse-item-top">
              <span class="pulse-kind-dot"></span>
              <span class="pulse-item-title">${escapeHtml(ev.title)}</span>
              <span class="pulse-item-time">${escapeHtml(ev.time)}</span>
            </div>
            <div class="pulse-item-desc">${escapeHtml(ev.desc)}</div>
          </div>
        `
          )
          .join('')}
      </div>
    </aside>

    <div class="toast-container" id="toast-container"></div>
  `;

  bindEvents();
}

function bindEvents(): void {
  document.getElementById('win-min-btn')?.addEventListener('click', () => {
    void minimizeAppWindow();
  });
  document.getElementById('win-max-btn')?.addEventListener('click', () => {
    void toggleMaximizeAppWindow();
  });
  document.getElementById('win-close-btn')?.addEventListener('click', () => {
    void closeAppWindow();
  });

  document.querySelectorAll<HTMLElement>('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.tab as AppTab;
      if (next) navigateToTab(next);
    });
  });

  document.querySelectorAll<HTMLElement>('[data-roster-regular-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.rosterShowRegularWorkers = btn.dataset.rosterRegularTab === '1';
      ui.expandedTeamWorkerId = null;
      ui.teamWorkerFormOpen = false;
      renderApp(syncClient.getState());
    });
  });

  document.getElementById('hdr-brand-menu-btn')?.addEventListener('click', () => {
    ui.roleMenuOpen = !ui.roleMenuOpen;
    ui.quickSearchOpen = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('hdr-back-btn')?.addEventListener('click', () => {
    if (ui.tabHistoryIndex <= 0) return;
    ui.tabHistoryIndex -= 1;
    ui.activeTab = ui.tabHistory[ui.tabHistoryIndex];
    renderApp(syncClient.getState());
  });

  document.getElementById('hdr-forward-btn')?.addEventListener('click', () => {
    if (ui.tabHistoryIndex >= ui.tabHistory.length - 1) return;
    ui.tabHistoryIndex += 1;
    ui.activeTab = ui.tabHistory[ui.tabHistoryIndex];
    renderApp(syncClient.getState());
  });

  document.getElementById('hdr-search-btn')?.addEventListener('click', () => {
    ui.quickSearchOpen = !ui.quickSearchOpen;
    ui.roleMenuOpen = false;
    renderApp(syncClient.getState());
    if (ui.quickSearchOpen) {
      setTimeout(() => (document.getElementById('hdr-search-input') as HTMLInputElement | null)?.focus(), 10);
    }
  });

  document.getElementById('hdr-search-input')?.addEventListener('input', (ev) => {
    ui.quickSearchQuery = (ev.target as HTMLInputElement).value;
    const container = document.getElementById('hdr-search-popover');
    if (container) {
      const state = syncClient.getState();
      const allowed = getAllowedTabsForRole(state.session.role);
      const visible = TAB_META.filter((t) => allowed.includes(t.id));
      const { accounts, contacts } = applyRolePartition(state);
      const tmp = document.createElement('div');
      tmp.innerHTML = renderQuickSearchPopover(visible, accounts, contacts);
      const nextResults = tmp.querySelector('.hdr-search-results');
      const curResults = container.querySelector('.hdr-search-results');
      if (nextResults && curResults) {
        curResults.innerHTML = nextResults.innerHTML;
        bindQuickSearchResultButtons();
      }
    }
  });

  const bindQuickSearchResultButtons = () => {
    document.querySelectorAll<HTMLElement>('[data-quick-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.quickJumpTab as AppTab;
        if (t) navigateToTab(t);
      });
    });
    document.querySelectorAll<HTMLElement>('[data-quick-jump-plat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const plat = btn.dataset.quickJumpPlat as PlatformId;
        const accId = btn.dataset.quickJumpAcc;
        const cntId = btn.dataset.quickJumpCnt;
        if (plat) ui.platformFilter = plat;
        if (accId) {
          ui.expandedAccountId = accId;
          const allowed = getAllowedTabsForRole(syncClient.getState().session.role);
          navigateToTab(allowed.includes('profile') ? 'profile' : 'admin-workers', false);
        } else if (cntId) {
          ui.expandedContactId = cntId;
          const allowed = getAllowedTabsForRole(syncClient.getState().session.role);
          navigateToTab(allowed.includes('chat') ? 'chat' : 'admin-workers', false);
        }
        ui.quickSearchOpen = false;
        renderApp(syncClient.getState());
      });
    });
  };
  bindQuickSearchResultButtons();

  document.getElementById('sb-quick-connect-btn')?.addEventListener('click', () => {
    const state = syncClient.getState();
    const role = state.session.role;
    if (role === 'tech_admin' || role === 'owner') {
      ui.expandedTeamWorkerId = state.teamWorkers[0]?.id ?? null;
      ui.adminWorkerSubtab = 'accounts';
      ui.wizardOpen = true;
      navigateToTab('admin-workers');
      return;
    }
    ui.wizardOpen = true;
    navigateToTab('profile');
  });

  document.getElementById('sb-quick-posts-btn')?.addEventListener('click', () => {
    const state = syncClient.getState();
    ui.expandedTeamWorkerId = state.teamWorkers[0]?.id ?? null;
    ui.adminWorkerSubtab = 'posts';
    navigateToTab('admin-workers');
  });

  document.getElementById('sb-quick-proxy-btn')?.addEventListener('click', () => {
    ui.techSubSection = 'infra';
    navigateToTab('tech-panel');
  });

  document.getElementById('sb-quick-mod-btn')?.addEventListener('click', () => {
    ui.expandedTeamWorkerId = null;
    navigateToTab('admin-workers');
  });

  document.getElementById('sb-quick-traffic-btn')?.addEventListener('click', () => {
    navigateToTab('traffic');
  });

  document.getElementById('sb-quick-media-btn')?.addEventListener('click', () => {
    ui.mediaFormOpen = true;
    navigateToTab('media');
  });

  document.getElementById('sb-quick-workers-btn')?.addEventListener('click', () => {
    navigateToTab('admin-workers');
  });

  document.getElementById('sb-quick-newpost-btn')?.addEventListener('click', () => {
    ui.postFormOpen = true;
    navigateToTab('posts');
  });

  document.getElementById('sidebar-toggle-btn')?.addEventListener('click', () => {
    ui.sidebarCollapsed = !ui.sidebarCollapsed;
    renderApp(syncClient.getState());
  });

  document.getElementById('messengers-toggle-btn')?.addEventListener('click', () => {
    ui.messengersOpen = !ui.messengersOpen;
    renderApp(syncClient.getState());
  });

  document.querySelectorAll<HTMLElement>('[data-platform-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.platformFilter as PlatformId;
      ui.platformFilter = val;
      ui.messengersOpen = false;
      renderApp(syncClient.getState());
    });
  });

  const switchToRole = (next: TeamRole, customAssigned?: string[], customName?: string) => {
    const state = syncClient.getState();
    const firstSeat =
      next === 'worker_gl'
        ? state.workerGlSeats[0]
        : next === 'girl'
          ? state.girlSeats[0]
          : state.teamWorkers[0];
    ui.roleMenuOpen = false;
    ui.expandedTeamWorkerId = null;
    ui.rosterShowRegularWorkers = false;
    const nextTab: AppTab =
      next === 'tech_admin'
        ? 'tech-panel'
        : next === 'owner'
          ? 'worker-gl'
          : 'profile';
    ui.activeTab = nextTab;
    ui.tabHistory = [nextTab];
    ui.tabHistoryIndex = 0;
    syncClient.updateRoleScope(
      next,
      customAssigned ?? (next === 'worker_gl' || next === 'girl' || next === 'operator' ? firstSeat?.assignedAccountIds : undefined),
      customName ?? (next === 'worker_gl' || next === 'girl' || next === 'operator' ? firstSeat?.name : undefined)
    );
    showToast(`Включена роль: ${ROLE_LABELS[next]}`);
  };

  document.getElementById('topbar-role-btn')?.addEventListener('click', () => {
    ui.roleMenuOpen = !ui.roleMenuOpen;
    renderApp(syncClient.getState());
  });

  document.querySelectorAll<HTMLElement>('[data-expand-admin-manager]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.expandedAdminManagerId = btn.dataset.expandAdminManager || null;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-collapse-admin-manager]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.expandedAdminManagerId = null;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-impersonate-owner]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.activeTab = 'admin-workers';
      syncClient.updateRoleScope('owner');
      showToast('Открыта панель Админа (правка промптов и ИИ заблокирована)');
    });
  });

  document.querySelectorAll<HTMLElement>('[data-tech-jump-worker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const workerId = btn.dataset.techJumpWorker || null;
      const state = syncClient.getState();
      const seatMeta = workerId ? getWorkerSeatMeta(state, workerId) : null;
      const view = workerId ? syncClient.getWorkerWorkspaceView(workerId) : null;
      ui.activeTab = seatMeta?.tabId || 'admin-workers';
      ui.rosterShowRegularWorkers = false;
      ui.expandedTeamWorkerId = workerId;
      ui.adminWorkerSubtab = 'all';
      if (view?.worker.aiWorkerId) ui.activeWorkerId = view.worker.aiWorkerId;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-jump-worker-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const workerId = btn.dataset.jumpWorkerSub || null;
      const subtab = (btn.dataset.jumpSubtab || 'all') as typeof ui.adminWorkerSubtab;
      const view = workerId ? syncClient.getWorkerWorkspaceView(workerId) : null;
      ui.expandedTeamWorkerId = workerId;
      ui.adminWorkerSubtab = subtab;
      ui.expandedAccountId = null;
      ui.expandedContactId = null;
      if (view?.worker.aiWorkerId) ui.activeWorkerId = view.worker.aiWorkerId;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-jump-worker-account]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const accountId = btn.dataset.jumpWorkerAccount || null;
      const workerId = btn.dataset.jumpWorkerId || null;
      if (!workerId) return;
      ui.expandedTeamWorkerId = workerId;
      ui.adminWorkerSubtab = 'accounts';
      ui.expandedAccountId = accountId;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-jump-account-card]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const accountId = btn.dataset.jumpAccountCard || null;
      if (!accountId) return;
      const acc = syncClient.getState().accounts.find((a) => a.id === accountId);
      if (ui.expandedTeamWorkerId) {
        ui.adminWorkerSubtab = 'accounts';
        ui.expandedAccountId = accountId;
      } else {
        ui.activeTab = 'profile';
        if (acc) ui.platformFilter = acc.platform;
        ui.expandedAccountId = accountId;
      }
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-tech-edit-ai]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const aiId = btn.dataset.techEditAi || null;
      if (!aiId) return;
      ui.activeTab = 'tech-panel';
      ui.techSubSection = 'overview';
      ui.activeWorkerId = aiId;
      ui.aiEditingWorkerId = aiId;
      ui.aiWorkerFormOpen = true;
      renderApp(syncClient.getState());
    });
  });

  document.getElementById('tech-open-ai-center-btn')?.addEventListener('click', () => {
    ui.activeTab = 'tech-panel';
    ui.aiProviderOpen = !ui.aiProviderOpen;
    renderApp(syncClient.getState());
  });

  document.getElementById('tech-killswitch-btn')?.addEventListener('click', () => {
    const paused = syncClient.toggleAutomationKillSwitch();
    showToast(paused ? 'СТОП-КРАН активирован: автоматизация на паузе' : 'Автоматизация команды возобновлена');
  });

  document.getElementById('tech-toggle-add-admin-btn')?.addEventListener('click', () => {
    ui.adminFormOpen = !ui.adminFormOpen;
    renderApp(syncClient.getState());
  });

  document.getElementById('close-add-admin-btn')?.addEventListener('click', () => {
    ui.adminFormOpen = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('add-admin-seat-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = (document.getElementById('adm-name') as HTMLInputElement).value.trim();
    const shiftLabel = (document.getElementById('adm-shift') as HTMLInputElement).value.trim();
    const notes = (document.getElementById('adm-notes') as HTMLInputElement).value.trim();
    if (!name) return;
    const seat = syncClient.saveAdminSeat({ name, shiftLabel, notes: notes || undefined });
    ui.adminFormOpen = false;
    ui.expandedAdminManagerId = seat.id;
    showToast(`Админ «${seat.name}» добавлен`);
  });

  document.querySelectorAll<HTMLElement>('[data-tech-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.techSubSection = (btn.dataset.techSub as UiState['techSubSection']) || 'overview';
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-admin-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleAdminBlock;
      if (!id) return;
      syncClient.toggleAdminBlocked(id);
      showToast('Статус Админа обновлён');
    });
  });

  document.querySelectorAll<HTMLElement>('[data-reassign-admin-worker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const workerId = btn.dataset.reassignAdminWorker;
      const adminId = btn.dataset.reassignAdminId;
      if (!workerId || !adminId) return;
      syncClient.reassignAdminWorker(adminId, workerId);
      showToast('Привязка воркера к Админу обновлена');
    });
  });

  document.getElementById('check-proxy-pool-btn')?.addEventListener('click', () => {
    const res = syncClient.checkProxyPool();
    showToast(`Проверено прокси: ${res.filter((p) => p.status === 'healthy').length}/${res.length} активно`);
  });

  document.getElementById('add-proxy-pool-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const url = (document.getElementById('px-pool-url') as HTMLInputElement).value.trim();
    const label = (document.getElementById('px-pool-label') as HTMLInputElement).value.trim();
    if (!url) return;
    const item = syncClient.addProxyToPool(url, label || undefined);
    showToast(`Прокси «${item.label}» добавлен в пул`);
  });

  document.querySelectorAll<HTMLElement>('[data-remove-proxy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.removeProxy;
      if (!id) return;
      syncClient.removeProxyFromPool(id);
      showToast('Прокси удалён из пула');
    });
  });

  document.getElementById('create-access-key-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const role = (document.getElementById('key-role-select') as HTMLSelectElement).value as TeamRole;
    const label = (document.getElementById('key-label-input') as HTMLInputElement).value.trim();
    const created = syncClient.createRoleAccessKey(role, label);
    showToast(`Ключ «${created.token}» создан`);
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-access-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.toggleAccessKey;
      if (!id) return;
      syncClient.revokeRoleAccessKey(id);
      showToast('Статус ключа доступа обновлён');
    });
  });

  document.getElementById('run-sandbox-test-btn')?.addEventListener('click', () => {
    const workerId = (document.getElementById('sandbox-worker-select') as HTMLSelectElement | null)?.value || 'wrk-vinda';
    const text = (document.getElementById('sandbox-test-input') as HTMLTextAreaElement | null)?.value || '';
    ui.sandboxWorkerId = workerId;
    ui.sandboxInput = text;
    ui.sandboxResult = syncClient.runPromptSandboxTest(workerId, text);
    renderApp(syncClient.getState());
  });

  document.querySelectorAll<HTMLElement>('[data-rollback-prompt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vid = btn.dataset.rollbackPrompt;
      if (!vid) return;
      const rolled = syncClient.rollbackPromptVersion(vid);
      if (rolled) showToast(`Системный промпт для «${rolled.name}» откачен`);
    });
  });

  document.querySelectorAll<HTMLElement>('[data-audit-role-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.auditRoleFilter = (btn.dataset.auditRoleFilter as 'all' | TeamRole) || 'all';
      renderApp(syncClient.getState());
    });
  });

  document.getElementById('tech-export-backup-btn')?.addEventListener('click', () => {
    ui.backupExportText = syncClient.exportTechBackupJson();
    renderApp(syncClient.getState());
    showToast('JSON-бэкап конфигурации сформирован');
  });

  document.getElementById('tech-import-backup-btn')?.addEventListener('click', () => {
    const box = document.getElementById('tech-backup-json-box') as HTMLTextAreaElement | null;
    if (!box || !box.value.trim()) return;
    try {
      syncClient.importTechBackupJson(box.value);
      ui.backupExportText = box.value;
      showToast('Конфигурация восстановлена из JSON-бэкапа');
    } catch {
      showToast('Ошибка: некорректный формат JSON');
    }
  });

  document.querySelectorAll<HTMLSelectElement>('[data-set-worker-status]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const wid = sel.dataset.setWorkerStatus;
      if (!wid) return;
      syncClient.updateTeamWorkerStatus(wid, sel.value as 'online' | 'busy' | 'offline');
      showToast('Статус смены сотрудника обновлён');
    });
  });

  document.querySelectorAll<HTMLSelectElement>('[data-assign-worker-ai]').forEach((sel) => {
    sel.addEventListener('change', () => {
      const wid = sel.dataset.assignWorkerAi;
      if (!wid) return;
      syncClient.assignWorkerAiPreset(wid, sel.value);
      showToast('Пресет ИИ для сотрудника обновлён');
    });
  });

  document.querySelectorAll<HTMLElement>('[data-moderate-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const postId = btn.dataset.moderatePost;
      const decision = btn.dataset.modDecision as 'approved' | 'rejected';
      if (!postId || !decision) return;
      syncClient.moderatePostCampaign(postId, decision);
      showToast(decision === 'approved' ? 'Публикация одобрена' : 'Публикация отклонена');
    });
  });

  document.getElementById('wiz-pick-pool-proxy-btn')?.addEventListener('click', () => {
    const free = syncClient.assignFreeProxyToAccount(ui.wizardAccountId ?? undefined);
    const input = document.getElementById('wiz-proxy') as HTMLInputElement | null;
    if (!free) {
      showToast('В пуле нет свободных прокси');
      return;
    }
    if (input) input.value = free.url;
    ui.weblinkPrefillProxy = free.url;
    showToast(`Выбран прокси из пула: ${free.label}`);
  });

  document.getElementById('toggle-operator-params-btn')?.addEventListener('click', () => {
    ui.operatorParamsOpen = !ui.operatorParamsOpen;
    renderApp(syncClient.getState());
  });

  document.getElementById('save-operator-params-btn')?.addEventListener('click', () => {
    const shiftVal = ((document.getElementById('op-param-shift') as HTMLSelectElement | null)?.value || 'online') as
      | 'online'
      | 'busy'
      | 'break';
    const defPlat = ((document.getElementById('op-param-platform') as HTMLSelectElement | null)?.value || 'telegram') as PlatformId;
    syncClient.updateRoleSettings({
      operator: {
        workerShiftStatus: shiftVal,
        defaultPlatform: defPlat,
        defaultPromoTag: (document.getElementById('op-param-promotag') as HTMLInputElement | null)?.value.trim() || '',
        defaultTargetUrl: (document.getElementById('op-param-targeturl') as HTMLInputElement | null)?.value.trim() || '',
        savedUserAgent: (document.getElementById('op-param-ua') as HTMLInputElement | null)?.value.trim() || '',
        autoAssignPoolProxy: Boolean((document.getElementById('op-param-autoproxy') as HTMLInputElement | null)?.checked),
        alertOnSessionDrop: Boolean((document.getElementById('op-param-sessiondrop') as HTMLInputElement | null)?.checked),
      },
    });
    showToast('Параметры Воркера сохранены');
  });

  document.getElementById('toggle-aw-manual-override-btn')?.addEventListener('click', () => {
    const cur = syncClient.getState().roleSettings.automatedWorker.manualOverridePausedAi;
    syncClient.updateRoleSettings({
      automatedWorker: { manualOverridePausedAi: !cur },
    });
    showToast(!cur ? 'Включён ручной режим (автоответ ИИ на паузе)' : 'Автопилот ИИ возобновлён');
  });

  document.querySelectorAll<HTMLElement>('[data-traffic-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.trafficViewMode =
        btn.dataset.trafficView === 'ai_stability' ? 'ai_stability' : 'workers';
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-expand-team-worker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const workerId = btn.dataset.expandTeamWorker || null;
      const view = workerId ? syncClient.getWorkerWorkspaceView(workerId) : null;
      ui.expandedTeamWorkerId = workerId;
      ui.adminWorkerSubtab = 'all';
      ui.expandedAccountId = null;
      ui.expandedContactId = null;
      ui.activeAiContactId = null;
      ui.wizardOpen = false;
      ui.aiWorkerFormOpen = false;
      ui.postFormOpen = false;
      if (view?.worker.aiWorkerId) {
        ui.activeWorkerId = view.worker.aiWorkerId;
      }
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-collapse-team-worker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.expandedTeamWorkerId = null;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-admin-subtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.adminWorkerSubtab = (btn.dataset.adminSubtab as UiState['adminWorkerSubtab']) || 'all';
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-assign-tw-account]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const accountId = btn.dataset.assignTwAccount;
      const workerId = btn.dataset.assignTwId;
      if (!accountId || !workerId) return;
      syncClient.toggleTeamWorkerAccount(workerId, accountId);
      showToast('Доступ воркера к аккаунту обновлён');
    });
  });

  document.querySelectorAll<HTMLElement>('[data-impersonate-worker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const workerId = btn.dataset.impersonateWorker;
      const targetRole = (btn.dataset.impersonateRole as TeamRole) || 'operator';
      const view = workerId ? syncClient.getWorkerWorkspaceView(workerId) : null;
      if (!view) return;
      ui.activeWorkerId = view.worker.aiWorkerId;
      switchToRole(targetRole, view.worker.assignedAccountIds, view.worker.name);
    });
  });

  document.getElementById('toggle-add-team-worker-btn')?.addEventListener('click', () => {
    ui.teamWorkerFormOpen = !ui.teamWorkerFormOpen;
    renderApp(syncClient.getState());
  });

  document.getElementById('close-add-team-worker-btn')?.addEventListener('click', () => {
    ui.teamWorkerFormOpen = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('add-team-worker-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const formEl = ev.currentTarget as HTMLFormElement;
    const rosterKind = (formEl.dataset.rosterKind as 'worker_gl' | 'girl' | 'worker') || 'worker';
    const name = (document.getElementById('tw-name') as HTMLInputElement).value.trim();
    const roleLabel = (document.getElementById('tw-role') as HTMLInputElement).value.trim();
    const notes = (document.getElementById('tw-notes') as HTMLInputElement).value.trim();
    if (!name) return;
    const defaultAccIds = syncClient.getState().accounts.slice(0, 1).map((a) => a.id);
    const created = syncClient.saveTeamWorker({
      name,
      roleLabel,
      assignedAccountIds: defaultAccIds,
      notes: notes || undefined,
      rosterKind,
    });
    ui.teamWorkerFormOpen = false;
    ui.expandedTeamWorkerId = created.id;
    showToast(`Карточка «${created.name}» добавлена`);
  });

  document.getElementById('toggle-add-post-btn')?.addEventListener('click', () => {
    ui.postFormOpen = !ui.postFormOpen;
    renderApp(syncClient.getState());
  });

  document.getElementById('close-add-post-btn')?.addEventListener('click', () => {
    ui.postFormOpen = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('add-post-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const kind = ((document.getElementById('post-kind') as HTMLSelectElement)?.value || 'post') as 'post' | 'ad';
    const accountId = (document.getElementById('post-account') as HTMLSelectElement).value;
    const title = (document.getElementById('post-title') as HTMLInputElement).value.trim();
    const text = (document.getElementById('post-text') as HTMLTextAreaElement).value.trim();
    const status = ((document.getElementById('post-status') as HTMLSelectElement)?.value || 'published') as
      | 'published'
      | 'scheduled';
    const targetUrl = (document.getElementById('post-url') as HTMLInputElement).value.trim();
    const promoTag = (document.getElementById('post-tag') as HTMLInputElement).value.trim();
    if (!title || !text) return;
    const created = syncClient.createPostCampaign({
      accountId,
      kind,
      title,
      text,
      targetUrl: targetUrl || undefined,
      promoTag: promoTag || undefined,
      status,
    });
    ui.postFormOpen = false;
    renderApp(syncClient.getState());
    if (created.moderationStatus === 'rejected') {
      showToast(`Отклонено: ${created.moderationNote || 'стоп-слово'}`);
    } else if (created.moderationStatus === 'pending') {
      showToast(`Отправлено на модерацию Админа: «${title}»`);
    } else {
      showToast(`${kind === 'ad' ? 'Реклама' : 'Пост'} «${title}» добавлен`);
    }
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-post-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.togglePostStatus;
      if (!id) return;
      syncClient.togglePostCampaignStatus(id);
      showToast('Статус публикации обновлён');
    });
  });

  document.querySelectorAll<HTMLElement>('[data-delete-post]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.deletePost;
      if (!id) return;
      syncClient.deletePostCampaign(id);
      showToast('Публикация удалена');
    });
  });

  document.getElementById('pulse-toggle-btn')?.addEventListener('click', () => {
    ui.pulseOpen = !ui.pulseOpen;
    renderApp(syncClient.getState());
  });

  document.getElementById('pulse-close-btn')?.addEventListener('click', () => {
    ui.pulseOpen = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('pulse-backdrop')?.addEventListener('click', () => {
    ui.pulseOpen = false;
    renderApp(syncClient.getState());
  });

  const refreshOAuthAppsList = async () => {
    try {
      const res = await syncClient.getOAuthApps();
      ui.oauthApps = res.apps;
      ui.oauthAppsLoaded = true;
    } catch {
      // Ignore transient errors when offline/operator
    }
  };

  const openNewWizard = () => {
    clearOAuthPolling();
    resetWebLinkState();
    ui.wizardOpen = true;
    ui.wizardAccountId = null;
    ui.wizardPlatform = ui.platformFilter;
    ui.wizardHealthResult = null;
    ui.wizardError = null;
    ui.wizardOAuthState = null;
    ui.wizardOAuthHint = null;
    ui.wizardOAuthConfigOpen = false;
    renderApp(syncClient.getState());
    if (!ui.oauthAppsLoaded) {
      void refreshOAuthAppsList().then(() => renderApp(syncClient.getState()));
    }
  };

  const finalizeWebLinkCapture = async (
    captured: WebLinkCapturedCreds,
    sessionId: string,
    profileKey: string
  ) => {
    if (weblinkCompleting) return;
    weblinkCompleting = true;
    clearWebLinkPolling();
    clearOAuthPolling();

    const activePlat = ui.weblinkPlatform || ui.wizardPlatform;
    ui.wizardBusy = true;
    renderApp(syncClient.getState());

    try {
      const snap = await syncClient.completeWebLinkSession({
        platform: activePlat,
        existingAccountId: ui.weblinkAccountId || ui.wizardAccountId || undefined,
        name: ui.weblinkPrefillName || undefined,
        handle: captured.detectedHandle || ui.weblinkPrefillHandle || undefined,
        proxy: ui.weblinkPrefillProxy || undefined,
        profileKey,
        oauthState: captured.oauthState || ui.wizardOAuthState,
        oauthCode: captured.oauthCode,
        accessToken: captured.accessToken,
        sessionCookie: captured.sessionCookie,
      });

      await closeWebLinkSession(sessionId);
      resetWebLinkState();
      if ((ui.activeTab === 'admin-workers' || ui.activeTab === 'worker-gl' || ui.activeTab === 'girls') && ui.expandedTeamWorkerId) {
        const inspectedView = syncClient.getWorkerWorkspaceView(ui.expandedTeamWorkerId);
        if (inspectedView && !inspectedView.worker.assignedAccountIds.includes(snap.accountId)) {
          syncClient.toggleTeamWorkerAccount(inspectedView.worker.id, snap.accountId);
        }
      }
      ui.wizardAccountId = snap.accountId;
      ui.wizardError = null;
      ui.wizardOAuthHint = `${captured.summary} Аккаунт подключён${snap.liveVerified ? ' и подтверждён через официальный API' : ' для постоянной работы'}.`;
      showToast(`${PLATFORMS[activePlat].name}: аккаунт подключён!`);
      await notifyNative('FAPMEN WebLink', `${PLATFORMS[activePlat].name} подключён автоматически.`);
    } catch (err) {
      weblinkCompleting = false;
      ui.wizardError = err instanceof Error ? err.message : 'Не удалось сохранить извлечённую сессию';
    } finally {
      ui.wizardBusy = false;
      renderApp(syncClient.getState());
    }
  };

  const startWebLinkPolling = (sessionId: string) => {
    clearWebLinkPolling();
    let ticks = 0;
    weblinkPollTimer = setInterval(async () => {
      ticks += 1;
      if (ticks > 300 || !ui.weblinkActiveSessionId) {
        clearWebLinkPolling();
        return;
      }
      const inspect = await inspectWebLinkSession(sessionId);
      if (!inspect) return;

      if (inspect.captured.ready) {
        await finalizeWebLinkCapture(inspect.captured, sessionId, inspect.profileKey);
        return;
      }

      let needsFullRender = false;
      if (
        ui.weblinkCanConfirmWeb !== inspect.captured.canConfirmWebSession ||
        ui.weblinkMatchedCookies.join(',') !== inspect.captured.matchedCookieNames.join(',')
      ) {
        needsFullRender = true;
      }

      ui.weblinkCurrentUrl = inspect.currentUrl;
      ui.weblinkSummary = inspect.captured.summary;
      ui.weblinkCanConfirmWeb = inspect.captured.canConfirmWebSession;
      ui.weblinkMatchedCookies = inspect.captured.matchedCookieNames;

      if (!inspect.isOpen) {
        clearWebLinkPolling();
        ui.weblinkSummary = 'Окно WebLink закрыто. Нажмите «Войти через ...», чтобы открыть снова.';
        renderApp(syncClient.getState());
        return;
      }

      if (needsFullRender) {
        renderApp(syncClient.getState());
      } else {
        const urlEl = document.getElementById('weblink-url-display');
        const sumEl = document.getElementById('weblink-summary-display');
        if (urlEl) urlEl.textContent = inspect.currentUrl;
        if (sumEl) sumEl.textContent = inspect.captured.summary;
      }
    }, 1400);
  };

  const startOAuthPolling = (state: string) => {
    clearOAuthPolling();
    let ticks = 0;
    oauthPollTimer = setInterval(async () => {
      ticks += 1;
      if (ticks > 120) {
        clearOAuthPolling();
        return;
      }
      try {
        const res = await syncClient.getOfficialAuthStatus(state);
        if (res.status === 'completed') {
          clearOAuthPolling();
          ui.wizardOAuthHint = res.oauthCode
            ? `OAuth авторизация завершена! Получен код (${res.oauthCode.slice(0, 8)}…).`
            : 'Официальная OAuth-авторизация завершена.';
          if (res.accountId) {
            ui.wizardAccountId = res.accountId;
          }
          const oauthInput = document.getElementById('wiz-oauth') as HTMLInputElement | null;
          if (oauthInput && res.oauthCode) {
            oauthInput.value = res.oauthCode;
          }
          await syncClient.fetchSnapshot();
          showToast('Авторизация через официальный сайт завершена');
          renderApp(syncClient.getState());
        } else if (res.status === 'failed') {
          clearOAuthPolling();
          ui.wizardError = res.error || 'OAuth авторизация отклонена';
          renderApp(syncClient.getState());
        }
      } catch {
        // Silent retry during transient polling window
      }
    }, 1500);
  };

  const launchOfficialLogin = async (opts: {
    platform: PlatformId;
    accountId?: string;
    name?: string;
    handle?: string;
    proxy?: string;
    clientId?: string;
    redirectUri?: string;
    customUrl?: string;
  }) => {
    clearOAuthPolling();
    resetWebLinkState();
    ui.wizardError = null;
    ui.wizardBusy = true;
    ui.weblinkPrefillName = opts.name || '';
    ui.weblinkPrefillHandle = opts.handle || '';
    ui.weblinkPrefillProxy = opts.proxy || '';
    renderApp(syncClient.getState());
    try {
      const authRes = await syncClient.startOfficialAuth(opts);
      const targetUrl = opts.customUrl || authRes.authUrl;
      const savedProfile = opts.accountId
        ? await loadSecureToken(`weblink_profile::${opts.accountId}`)
        : null;
      const profileKey =
        savedProfile || opts.accountId || `wl_${opts.platform}_${Date.now().toString(36)}`;
      const sessionId = `wl_${opts.platform}_${Date.now().toString(36)}`;

      const wlRes = await openWebLinkSession({
        sessionId,
        platform: opts.platform,
        platformName: PLATFORMS[opts.platform].name,
        url: targetUrl,
        profileKey,
        redirectUri: authRes.redirectUri,
      });

      ui.wizardOAuthState = authRes.state;
      ui.weblinkActiveSessionId = wlRes.sessionId;
      ui.weblinkPlatform = opts.platform;
      ui.weblinkAccountId = opts.accountId || null;
      ui.weblinkProfileKey = wlRes.profileKey;
      ui.weblinkCurrentUrl = wlRes.url;
      ui.weblinkCanConfirmWeb = true;

      if (wlRes.mode === 'weblink_window') {
        ui.weblinkSummary = `Открыто окно входа ${PLATFORMS[opts.platform].name}. Войдите в аккаунт — подключение завершится автоматически.`;
        ui.wizardOAuthHint = `Окно входа открыто для ${PLATFORMS[opts.platform].name}. После входа аккаунт подключится сам.`;
        startWebLinkPolling(wlRes.sessionId);
      } else {
        ui.weblinkSummary =
          authRes.mode === 'oauth_flow'
            ? `Открыта страница входа ${PLATFORMS[opts.platform].name}. Подтвердите вход в открывшейся вкладке, и аккаунт подключится.`
            : `Открылся сайт ${PLATFORMS[opts.platform].name}. Войдите в аккаунт и нажмите «Я вошёл — подключить» выше.`;
        ui.wizardOAuthHint =
          authRes.mode === 'oauth_flow'
            ? `Открыта страница авторизации ${PLATFORMS[opts.platform].name}.`
            : `Войдите на сайте ${PLATFORMS[opts.platform].name} и вернитесь сюда для подтверждения.`;
      }

      showToast(`WebLink: открыт ${PLATFORMS[opts.platform].name}`);
      if (authRes.mode === 'oauth_flow' && wlRes.mode !== 'weblink_window') {
        startOAuthPolling(authRes.state);
      }
    } catch (err) {
      ui.wizardError = err instanceof Error ? err.message : 'Не удалось открыть официальный вход';
    } finally {
      ui.wizardBusy = false;
      renderApp(syncClient.getState());
    }
  };

  document.getElementById('open-new-wizard-btn')?.addEventListener('click', openNewWizard);
  document.getElementById('placeholder-new-wizard-btn')?.addEventListener('click', openNewWizard);

  document.getElementById('quick-official-login-btn')?.addEventListener('click', async () => {
    clearOAuthPolling();
    ui.wizardOpen = true;
    ui.wizardAccountId = null;
    ui.wizardPlatform = ui.platformFilter;
    ui.wizardHealthResult = null;
    ui.wizardError = null;
    await launchOfficialLogin({
      platform: ui.platformFilter,
      clientId: ui.wizardClientId.trim() || undefined,
    });
  });

  document.querySelectorAll<HTMLElement>('[data-open-wizard]').forEach((btn) => {
    btn.addEventListener('click', () => {
      clearOAuthPolling();
      resetWebLinkState();
      ui.wizardOpen = true;
      ui.wizardAccountId = btn.dataset.openWizard || null;
      ui.wizardHealthResult = null;
      ui.wizardError = null;
      ui.wizardOAuthState = null;
      ui.wizardOAuthHint = null;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-official-login]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.officialLogin;
      if (!id) return;
      const acc = syncClient.getState().accounts.find((a) => a.id === id);
      if (!acc) return;
      clearOAuthPolling();
      ui.wizardOpen = true;
      ui.wizardAccountId = acc.id;
      ui.wizardPlatform = acc.platform;
      ui.wizardHealthResult = null;
      await launchOfficialLogin({
        platform: acc.platform,
        accountId: acc.id,
        name: acc.name,
        handle: acc.handle,
        clientId: ui.wizardClientId.trim() || undefined,
      });
    });
  });

  document.querySelectorAll<HTMLElement>('[data-open-weblink]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.openWeblink;
      if (!id) return;
      const acc = syncClient.getState().accounts.find((a) => a.id === id);
      if (!acc) return;
      const res = await openAccountWebLink(acc.platform, acc.id);
      showToast(`WebLink: открыта живая сессия ${PLATFORMS[acc.platform].name} (${res.profileKey})`);
    });
  });

  document.getElementById('wizard-close-btn')?.addEventListener('click', () => {
    clearOAuthPolling();
    if (ui.weblinkActiveSessionId) {
      void closeWebLinkSession(ui.weblinkActiveSessionId);
    }
    resetWebLinkState();
    ui.wizardOpen = false;
    ui.wizardAccountId = null;
    ui.wizardError = null;
    ui.wizardOAuthState = null;
    ui.wizardOAuthHint = null;
    renderApp(syncClient.getState());
  });

  document.getElementById('wiz-platform')?.addEventListener('change', (ev) => {
    clearOAuthPolling();
    if (ui.weblinkActiveSessionId) {
      void closeWebLinkSession(ui.weblinkActiveSessionId);
    }
    resetWebLinkState();
    const target = ev.target as HTMLSelectElement;
    ui.wizardPlatform = target.value as PlatformId;
    ui.wizardOAuthState = null;
    ui.wizardOAuthHint = null;
    renderApp(syncClient.getState());
  });

  document.getElementById('wiz-toggle-oauth-cfg-btn')?.addEventListener('click', () => {
    ui.wizardOAuthConfigOpen = !ui.wizardOAuthConfigOpen;
    renderApp(syncClient.getState());
  });

  document.getElementById('wiz-oauth-client-id')?.addEventListener('input', (ev) => {
    ui.wizardClientId = (ev.target as HTMLInputElement).value;
  });

  document.getElementById('wiz-oauth-client-secret')?.addEventListener('input', (ev) => {
    ui.wizardClientSecret = (ev.target as HTMLInputElement).value;
  });

  document.getElementById('wiz-verify-official')?.addEventListener('change', (ev) => {
    ui.wizardVerifyOfficial = (ev.target as HTMLInputElement).checked;
  });

  document.getElementById('wiz-save-oauth-app-btn')?.addEventListener('click', async () => {
    const platformSelect = document.getElementById('wiz-platform') as HTMLSelectElement | null;
    const activePlat = (platformSelect?.value || ui.wizardPlatform) as PlatformId;
    const clientId =
      (document.getElementById('wiz-oauth-client-id') as HTMLInputElement | null)?.value?.trim() ||
      ui.wizardClientId.trim();
    const clientSecret =
      (document.getElementById('wiz-oauth-client-secret') as HTMLInputElement | null)?.value?.trim() ||
      ui.wizardClientSecret.trim();
    const redirectUri =
      (document.getElementById('wiz-oauth-redirect-preview') as HTMLInputElement | null)?.value?.trim() ||
      undefined;
    if (!clientId) {
      ui.wizardError = 'Укажите OAuth Client ID / Client Key.';
      renderApp(syncClient.getState());
      return;
    }
    ui.wizardBusy = true;
    ui.wizardError = null;
    renderApp(syncClient.getState());
    try {
      await syncClient.saveOAuthApp(activePlat, {
        clientId,
        ...(clientSecret ? { clientSecret } : {}),
        ...(redirectUri ? { redirectUri } : {}),
      });
      ui.wizardClientId = '';
      ui.wizardClientSecret = '';
      ui.wizardOAuthConfigOpen = false;
      await refreshOAuthAppsList();
      showToast(`OAuth-приложение для ${PLATFORMS[activePlat].name} сохранено`);
    } catch (err) {
      ui.wizardError = err instanceof Error ? err.message : 'Ошибка сохранения OAuth-приложения';
    } finally {
      ui.wizardBusy = false;
      renderApp(syncClient.getState());
    }
  });

  document.getElementById('wiz-copy-redirect-btn')?.addEventListener('click', async () => {
    const uri = (document.getElementById('wiz-oauth-redirect-preview') as HTMLInputElement | null)?.value;
    if (uri && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(uri).catch(() => {});
      showToast('Redirect URI скопирован');
    }
  });

  document.getElementById('wiz-official-login-btn')?.addEventListener('click', async () => {
    const platformSelect = document.getElementById('wiz-platform') as HTMLSelectElement | null;
    const editingAcc = ui.wizardAccountId
      ? syncClient.getState().accounts.find((a) => a.id === ui.wizardAccountId)
      : undefined;
    const activePlat = (editingAcc?.platform || platformSelect?.value || ui.wizardPlatform) as PlatformId;
    const name = (document.getElementById('wiz-name') as HTMLInputElement | null)?.value?.trim() || editingAcc?.name || undefined;
    const handle = (document.getElementById('wiz-handle') as HTMLInputElement | null)?.value?.trim() || editingAcc?.handle || undefined;
    const proxy = (document.getElementById('wiz-proxy') as HTMLInputElement | null)?.value?.trim() || undefined;
    const clientId = (document.getElementById('wiz-oauth-client-id') as HTMLInputElement | null)?.value?.trim() || ui.wizardClientId.trim() || undefined;
    const redirectUri = (document.getElementById('wiz-redirect') as HTMLInputElement | null)?.value?.trim() || undefined;
    await launchOfficialLogin({
      platform: activePlat,
      accountId: ui.wizardAccountId || undefined,
      name,
      handle,
      proxy,
      clientId,
      redirectUri,
    });
  });

  document.getElementById('wiz-dev-portal-btn')?.addEventListener('click', async () => {
    const platformSelect = document.getElementById('wiz-platform') as HTMLSelectElement | null;
    const editingAcc = ui.wizardAccountId
      ? syncClient.getState().accounts.find((a) => a.id === ui.wizardAccountId)
      : undefined;
    const activePlat = (editingAcc?.platform || platformSelect?.value || ui.wizardPlatform) as PlatformId;
    const url = PLATFORMS[activePlat].developerPortalUrl;
    await launchOfficialLogin({
      platform: activePlat,
      accountId: ui.wizardAccountId || undefined,
      name: (document.getElementById('wiz-name') as HTMLInputElement | null)?.value?.trim() || editingAcc?.name || undefined,
      handle: (document.getElementById('wiz-handle') as HTMLInputElement | null)?.value?.trim() || editingAcc?.handle || undefined,
      customUrl: url,
    });
  });

  document.getElementById('weblink-recheck-btn')?.addEventListener('click', async () => {
    if (!ui.weblinkActiveSessionId) return;
    const inspect = await inspectWebLinkSession(ui.weblinkActiveSessionId);
    if (!inspect) {
      showToast('Окно WebLink доступно только в десктопной версии приложения');
      return;
    }
    if (inspect.captured.ready) {
      await finalizeWebLinkCapture(inspect.captured, inspect.sessionId, inspect.profileKey);
    } else {
      ui.weblinkCurrentUrl = inspect.currentUrl;
      ui.weblinkSummary = inspect.captured.summary;
      ui.weblinkMatchedCookies = inspect.captured.matchedCookieNames;
      showToast('Токены сессии ещё не появились — завершите вход в окне WebLink');
      renderApp(syncClient.getState());
    }
  });

  document.getElementById('weblink-confirm-btn')?.addEventListener('click', async () => {
    if (!ui.weblinkActiveSessionId) return;
    try {
      const confirmed = await confirmWebLinkWebSession(ui.weblinkActiveSessionId);
      if (confirmed?.captured.ready) {
        await finalizeWebLinkCapture(confirmed.captured, confirmed.sessionId, confirmed.profileKey);
        return;
      }
      if (confirmed === null) {
        const platKind =
          ui.weblinkPlatform === 'telegram'
            ? 'tg_session'
            : ui.weblinkPlatform === 'whatsapp'
              ? 'qr_linked'
              : 'cookie_session';
        await finalizeWebLinkCapture(
          {
            ready: true,
            canConfirmWebSession: true,
            kind: platKind,
            matchedCookieNames: [],
            detectedHandle: ui.weblinkPrefillHandle || undefined,
            summary: 'Вход подтверждён.',
          },
          ui.weblinkActiveSessionId,
          ui.weblinkProfileKey || `wl_${ui.weblinkPlatform || ui.wizardPlatform}`
        );
      }
    } catch (err) {
      ui.wizardError = err instanceof Error ? err.message : 'Сначала войдите в аккаунт на открывшейся странице';
      renderApp(syncClient.getState());
    }
  });

  document.getElementById('weblink-close-win-btn')?.addEventListener('click', async () => {
    if (ui.weblinkActiveSessionId) {
      await closeWebLinkSession(ui.weblinkActiveSessionId);
    }
    resetWebLinkState();
    renderApp(syncClient.getState());
  });

  document.getElementById('wiz-wa-mode')?.addEventListener('change', (ev) => {
    const target = ev.target as HTMLSelectElement;
    ui.wizardWaMode = target.value === 'cloud' ? 'cloud' : 'qr';
    renderApp(syncClient.getState());
  });

  document.getElementById('wizard-connect-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    ui.wizardBusy = true;
    ui.wizardError = null;
    renderApp(syncClient.getState());

    try {
      const platformSelect = document.getElementById('wiz-platform') as HTMLSelectElement | null;
      const platform = (platformSelect?.value || ui.wizardPlatform) as PlatformId;
      const plat = PLATFORMS[platform];
      const rawName = (document.getElementById('wiz-name') as HTMLInputElement).value.trim();
      const rawHandle = (document.getElementById('wiz-handle') as HTMLInputElement).value.trim();
      const name = rawName || `${plat.name} Аккаунт`;
      const handle = rawHandle || `@${platform}_${Date.now().toString(36).slice(-4)}`;
      const proxy = (document.getElementById('wiz-proxy') as HTMLInputElement).value;
      const botToken = (document.getElementById('wiz-bot-token') as HTMLInputElement | null)?.value;
      const phoneNumber = (document.getElementById('wiz-phone') as HTMLInputElement | null)?.value;
      const apiIdRaw = (document.getElementById('wiz-api-id') as HTMLInputElement | null)?.value;
      const apiHash = (document.getElementById('wiz-api-hash') as HTMLInputElement | null)?.value;
      const requires2FA = (document.getElementById('wiz-requires-2fa') as HTMLInputElement | null)?.checked;
      const waPhoneNumberId = (document.getElementById('wiz-wa-phone-id') as HTMLInputElement | null)?.value;
      const waAccessToken = (document.getElementById('wiz-wa-token') as HTMLInputElement | null)?.value;
      const sessionCookie =
        (document.getElementById('wiz-cookie') as HTMLInputElement | null)?.value ||
        (document.getElementById('wiz-cookie-oauth') as HTMLInputElement | null)?.value;
      const userAgent = (document.getElementById('wiz-ua') as HTMLInputElement | null)?.value;
      const accessToken = (document.getElementById('wiz-access-token') as HTMLInputElement | null)?.value;
      const oauthCode = (document.getElementById('wiz-oauth') as HTMLInputElement | null)?.value;
      const oauthRedirectUri = (document.getElementById('wiz-redirect') as HTMLInputElement | null)?.value;

      const verifyOfficialEl = document.getElementById('wiz-verify-official') as HTMLInputElement | null;
      const verifyOfficial = verifyOfficialEl ? verifyOfficialEl.checked : ui.wizardVerifyOfficial;

      const useQrPairing =
        plat.authMethod === 'qr_or_cloud' && ui.wizardWaMode === 'qr' ? true : undefined;

      const snap = await syncClient.connect({
        existingAccountId: ui.wizardAccountId || undefined,
        platform,
        name,
        handle,
        proxy: proxy.trim() || undefined,
        botToken: botToken?.trim() || undefined,
        phoneNumber: phoneNumber?.trim() || undefined,
        apiId: apiIdRaw ? Number(apiIdRaw) : undefined,
        apiHash: apiHash?.trim() || undefined,
        requires2FA: requires2FA || undefined,
        phoneNumberId: waPhoneNumberId?.trim() || undefined,
        accessToken: (waAccessToken?.trim() || accessToken?.trim()) || undefined,
        useQrPairing,
        sessionCookie: sessionCookie?.trim() || undefined,
        userAgent: userAgent?.trim() || undefined,
        oauthCode: oauthCode?.trim() || undefined,
        oauthRedirectUri: oauthRedirectUri?.trim() || undefined,
        ...(verifyOfficial ? { verifyOfficial: true } : {}),
      });

      if ((ui.activeTab === 'admin-workers' || ui.activeTab === 'worker-gl' || ui.activeTab === 'girls') && ui.expandedTeamWorkerId) {
        const inspectedView = syncClient.getWorkerWorkspaceView(ui.expandedTeamWorkerId);
        if (inspectedView && !inspectedView.worker.assignedAccountIds.includes(snap.accountId)) {
          syncClient.toggleTeamWorkerAccount(inspectedView.worker.id, snap.accountId);
        }
      }
      ui.wizardAccountId = snap.accountId;
      showToast(snap.message || 'Запрос подключения выполнен');
    } catch (err) {
      ui.wizardError = err instanceof Error ? err.message : 'Ошибка подключения';
    } finally {
      ui.wizardBusy = false;
      renderApp(syncClient.getState());
    }
  });

  document.getElementById('wiz-submit-challenge-btn')?.addEventListener('click', async () => {
    if (!ui.wizardAccountId) return;
    const code = (document.getElementById('wiz-challenge-code') as HTMLInputElement | null)?.value || '';
    const connSnap = syncClient.getState().connectionSnapshots[ui.wizardAccountId];
    ui.wizardBusy = true;
    ui.wizardError = null;
    renderApp(syncClient.getState());

    try {
      const snap = await syncClient.submitChallenge({
        accountId: ui.wizardAccountId,
        code: code || (connSnap?.challengeKind === 'qr_scan' ? 'qr-confirmed' : ''),
        password: code,
        challengeKind: connSnap?.challengeKind,
      });
      showToast(snap.message || 'Подтверждение завершено');
    } catch (err) {
      ui.wizardError = err instanceof Error ? err.message : 'Неверный код';
    } finally {
      ui.wizardBusy = false;
      renderApp(syncClient.getState());
    }
  });

  document.getElementById('wiz-health-btn')?.addEventListener('click', async () => {
    if (!ui.wizardAccountId) return;
    ui.wizardBusy = true;
    ui.wizardError = null;
    renderApp(syncClient.getState());

    try {
      ui.wizardHealthResult = await syncClient.healthCheck(ui.wizardAccountId);
      showToast(ui.wizardHealthResult.message);
    } catch (err) {
      ui.wizardError = err instanceof Error ? err.message : 'Ошибка health-check';
    } finally {
      ui.wizardBusy = false;
      renderApp(syncClient.getState());
    }
  });

  document.getElementById('wiz-disconnect-btn')?.addEventListener('click', async () => {
    if (!ui.wizardAccountId) return;
    try {
      await syncClient.disconnect(ui.wizardAccountId);
      showToast('Сессия аккаунта остановлена');
    } catch (err) {
      ui.wizardError = err instanceof Error ? err.message : 'Ошибка отключения';
      renderApp(syncClient.getState());
    }
  });

  document.querySelectorAll<HTMLElement>('[data-expand-account]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.expandedAccountId = btn.dataset.expandAccount || null;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-collapse-account]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.expandedAccountId = null;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-save-account]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.saveAccount!;
      const modeEl = document.getElementById(`exp-mode-${id}`) as HTMLSelectElement | null;
      const toneEl = document.getElementById(`exp-tone-${id}`) as HTMLInputElement | null;
      const promptEl = document.getElementById(`exp-prompt-${id}`) as HTMLTextAreaElement | null;
      const stopWordsEl = document.getElementById(`exp-stopwords-${id}`) as HTMLInputElement | null;
      const proxyEl = document.getElementById(`exp-proxy-${id}`) as HTMLInputElement | null;
      const limitEl = document.getElementById(`exp-limit-${id}`) as HTMLInputElement | null;

      const curRole = syncClient.getState().session.role;
      const allowAiEdit = curRole === 'tech_admin' || curRole === 'worker_gl' || curRole === 'girl';
      try {
        await syncClient.updateAccountSettings(id, {
          proxy: proxyEl ? proxyEl.value.trim() : undefined,
          dailyLimit: limitEl && Number(limitEl.value) > 0 ? Number(limitEl.value) : undefined,
          ...(allowAiEdit
            ? {
                aiOperator: {
                  ...(modeEl ? { mode: modeEl.value as AiOperatorMode } : {}),
                  ...(toneEl ? { tone: toneEl.value.trim() } : {}),
                  ...(promptEl ? { personaPrompt: promptEl.value.trim() } : {}),
                  ...(stopWordsEl ? { stopWords: stopWordsEl.value.trim() } : {}),
                },
              }
            : {}),
        });
        showToast('Настройки аккаунта сохранены');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка сохранения настроек');
      }
    });
  });

  document.querySelectorAll<HTMLElement>('[data-refresh-token]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.refreshToken;
      if (!id) return;
      try {
        const res = await syncClient.refreshAccountToken(id);
        showToast(res.message || 'OAuth токен обновлён');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Не удалось обновить OAuth токен');
      }
    });
  });

  document.querySelectorAll<HTMLElement>('[data-setup-oauth-platform]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const plat = btn.dataset.setupOauthPlatform as PlatformId;
      if (!plat) return;
      ui.activeTab = 'profile';
      ui.platformFilter = plat;
      ui.wizardOpen = true;
      ui.wizardAccountId = null;
      ui.wizardPlatform = plat;
      ui.wizardOAuthConfigOpen = true;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-open-dev-portal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const url = btn.dataset.openDevPortal;
      if (url) void openOfficialUrl(url);
    });
  });

  document.querySelectorAll<HTMLElement>('[data-delete-account]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.deleteAccount!;
      try {
        await syncClient.deleteAccount(id);
        if (ui.expandedAccountId === id) ui.expandedAccountId = null;
        if (ui.wizardAccountId === id) {
          ui.wizardAccountId = null;
          ui.wizardOpen = false;
        }
        showToast('Аккаунт удалён');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка удаления аккаунта');
      }
    });
  });

  document.querySelectorAll<HTMLElement>('[data-expand-contact]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.expandedContactId = btn.dataset.expandContact || null;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-collapse-contact]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.expandedContactId = null;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-analyze-bio]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const contactId = btn.dataset.analyzeBio;
      if (!contactId) return;
      const inputEl = document.getElementById(`bio-input-${contactId}`) as HTMLInputElement | null;
      const extraText = inputEl?.value.trim() || '';
      if (inputEl) inputEl.value = '';
      try {
        await syncClient.analyzeContactBio(contactId, extraText || undefined);
        showToast('Нейросеть обновила био, стиль и предпочтения собеседника');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка обновления био');
      }
    });
  });

  document.querySelectorAll<HTMLElement>('[data-cycle-warmup]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.cycleWarmup!;
      const contact = syncClient.getState().contacts.find((c) => c.id === id);
      if (!contact) return;
      const order: WarmupStatus[] = ['ok', 'good', 'bad'];
      const next = order[(order.indexOf(contact.warmupStatus) + 1) % order.length];
      try {
        await syncClient.updateContactWarmup(id, next, contact.warmupReason);
        showToast(`Статус ${contact.displayName}: ${WARMUP_META[next].label}`);
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка обновления статуса');
      }
    });
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-aipause]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.toggleAipause!;
      const contact = syncClient.getState().contacts.find((c) => c.id === id);
      if (!contact) return;
      try {
        await syncClient.toggleContactAi(id);
        showToast(contact.aiPaused ? 'ИИ для чата возобновлён' : 'ИИ для чата поставлен на паузу');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка переключения ИИ');
      }
    });
  });

  document.querySelectorAll<HTMLElement>('[data-dispatch-media]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mediaId = btn.dataset.dispatchMedia!;
      const contactId = btn.dataset.dispatchContact!;
      try {
        const ok = await syncClient.dispatchMediaToContact(contactId, mediaId);
        showToast(ok ? 'Медиа отправлено (записано в anti-repeat историю)' : 'Этот файл уже отправлялся контакту');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка отправки медиа');
      }
    });
  });

  document.querySelectorAll<HTMLElement>('[data-approve-draft]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const draftId = btn.dataset.approveDraft!;
      const contactId = btn.dataset.draftContact!;
      const contact = syncClient.getState().contacts.find((c) => c.id === contactId);
      const draft = contact?.aiDrafts.find((d) => d.id === draftId);
      if (!draft) return;
      try {
        const ok = await syncClient.sendContactReply(contactId, {
          text: draft.text,
          mediaId: draft.mediaId,
          draftId,
        });
        showToast(ok ? 'Черновик подтверждён и отправлен' : 'Медиа из черновика уже отправлялось');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка отправки черновика');
      }
    });
  });

  document.querySelectorAll<HTMLElement>('[data-send-reply]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const contactId = btn.dataset.sendReply!;
      const input = document.getElementById(`reply-text-${contactId}`) as HTMLInputElement | null;
      const text = input?.value.trim() || '';
      if (!text) return;
      try {
        await syncClient.sendContactReply(contactId, { text });
        showToast('Сообщение отправлено');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка отправки ответа');
      }
    });
  });

  document.getElementById('toggle-add-contact-btn')?.addEventListener('click', () => {
    ui.contactFormOpen = !ui.contactFormOpen;
    if (ui.contactFormOpen) ui.inboundSimOpen = false;
    renderApp(syncClient.getState());
  });
  document.getElementById('close-add-contact-btn')?.addEventListener('click', () => {
    ui.contactFormOpen = false;
    renderApp(syncClient.getState());
  });
  document.getElementById('toggle-inbound-sim-btn')?.addEventListener('click', () => {
    ui.inboundSimOpen = !ui.inboundSimOpen;
    if (ui.inboundSimOpen) ui.contactFormOpen = false;
    renderApp(syncClient.getState());
  });
  document.getElementById('close-inbound-sim-btn')?.addEventListener('click', () => {
    ui.inboundSimOpen = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('add-contact-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const linkedAccountId = (document.getElementById('cnt-account') as HTMLSelectElement).value;
    const displayName = (document.getElementById('cnt-name') as HTMLInputElement).value.trim();
    const handle = (document.getElementById('cnt-handle') as HTMLInputElement).value.trim();
    const lastMessagePreview = (document.getElementById('cnt-preview') as HTMLInputElement).value.trim();
    try {
      await syncClient.createContact({ linkedAccountId, displayName, handle, lastMessagePreview });
      ui.contactFormOpen = false;
      showToast(`Контакт ${displayName} добавлен`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка создания контакта');
    }
  });

  document.getElementById('inbound-sim-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const accountId = (document.getElementById('sim-account') as HTMLSelectElement).value;
    const senderHandle = (document.getElementById('sim-handle') as HTMLInputElement).value.trim();
    const text = (document.getElementById('sim-text') as HTMLInputElement).value.trim();
    try {
      const res = await syncClient.simulateInboundEvent({ accountId, senderHandle, text });
      showToast(`Роутер: ${res.actionTaken} · статус: ${WARMUP_META[res.warmupStatus].label}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка симуляции входящего');
    }
  });

  const stopMeterLoop = () => {
    if (activeMeterRafId !== null) {
      cancelAnimationFrame(activeMeterRafId);
      activeMeterRafId = null;
    }
    activeAnalyser = null;
    if (activeAudioCtx) {
      void activeAudioCtx.close().catch(() => {});
      activeAudioCtx = null;
    }
  };

  const stopTimerLoop = () => {
    if (activeRecordTimerId !== null) {
      clearInterval(activeRecordTimerId);
      activeRecordTimerId = null;
    }
  };

  const stopStudioCapture = () => {
    stopTimerLoop();
    stopMeterLoop();
    if (activeRecorder && activeRecorder.state !== 'inactive') {
      try {
        activeRecorder.onstop = null;
        activeRecorder.stop();
      } catch {
        // Ignore stop errors
      }
    }
    activeRecorder = null;
    if (activeMediaStream) {
      activeMediaStream.getTracks().forEach((t) => t.stop());
      activeMediaStream = null;
    }
    ui.isRecording = false;
    ui.isRecordPaused = false;
    ui.isCameraPreviewOn = false;
  };

  const startLiveMeter = (stream: MediaStream) => {
    stopMeterLoop();
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx || stream.getAudioTracks().length === 0) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      activeAudioCtx = ctx;
      activeAnalyser = analyser;
      const bins = new Uint8Array(analyser.frequencyBinCount);

      const tickMeter = () => {
        if (!activeAnalyser) return;
        const container = document.getElementById('rec-meter-bars');
        if (container) {
          activeAnalyser.getByteFrequencyData(bins);
          const bars = container.querySelectorAll<HTMLElement>('.rec-meter-bar');
          bars.forEach((bar, idx) => {
            const val = bins[idx % bins.length] || 0;
            const pct = ui.isRecordPaused ? 12 : Math.max(12, Math.min(100, Math.round((val / 220) * 100)));
            bar.style.height = `${pct}%`;
          });
        }
        activeMeterRafId = requestAnimationFrame(tickMeter);
      };
      activeMeterRafId = requestAnimationFrame(tickMeter);
    } catch {
      // Ignore AudioContext availability
    }
  };

  const attachLiveVideoPreview = () => {
    const liveEl = document.getElementById('rec-live-video') as HTMLVideoElement | null;
    if (liveEl && activeMediaStream) {
      if (liveEl.srcObject !== activeMediaStream) {
        liveEl.srcObject = activeMediaStream;
      }
      void liveEl.play().catch(() => {});
    }
  };

  const refreshMediaDevices = async () => {
    const { mics, cams } = await enumerateMediaDevicesList();
    ui.availableMics = mics;
    ui.availableCams = cams;
  };

  const handleSelectedFile = (file: File) => {
    const isVideo = file.type.startsWith('video/');
    if (ui.recordedPreviewUrl) {
      URL.revokeObjectURL(ui.recordedPreviewUrl);
    }
    activeRecordedBlob = file;
    ui.recordedType = isVideo ? 'circle' : 'voice';
    ui.recordedFileName = file.name;
    ui.recordedMimeType = file.type || (isVideo ? 'video/mp4' : 'audio/ogg');
    ui.recordedPreviewUrl = URL.createObjectURL(file);
    ui.recorderStatusText = `Файл загружен: ${file.name}`;
    ui.recorderStatusError = false;
    const reader = new FileReader();
    reader.onloadend = () => {
      ui.recordedDataUrl =
        typeof reader.result === 'string' && reader.result.length < 400_000 ? reader.result : null;
      renderApp(syncClient.getState());
    };
    reader.readAsDataURL(file);
  };

  const isCaptureSecure = () =>
    typeof window === 'undefined' ||
    window.isSecureContext ||
    window.location.protocol === 'file:' ||
    ['localhost', '127.0.0.1'].includes(window.location.hostname);

  const startCameraPreviewOnly = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      ui.recorderStatusText = isCaptureSecure()
        ? 'Камера недоступна в этой среде — выберите готовый видеофайл.'
        : describeMediaCaptureError(null, false);
      ui.recorderStatusError = true;
      renderApp(syncClient.getState());
      return;
    }
    stopStudioCapture();
    try {
      const { stream, videoWithoutAudio } = await acquireStudioMediaStream('circle', {
        audioDeviceId: ui.selectedMicId || undefined,
        videoDeviceId: ui.selectedCamId || undefined,
        facingMode: ui.cameraFacingMode,
      });
      activeMediaStream = stream;
      ui.isCameraPreviewOn = true;
      ui.recorderStatusText = videoWithoutAudio
        ? 'Камера активна (без микрофона) — проверьте кадр и нажмите «Начать запись кружка».'
        : 'Камера активна — проверьте кадр и нажмите «Начать запись кружка».';
      ui.recorderStatusError = false;
      await refreshMediaDevices();
      renderApp(syncClient.getState());
      attachLiveVideoPreview();
      startLiveMeter(stream);
    } catch (err) {
      ui.isCameraPreviewOn = false;
      const errMsg = describeMediaCaptureError(err, isCaptureSecure());
      ui.recorderStatusText = errMsg;
      ui.recorderStatusError = true;
      showToast(errMsg);
      renderApp(syncClient.getState());
    }
  };

  const startStudioRecording = async () => {
    const kind: MediaType = ui.studioMode === 'circle' ? 'circle' : 'voice';
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      ui.recorderStatusText = isCaptureSecure()
        ? 'Запись с микрофона/камеры не поддерживается в этом браузере — перейдите на вкладку «Загрузить файл».'
        : describeMediaCaptureError(null, false);
      ui.recorderStatusError = true;
      renderApp(syncClient.getState());
      return;
    }

    if (ui.recordedPreviewUrl) {
      URL.revokeObjectURL(ui.recordedPreviewUrl);
      ui.recordedPreviewUrl = null;
    }
    activeRecordedBlob = null;
    ui.recordedDataUrl = null;

    try {
      let stream = activeMediaStream;
      let videoWithoutAudio = false;
      const needsVideo = kind === 'circle';
      const hasMatchingTracks =
        stream &&
        stream.active &&
        (!needsVideo || stream.getVideoTracks().some((t) => t.readyState === 'live')) &&
        stream.getAudioTracks().some((t) => t.readyState === 'live');

      if (!hasMatchingTracks) {
        stopStudioCapture();
        const acquired = await acquireStudioMediaStream(kind, {
          audioDeviceId: ui.selectedMicId || undefined,
          videoDeviceId: ui.selectedCamId || undefined,
          facingMode: ui.cameraFacingMode,
        });
        stream = acquired.stream;
        videoWithoutAudio = acquired.videoWithoutAudio;
        activeMediaStream = stream;
      }

      await refreshMediaDevices();
      const supportedMime = getSupportedRecorderMimeType(kind);
      const fallbackMime = chooseRecorderMimeType(kind);
      const chunks: BlobPart[] = [];
      let recorder: MediaRecorder;
      try {
        recorder = supportedMime
          ? new MediaRecorder(stream!, { mimeType: supportedMime })
          : new MediaRecorder(stream!);
      } catch {
        recorder = new MediaRecorder(stream!);
      }

      activeRecorder = recorder;
      activeRecordAccumulatedMs = 0;
      activeRecordStartedAt = Date.now();
      ui.recordedElapsedMs = 0;
      ui.isRecording = true;
      ui.isRecordPaused = false;
      ui.isCameraPreviewOn = needsVideo;
      ui.recordedType = kind;
      ui.recorderStatusText = videoWithoutAudio
        ? 'Идёт запись кружка без звука (микрофон не найден)...'
        : kind === 'circle'
          ? 'Идёт запись видео-кружка (макс. 1:00)...'
          : 'Идёт запись голосового сообщения...';
      ui.recorderStatusError = false;

      const maxMs = kind === 'circle' ? 60_000 : 180_000;
      const maxLabel = kind === 'circle' ? '1:00' : '3:00';

      stopTimerLoop();
      activeRecordTimerId = setInterval(() => {
        if (!ui.isRecording || ui.isRecordPaused) return;
        const elapsed = activeRecordAccumulatedMs + (Date.now() - activeRecordStartedAt);
        ui.recordedElapsedMs = elapsed;
        const timerEl = document.getElementById('rec-timer-pill');
        if (timerEl) timerEl.textContent = `${formatMediaDuration(elapsed)} / ${maxLabel}`;
        const fillEl = document.getElementById('rec-progress-fill');
        if (fillEl) fillEl.style.width = `${Math.min(100, Math.round((elapsed / maxMs) * 100))}%`;
        if (elapsed >= maxMs && activeRecorder && activeRecorder.state !== 'inactive') {
          try {
            activeRecorder.requestData?.();
          } catch {
            // Ignore requestData unsupported
          }
          activeRecorder.stop();
        }
      }, 200);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
      };

      recorder.onstop = () => {
        stopTimerLoop();
        stopMeterLoop();
        const totalMs = Math.max(
          1000,
          activeRecordAccumulatedMs + (ui.isRecordPaused ? 0 : Date.now() - activeRecordStartedAt)
        );
        const mimeType = recorder.mimeType || supportedMime || fallbackMime;
        const blob = new Blob(chunks, { type: mimeType });
        const dur = formatMediaDuration(totalMs);

        if (activeMediaStream) {
          activeMediaStream.getTracks().forEach((t) => t.stop());
          activeMediaStream = null;
        }
        activeRecorder = null;
        ui.isRecording = false;
        ui.isRecordPaused = false;
        ui.isCameraPreviewOn = false;

        if (blob.size === 0) {
          activeRecordedBlob = null;
          ui.recorderStatusText = 'Запись получилась пустой (0 байт). Задержите запись хотя бы на 1 секунду.';
          ui.recorderStatusError = true;
          renderApp(syncClient.getState());
          return;
        }

        activeRecordedBlob = blob;
        ui.recordedElapsedMs = totalMs;
        ui.recordedPreviewUrl = URL.createObjectURL(blob);
        ui.recordedMimeType = mimeType;
        ui.recordedDuration = dur;
        ui.recordedFileName = buildRecorderFileName(kind, mimeType);
        ui.recorderStatusText = `Запись готова (${dur} · ${Math.max(1, Math.round(blob.size / 1024))} КБ). Нажмите «Сохранить в базу».`;
        ui.recorderStatusError = false;
        renderApp(syncClient.getState());

        try {
          const reader = new FileReader();
          reader.onloadend = () => {
            if (typeof reader.result === 'string' && reader.result.length < 400_000) {
              ui.recordedDataUrl = reader.result;
            }
          };
          reader.readAsDataURL(blob);
        } catch {
          // IndexedDB holds the full Blob regardless of dataUrl limit
        }
      };

      try {
        recorder.start(250);
      } catch {
        recorder.start();
      }
      renderApp(syncClient.getState());
      attachLiveVideoPreview();
      startLiveMeter(stream!);
    } catch (err) {
      stopStudioCapture();
      const errMsg = describeMediaCaptureError(err, isCaptureSecure());
      ui.recorderStatusText = errMsg;
      ui.recorderStatusError = true;
      showToast(errMsg);
      renderApp(syncClient.getState());
    }
  };

  attachLiveVideoPreview();

  document.getElementById('toggle-add-media-btn')?.addEventListener('click', () => {
    if (ui.mediaFormOpen) {
      stopStudioCapture();
      ui.mediaFormOpen = false;
      renderApp(syncClient.getState());
    } else {
      ui.mediaFormOpen = true;
      ui.recorderStatusError = false;
      renderApp(syncClient.getState());
      void refreshMediaDevices().then(() => {
        if (ui.mediaFormOpen && !ui.isRecording && (ui.availableMics.length > 0 || ui.availableCams.length > 0)) {
          renderApp(syncClient.getState());
        }
      });
    }
  });

  document.getElementById('close-add-media-btn')?.addEventListener('click', () => {
    stopStudioCapture();
    ui.mediaFormOpen = false;
    renderApp(syncClient.getState());
  });

  document.querySelectorAll<HTMLElement>('[data-studio-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.studioMode as 'voice' | 'circle' | 'file';
      if (!next || next === ui.studioMode) return;
      stopStudioCapture();
      ui.studioMode = next;
      if (next === 'voice' || next === 'circle') {
        ui.recordedType = next;
      }
      ui.recorderStatusError = false;
      ui.recorderStatusText =
        next === 'circle'
          ? 'Включите камеру или сразу нажмите «Начать запись кружка».'
          : next === 'voice'
            ? 'Нажмите «Начать запись ГС» и говорите в микрофон.'
            : 'Выберите или перетащите готовый аудио/видеофайл.';
      renderApp(syncClient.getState());
    });
  });

  document.getElementById('rec-preview-cam-btn')?.addEventListener('click', () => {
    void startCameraPreviewOnly();
  });

  document.getElementById('rec-flip-cam-btn')?.addEventListener('click', () => {
    ui.cameraFacingMode = ui.cameraFacingMode === 'user' ? 'environment' : 'user';
    ui.selectedCamId = '';
    ui.mirrorCamera = ui.cameraFacingMode === 'user';
    if (ui.isCameraPreviewOn && !ui.isRecording) {
      void startCameraPreviewOnly();
    } else {
      renderApp(syncClient.getState());
    }
  });

  document.getElementById('rec-mirror-btn')?.addEventListener('click', () => {
    ui.mirrorCamera = !ui.mirrorCamera;
    renderApp(syncClient.getState());
    attachLiveVideoPreview();
  });

  document.getElementById('rec-mic-select')?.addEventListener('change', (ev) => {
    ui.selectedMicId = (ev.target as HTMLSelectElement).value;
  });

  document.getElementById('rec-cam-select')?.addEventListener('change', (ev) => {
    ui.selectedCamId = (ev.target as HTMLSelectElement).value;
    if (ui.isCameraPreviewOn && !ui.isRecording) {
      void startCameraPreviewOnly();
    }
  });

  document.getElementById('rec-start-btn')?.addEventListener('click', () => {
    void startStudioRecording();
  });

  document.getElementById('rec-pause-btn')?.addEventListener('click', () => {
    if (!activeRecorder) return;
    if (activeRecorder.state === 'recording' && typeof activeRecorder.pause === 'function') {
      activeRecorder.pause();
      activeRecordAccumulatedMs += Date.now() - activeRecordStartedAt;
      ui.isRecordPaused = true;
      ui.recorderStatusText = 'Запись на паузе — нажмите «Продолжить» или «Готово».';
      renderApp(syncClient.getState());
      attachLiveVideoPreview();
    } else if (activeRecorder.state === 'paused' && typeof activeRecorder.resume === 'function') {
      activeRecorder.resume();
      activeRecordStartedAt = Date.now();
      ui.isRecordPaused = false;
      ui.recorderStatusText = 'Продолжаем запись...';
      renderApp(syncClient.getState());
      attachLiveVideoPreview();
    }
  });

  document.getElementById('rec-stop-btn')?.addEventListener('click', () => {
    if (activeRecorder && activeRecorder.state !== 'inactive') {
      try {
        activeRecorder.requestData?.();
      } catch {
        // Ignore if requestData unsupported
      }
      activeRecorder.stop();
    }
  });

  document.getElementById('rec-cancel-btn')?.addEventListener('click', () => {
    stopStudioCapture();
    ui.recordedElapsedMs = 0;
    ui.recorderStatusText = 'Запись отменена.';
    ui.recorderStatusError = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('rec-clear-take-btn')?.addEventListener('click', () => {
    if (ui.recordedPreviewUrl) {
      URL.revokeObjectURL(ui.recordedPreviewUrl);
    }
    activeRecordedBlob = null;
    ui.recordedPreviewUrl = null;
    ui.recordedDataUrl = null;
    ui.recordedFileName = '';
    ui.recordedElapsedMs = 0;
    ui.recorderStatusText = 'Дубль очищен — можно записать заново.';
    renderApp(syncClient.getState());
  });

  const dropzoneEl = document.getElementById('media-dropzone');
  dropzoneEl?.addEventListener('dragover', (ev) => {
    ev.preventDefault();
    dropzoneEl.classList.add('is-dragover');
  });
  dropzoneEl?.addEventListener('dragleave', () => {
    dropzoneEl.classList.remove('is-dragover');
  });
  dropzoneEl?.addEventListener('drop', (ev) => {
    ev.preventDefault();
    dropzoneEl.classList.remove('is-dragover');
    const file = ev.dataTransfer?.files?.[0];
    if (file) handleSelectedFile(file);
  });

  document.getElementById('media-file-input')?.addEventListener('change', (ev) => {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (file) handleSelectedFile(file);
  });

  document.getElementById('rec-native-capture-input')?.addEventListener('change', (ev) => {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (file) handleSelectedFile(file);
  });

  document.getElementById('add-media-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const type = (document.getElementById('med-type') as HTMLSelectElement).value as MediaType;
    const categoryId = (document.getElementById('med-cat') as HTMLSelectElement).value;
    const rawTitle = (document.getElementById('med-title') as HTMLInputElement).value.trim();
    const title =
      rawTitle || `${type === 'circle' ? 'Кружок' : 'ГС'} (${ui.recordedDuration || '0:05'})`;
    const variationGroup = (document.getElementById('med-group') as HTMLInputElement).value.trim();
    const aiTrigger = (document.getElementById('med-trigger') as HTMLInputElement).value.trim();
    const transcript = (document.getElementById('med-transcript') as HTMLInputElement).value.trim();
    const blobToPersist = activeRecordedBlob;
    const previewUrlToKeep = ui.recordedPreviewUrl;

    try {
      const created = await syncClient.createMediaItem({
        type,
        categoryId,
        title,
        variationGroup,
        aiTrigger,
        transcript,
        fileName: ui.recordedFileName || undefined,
        duration: ui.recordedDuration,
        storageKey: ui.recordedDataUrl || undefined,
        mimeType: ui.recordedMimeType || undefined,
      });
      if (created) {
        if (previewUrlToKeep) {
          localBlobPreviewUrls.set(created.id, previewUrlToKeep);
        }
        if (blobToPersist) {
          await saveRecordedBlob(created.id, blobToPersist);
        }
      }
      stopStudioCapture();
      activeRecordedBlob = null;
      ui.mediaFormOpen = false;
      ui.recordedDataUrl = null;
      ui.recordedPreviewUrl = null;
      ui.recordedFileName = '';
      ui.recordedElapsedMs = 0;
      renderApp(syncClient.getState());
      showToast(`Сохранено в базу: ${title}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка добавления медиа');
    }
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-media-cat]').forEach((head) => {
    head.addEventListener('click', () => {
      const catId = head.dataset.toggleMediaCat;
      if (catId) syncClient.toggleMediaCategory(catId);
    });
  });

  document.querySelectorAll<HTMLSelectElement>('[data-move-media-cat]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      const mediaId = sel.dataset.moveMediaCat;
      if (!mediaId) return;
      await syncClient.updateMediaItem(mediaId, { categoryId: sel.value });
      showToast('Запись перенесена в другую категорию');
    });
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-media-antirepeat]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mediaId = btn.dataset.toggleMediaAntirepeat;
      if (!mediaId) return;
      const item = syncClient.getState().mediaItems.find((m) => m.id === mediaId);
      if (!item) return;
      await syncClient.updateMediaItem(mediaId, { antiRepeat: !item.antiRepeat });
      showToast(item.antiRepeat ? 'Анти-повтор отключён' : 'Анти-повтор включён');
    });
  });

  document.querySelectorAll<HTMLElement>('[data-download-media]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.downloadMedia || '';
      const item = syncClient.getState().mediaItems.find((m) => m.id === id);
      const src = localBlobPreviewUrls.get(id) || item?.storageKey;
      if (!item || !src) return;
      const a = document.createElement('a');
      a.href = src;
      a.download = item.fileName || `${item.type}.webm`;
      a.click();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-delete-media]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const mediaId = btn.dataset.deleteMedia;
      if (!mediaId) return;
      if (ui.playingMediaId === mediaId) {
        activeAudioPlayer?.pause();
        activeAudioPlayer = null;
        ui.playingMediaId = null;
      }
      localBlobPreviewUrls.delete(mediaId);
      await deleteRecordedBlob(mediaId);
      await syncClient.deleteMediaItem(mediaId);
      showToast('Запись удалена из базы');
    });
  });

  document.getElementById('media-sim-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const text = (document.getElementById('media-sim-input') as HTMLInputElement).value.trim();
    const contactId = (document.getElementById('media-sim-contact') as HTMLSelectElement).value || undefined;
    if (!text) return;
    try {
      const sim = await syncClient.simulateMediaMatch(text, contactId);
      ui.mediaSimResult = {
        warmupStatus: sim.warmupStatus,
        reason: sim.reason,
        mediaTitle: sim.media?.title ?? null,
      };
      renderApp(syncClient.getState());
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка симулятора ИИ');
    }
  });

  document.querySelectorAll<HTMLElement>('[data-deeplink-plat]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const plat = btn.dataset.deeplinkPlat as PlatformId;
      const handle = btn.dataset.deeplinkHandle || '';
      const url = await openMessengerDeepLink(plat, handle);
      showToast(`Открытие ссылки: ${url}`);
    });
  });

  document.querySelectorAll<HTMLElement>('[data-chat-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.chatViewMode = (btn.dataset.chatView as 'grid' | 'kanban') || 'grid';
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-warmup-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.chatWarmupFilter = (btn.dataset.warmupFilter as 'all' | WarmupStatus) || 'all';
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-traffic-period]').forEach((btn) => {
    btn.addEventListener('click', () => {
      syncClient.setTrafficPeriod(btn.dataset.trafficPeriod as '24h' | '7d' | '30d');
    });
  });

  document.querySelectorAll<HTMLElement>('[data-expand-traffic-worker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const workerId = btn.dataset.expandTrafficWorker || null;
      ui.expandedTrafficWorkerId = ui.expandedTrafficWorkerId === workerId ? null : workerId;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-jump-admin-worker]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const workerId = btn.dataset.jumpAdminWorker || null;
      const tw = workerId
        ? syncClient.getState().teamWorkers.find((w) => w.id === workerId)
        : undefined;
      ui.activeTab = 'admin-workers';
      ui.expandedTeamWorkerId = workerId;
      ui.adminWorkerSubtab = 'all';
      if (tw?.aiWorkerId) {
        ui.activeWorkerId = tw.aiWorkerId;
      }
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-preview-media]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.previewMediaId || '';
      if (ui.playingMediaId === id) {
        activeAudioPlayer?.pause();
        activeAudioPlayer = null;
        ui.playingMediaId = null;
        renderApp(syncClient.getState());
        return;
      }

      activeAudioPlayer?.pause();
      activeAudioPlayer = null;
      ui.playingMediaId = id;

      const item = syncClient.getState().mediaItems.find((m) => m.id === id);
      const src = localBlobPreviewUrls.get(id) || item?.storageKey;
      if (item?.type === 'circle' && src && (src.startsWith('blob:') || src.startsWith('data:'))) {
        renderApp(syncClient.getState());
        const vid = document.querySelector(`video[data-circle-player="${id}"]`) as HTMLVideoElement | null;
        if (vid) {
          vid.onended = () => {
            if (ui.playingMediaId === id) {
              ui.playingMediaId = null;
              renderApp(syncClient.getState());
            }
          };
          void vid.play().catch(() => {
            vid.muted = true;
            void vid.play().catch(() => {});
          });
        }
        showToast(`Воспроизведение кружка: ${btn.dataset.previewMedia}`);
        return;
      }

      if (src && (src.startsWith('blob:') || src.startsWith('data:'))) {
        const audio = new Audio(src);
        activeAudioPlayer = audio;
        audio.onended = () => {
          if (ui.playingMediaId === id) {
            ui.playingMediaId = null;
            renderApp(syncClient.getState());
          }
        };
        void audio.play().catch(() => {});
        renderApp(syncClient.getState());
        showToast(`Воспроизведение: ${btn.dataset.previewMedia}`);
        return;
      }

      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = 528;
          gain.gain.setValueAtTime(0.08, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.35);
        }
      } catch {
        // Ignore audio context restriction
      }
      renderApp(syncClient.getState());
      setTimeout(() => {
        if (ui.playingMediaId === id) {
          ui.playingMediaId = null;
          renderApp(syncClient.getState());
        }
      }, 1500);
      showToast(`Демо-превью: ${btn.dataset.previewMedia} (запишите свой файл выше)`);
    });
  });

  document.querySelectorAll<HTMLElement>('[data-role-switch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.roleSwitch as TeamRole;
      switchToRole(next);
    });
  });

  document.getElementById('cfg-save-role-settings-btn')?.addEventListener('click', () => {
    const role = syncClient.getState().session.role;
    if (role === 'tech_admin') {
      const tempVal = Number((document.getElementById('rs-tech-temp') as HTMLInputElement | null)?.value);
      const tokVal = Number((document.getElementById('rs-tech-tokens') as HTMLInputElement | null)?.value);
      const quotaVal = Number((document.getElementById('rs-tech-quota') as HTMLInputElement | null)?.value);
      const stopRaw = (document.getElementById('rs-tech-global-stop') as HTMLInputElement | null)?.value || '';
      const stopList = stopRaw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      syncClient.updateRoleSettings({
        techAdmin: {
          globalModelFallback: Boolean((document.getElementById('rs-tech-fallback') as HTMLInputElement | null)?.checked),
          strictStopWordsGuard: Boolean((document.getElementById('rs-tech-stopwords') as HTMLInputElement | null)?.checked),
          autoPromptAudit: Boolean((document.getElementById('rs-tech-audit') as HTMLInputElement | null)?.checked),
          automationPaused: Boolean((document.getElementById('rs-tech-killswitch') as HTMLInputElement | null)?.checked),
          fastBioModel: (document.getElementById('rs-tech-fast-model') as HTMLInputElement | null)?.value.trim() || 'gpt-4o-mini',
          vipChatModel: (document.getElementById('rs-tech-vip-model') as HTMLInputElement | null)?.value.trim() || 'gpt-4o',
          defaultTemperature: Number.isFinite(tempVal) ? tempVal : 0.8,
          maxPromptTokens: Number.isFinite(tokVal) ? tokVal : 480,
          dailyTokenQuota: Number.isFinite(quotaVal) ? quotaVal : 250000,
          globalStopWords: stopList,
          bioPromptTemplate: (document.getElementById('rs-tech-bio-prompt') as HTMLInputElement | null)?.value.trim() || '',
        },
      });
    } else if (role === 'owner') {
      const slaVal = Number((document.getElementById('rs-owner-sla') as HTMLInputElement | null)?.value);
      const quotaVal = Number((document.getElementById('rs-owner-quota') as HTMLInputElement | null)?.value);
      const readyAlertMin = Number((document.getElementById('rs-owner-ready-alert') as HTMLInputElement | null)?.value);
      syncClient.updateRoleSettings({
        owner: {
          autoRebalanceChats: Boolean((document.getElementById('rs-owner-rebalance') as HTMLInputElement | null)?.checked),
          alertOnConversionDrop: Boolean((document.getElementById('rs-owner-alert') as HTMLInputElement | null)?.checked),
          requirePostApproval: Boolean((document.getElementById('rs-owner-approval') as HTMLInputElement | null)?.checked),
          shiftRosterEnabled: Boolean((document.getElementById('rs-owner-shifts') as HTMLInputElement | null)?.checked),
          targetReplySlaSec: Number.isFinite(slaVal) ? slaVal : 30,
          maxTeamDailyQuota: Number.isFinite(quotaVal) ? quotaVal : 220,
          readyLeadAlertMinutes: Number.isFinite(readyAlertMin) ? readyAlertMin : 10,
        },
      });
    } else {
      const shiftVal = ((document.getElementById('rs-aw-shift') as HTMLSelectElement | null)?.value || 'online') as
        | 'online'
        | 'busy'
        | 'break';
      const aiModeVal = ((document.getElementById('rs-aw-aimode') as HTMLSelectElement | null)?.value || 'autopilot') as AiOperatorMode;
      const camVal = ((document.getElementById('rs-aw-camera') as HTMLSelectElement | null)?.value || 'user') as 'user' | 'environment';
      const compact = Boolean((document.getElementById('rs-aw-compact') as HTMLInputElement | null)?.checked);
      ui.sidebarCollapsed = compact;
      ui.cameraFacingMode = camVal;
      syncClient.updateRoleSettings({
        automatedWorker: {
          workerShiftStatus: shiftVal,
          defaultAiMode: aiModeVal,
          studioDefaultCamera: camVal,
          personalStopTopics: (document.getElementById('rs-aw-stoptopics') as HTMLInputElement | null)?.value.trim() || '',
          manualOverridePausedAi: Boolean((document.getElementById('rs-aw-manual') as HTMLInputElement | null)?.checked),
          autoSendMediaOnReady: Boolean((document.getElementById('rs-aw-autoready') as HTMLInputElement | null)?.checked),
          alertOnSubWorkerFailures: Boolean((document.getElementById('rs-aw-subalerts') as HTMLInputElement | null)?.checked),
          soundNotifications: Boolean((document.getElementById('rs-aw-sound') as HTMLInputElement | null)?.checked),
          autoPlayMediaPreview: Boolean((document.getElementById('rs-aw-preview') as HTMLInputElement | null)?.checked),
          compactWorkspace: compact,
        },
      });
    }
    showToast(`Настройки роли «${ROLE_LABELS[role]}» сохранены`);
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-assigned]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.toggleAssigned!;
      const session = syncClient.getState().session;
      const set = new Set(session.assignedAccountIds);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      try {
        await syncClient.persistAssignedAccounts(Array.from(set));
        showToast('Список назначенных аккаунтов обновлён');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка обновления прав оператора');
      }
    });
  });

  document.getElementById('cfg-save-sync-btn')?.addEventListener('click', async () => {
    const urlInput = document.getElementById('cfg-backend-url') as HTMLInputElement | null;
    const tokenInput = document.getElementById('cfg-api-token') as HTMLInputElement | null;
    if (tokenInput) {
      ui.savedApiToken = tokenInput.value.trim();
      syncClient.setAuthToken(ui.savedApiToken || null);
      await saveSecureToken('api_session_token', ui.savedApiToken);
    }
    if (urlInput) {
      syncClient.setBackendUrl(urlInput.value.trim());
      await syncClient.startSync();
    }
    showToast('Настройки синхронизации сохранены');
  });

  document.getElementById('cfg-test-notify-btn')?.addEventListener('click', async () => {
    await notifyNative('FAPMEN', 'Уведомления и native bridge работают корректно');
    showToast('Тестовое уведомление отправлено');
  });

  const handleReset = () => {
    syncClient.resetDemo();
    showToast('Демо-данные сброшены');
  };
  document.getElementById('sidebar-reset-btn')?.addEventListener('click', handleReset);
  document.getElementById('settings-reset-btn')?.addEventListener('click', handleReset);

  // AI Chat & Workers tab listeners
  const aiFeedEl = document.getElementById('ai-chat-feed');
  if (aiFeedEl) {
    aiFeedEl.scrollTop = aiFeedEl.scrollHeight;
  }

  document.querySelectorAll<HTMLElement>('[data-select-ai-contact]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.activeAiContactId = btn.dataset.selectAiContact || null;
      renderApp(syncClient.getState());
    });
  });

  const getActiveWorkspaceScope = () => {
    const state = syncClient.getState();
    if ((ui.activeTab === 'admin-workers' || ui.activeTab === 'worker-gl' || ui.activeTab === 'girls') && ui.expandedTeamWorkerId) {
      const view = syncClient.getWorkerWorkspaceView(ui.expandedTeamWorkerId);
      if (view) {
        return {
          accounts: view.accounts,
          contacts: view.contacts,
          aiWorkers: view.aiWorker ? [view.aiWorker] : state.aiWorkers,
        };
      }
    }
    return applyRolePartition(state);
  };

  document.getElementById('enable-ai-all-chats-btn')?.addEventListener('click', async () => {
    const { contacts: scopedContacts } = getActiveWorkspaceScope();
    const paused = scopedContacts.filter((c) => c.aiPaused);
    for (const c of paused) {
      await syncClient.toggleContactAi(c.id).catch(() => {});
    }
    showToast(`ИИ включён во всех чатах (${scopedContacts.length})`);
  });

  document.querySelectorAll<HTMLElement>('[data-jump-chat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.jumpChat;
      const target = syncClient.getState().contacts.find((c) => c.id === id);
      if (!target) return;
      ui.platformFilter = target.platform;
      ui.expandedContactId = target.id;
      if (ui.activeTab === 'admin-workers' && ui.expandedTeamWorkerId) {
        ui.adminWorkerSubtab = 'chats';
      } else {
        ui.activeTab = 'chat';
      }
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-send-ai-to-contact]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const contactId = btn.dataset.sendAiToContact;
      if (!contactId) return;
      const state = syncClient.getState();
      const { aiWorkers: scopedWorkers } = getActiveWorkspaceScope();
      const primary = resolveActiveAiWorker(scopedWorkers);
      const history = primary ? state.aiChats[primary.id] ?? [] : [];
      const lastAi = [...history].reverse().find((m) => m.role === 'assistant');
      if (!lastAi) return;
      try {
        await syncClient.sendContactReply(contactId, { text: lastAi.content });
        showToast('Ответ нейросети отправлен в выбранный чат');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Ошибка отправки в чат');
      }
    });
  });

  document.getElementById('toggle-ai-provider-btn')?.addEventListener('click', () => {
    ui.aiProviderOpen = !ui.aiProviderOpen;
    renderApp(syncClient.getState());
  });

  const openEditPrimaryPersona = () => {
    const { aiWorkers: scopedWorkers } = getActiveWorkspaceScope();
    const primary = resolveActiveAiWorker(scopedWorkers);
    if (!primary) return;
    ui.aiEditingWorkerId = primary.id;
    ui.aiWorkerFormOpen = !ui.aiWorkerFormOpen;
    renderApp(syncClient.getState());
  };

  document.getElementById('edit-active-worker-btn')?.addEventListener('click', openEditPrimaryPersona);
  document.getElementById('edit-active-worker-panel-btn')?.addEventListener('click', () => {
    const { aiWorkers: scopedWorkers } = getActiveWorkspaceScope();
    const primary = resolveActiveAiWorker(scopedWorkers);
    if (!primary) return;
    ui.aiEditingWorkerId = primary.id;
    ui.aiWorkerFormOpen = true;
    renderApp(syncClient.getState());
  });

  document.getElementById('close-worker-form-btn')?.addEventListener('click', () => {
    ui.aiWorkerFormOpen = false;
    ui.aiEditingWorkerId = null;
    renderApp(syncClient.getState());
  });

  document.getElementById('clear-worker-chat-btn')?.addEventListener('click', async () => {
    const { aiWorkers: scopedWorkers } = getActiveWorkspaceScope();
    const primary = resolveActiveAiWorker(scopedWorkers);
    if (!primary) return;
    try {
      await syncClient.clearAiWorkerChat(primary.id);
      showToast('История диалога нейросети очищена');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Не удалось очистить чат');
    }
  });

  const submitAiPrompt = async (messageText: string) => {
    const { aiWorkers: scopedWorkers, contacts: scopedContacts } = getActiveWorkspaceScope();
    const primary = resolveActiveAiWorker(scopedWorkers);
    if (!primary || !messageText.trim()) return;
    const selectedChat = ui.activeAiContactId
      ? scopedContacts.find((c) => c.id === ui.activeAiContactId)
      : null;
    const promptWithContext = selectedChat
      ? `[Чат: ${selectedChat.displayName} · ${PLATFORMS[selectedChat.platform].name}] ${messageText}`
      : messageText;
    ui.activeWorkerId = primary.id;
    ui.aiChatSending = true;
    renderApp(syncClient.getState());
    try {
      const res = await syncClient.sendAiChatMessage(primary.id, promptWithContext);
      if (res.apiWarning) {
        showToast(res.apiWarning);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка ответа нейросети');
    } finally {
      ui.aiChatSending = false;
      renderApp(syncClient.getState());
    }
  };

  document.getElementById('ai-chat-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const inputEl = document.getElementById('ai-chat-input') as HTMLInputElement | null;
    const text = inputEl?.value.trim() || '';
    if (!text) return;
    if (inputEl) inputEl.value = '';
    await submitAiPrompt(text);
  });

  document.querySelectorAll<HTMLElement>('[data-ai-starter]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const prompt = btn.dataset.aiStarter || '';
      await submitAiPrompt(prompt);
    });
  });

  document.getElementById('ai-worker-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const name = (document.getElementById('wrk-name') as HTMLInputElement).value.trim();
    const roleTitle = (document.getElementById('wrk-role') as HTMLInputElement).value.trim();
    const mood = (document.getElementById('wrk-mood') as HTMLInputElement).value.trim();
    const linkedAccountId = (document.getElementById('wrk-account') as HTMLSelectElement).value || undefined;
    const lifeBackstory = (document.getElementById('wrk-life') as HTMLTextAreaElement).value.trim();
    const characterTraits = (document.getElementById('wrk-traits') as HTMLTextAreaElement).value.trim();
    const speakingStyle = (document.getElementById('wrk-style') as HTMLInputElement).value.trim();
    const hobbiesRaw = (document.getElementById('wrk-hobbies') as HTMLInputElement).value;
    const systemPrompt = (document.getElementById('wrk-sysprompt') as HTMLInputElement).value.trim();

    const hobbies = hobbiesRaw
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const linkedAcc = linkedAccountId
      ? syncClient.getState().accounts.find((a) => a.id === linkedAccountId)
      : undefined;

    try {
      const saved = await syncClient.saveAiWorker({
        ...(ui.aiEditingWorkerId ? { id: ui.aiEditingWorkerId } : {}),
        name,
        roleTitle,
        ...(linkedAccountId ? { linkedAccountId } : {}),
        ...(linkedAcc ? { platform: linkedAcc.platform } : {}),
        mood: mood || 'Открытое и тёплое',
        lifeBackstory: lifeBackstory || 'Люблю живое общение, кофе и тёплую атмосферу.',
        characterTraits: characterTraits || 'Внимательный, доброжелательный и живой.',
        speakingStyle: speakingStyle || 'Короткие естественные фразы.',
        hobbies: hobbies.length > 0 ? hobbies : ['Кофе', 'Общение'],
        systemPrompt,
      });
      ui.activeWorkerId = saved.id;
      ui.aiWorkerFormOpen = false;
      ui.aiEditingWorkerId = null;
      showToast(`Воркер «${saved.name}» сохранён`);
      renderApp(syncClient.getState());
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка сохранения воркера');
    }
  });

  document.getElementById('ai-provider-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const providerName = (document.getElementById('ai-prov-name') as HTMLInputElement).value.trim();
    const apiUrl = (document.getElementById('ai-prov-url') as HTMLInputElement).value.trim();
    const model = (document.getElementById('ai-prov-model') as HTMLInputElement).value.trim();
    const apiKey = (document.getElementById('ai-prov-key') as HTMLInputElement).value.trim();
    const tempVal = Number((document.getElementById('ai-prov-temp') as HTMLInputElement).value);
    const enabled = (document.getElementById('ai-prov-enabled') as HTMLInputElement).checked;

    try {
      await syncClient.saveAiProviderConfig({
        providerName,
        apiUrl,
        model,
        ...(apiKey ? { apiKey } : {}),
        temperature: Number.isFinite(tempVal) ? tempVal : 0.8,
        enabled,
      });
      showToast('Настройки AI API сохранены');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка сохранения AI API');
    }
  });

  document.getElementById('ai-provider-test-btn')?.addEventListener('click', async () => {
    const providerName = (document.getElementById('ai-prov-name') as HTMLInputElement | null)?.value.trim();
    const apiUrl = (document.getElementById('ai-prov-url') as HTMLInputElement | null)?.value.trim();
    const model = (document.getElementById('ai-prov-model') as HTMLInputElement | null)?.value.trim();
    const apiKey = (document.getElementById('ai-prov-key') as HTMLInputElement | null)?.value.trim();

    ui.aiProviderTestResult = 'Проверка подключения...';
    renderApp(syncClient.getState());
    try {
      const probe = await syncClient.testAiProviderConnection({
        ...(providerName ? { providerName } : {}),
        ...(apiUrl ? { apiUrl } : {}),
        ...(model ? { model } : {}),
        ...(apiKey ? { apiKey } : {}),
      });
      ui.aiProviderTestResult = probe.message;
      showToast(probe.message);
    } catch (err) {
      ui.aiProviderTestResult = err instanceof Error ? err.message : 'Проверка не удалась';
      showToast(ui.aiProviderTestResult);
    }
    renderApp(syncClient.getState());
  });

  // ==========================================================================
  // ADMIN COMMUNICATIONS (Chat, Voices, 1-on-1 & Group Calls)
  // ==========================================================================
  const attachAdminCallLocalVideo = () => {
    const vid = document.getElementById('admin-call-local-video') as HTMLVideoElement | null;
    if (vid && adminCallStream) {
      if (vid.srcObject !== adminCallStream) {
        vid.srcObject = adminCallStream;
      }
      void vid.play().catch(() => {});
    }
  };
  attachAdminCallLocalVideo();

  const stopAdminCallMedia = () => {
    if (adminCallTimerId) {
      clearInterval(adminCallTimerId);
      adminCallTimerId = null;
    }
    if (adminCallStream) {
      adminCallStream.getTracks().forEach((t) => t.stop());
      adminCallStream = null;
    }
  };

  const stopAdminVoiceCapture = () => {
    if (adminVoiceTimerId) {
      clearInterval(adminVoiceTimerId);
      adminVoiceTimerId = null;
    }
    if (adminVoiceRecorder && adminVoiceRecorder.state !== 'inactive') {
      try {
        adminVoiceRecorder.onstop = null;
        adminVoiceRecorder.stop();
      } catch {
        // Ignore stop error
      }
    }
    adminVoiceRecorder = null;
    if (adminVoiceStream) {
      adminVoiceStream.getTracks().forEach((t) => t.stop());
      adminVoiceStream = null;
    }
    ui.adminCommVoiceRecording = false;
    ui.adminCommVoicePaused = false;
    ui.adminCommVoiceElapsedMs = 0;
  };

  const launchAdminCallFlow = async (opts: {
    channelId: string;
    mode: 'audio' | 'video';
    isGroup: boolean;
  }) => {
    stopAdminCallMedia();
    ui.adminCommCallElapsedSec = 0;
    ui.adminCommChannelId = opts.channelId;

    if (typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function') {
      try {
        const res = await acquireStudioMediaStream(opts.mode === 'video' ? 'circle' : 'voice');
        adminCallStream = res.stream;
      } catch {
        // Continue cleanly in call UI even if camera/mic is unavailable or denied
      }
    }

    await syncClient.startAdminCall({
      channelId: opts.channelId,
      mode: opts.mode,
      isGroup: opts.isGroup,
    });

    adminCallTimerId = setInterval(() => {
      if (!syncClient.getState().activeAdminCall) {
        stopAdminCallMedia();
        return;
      }
      ui.adminCommCallElapsedSec += 1;
      const timerEl = document.getElementById('admin-call-timer-text');
      if (timerEl) {
        timerEl.textContent = formatCallTimer(ui.adminCommCallElapsedSec);
      }
    }, 1000);

    renderApp(syncClient.getState());
    attachAdminCallLocalVideo();
    showToast(
      opts.isGroup
        ? 'Групповой звонок запущен'
        : opts.mode === 'video'
          ? 'Видеозвонок админу запущен'
          : 'Аудиозвонок админу запущен'
    );
  };

  const bindChannelListClick = () => {
    document.querySelectorAll<HTMLElement>('[data-select-admin-channel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chId = btn.dataset.selectAdminChannel || '';
        if (!chId) return;
        ui.adminCommChannelId = chId;
        ui.adminCommMobileView = 'chat';
        ui.adminCommReactionPickerId = null;
        ui.adminCommReplyToId = null;
        ui.adminCommEditingMsgId = null;
        syncClient.markAdminChannelRead(chId);
        renderApp(syncClient.getState());
        const feed = document.getElementById('admin-comm-feed');
        if (feed) feed.scrollTop = feed.scrollHeight;
      });
    });
  };
  bindChannelListClick();

  document.getElementById('tg-mobile-back-btn')?.addEventListener('click', () => {
    ui.adminCommMobileView = 'list';
    renderApp(syncClient.getState());
  });

  document.getElementById('tg-chat-search-input')?.addEventListener('input', (ev) => {
    ui.adminCommSearch = (ev.target as HTMLInputElement).value;
    const listEl = document.querySelector('.tg-chat-list');
    if (listEl) {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderContactAdminTab(syncClient.getState());
      const nextList = tmp.querySelector('.tg-chat-list');
      if (nextList) {
        listEl.innerHTML = nextList.innerHTML;
        bindChannelListClick();
      }
    }
  });

  document.querySelectorAll<HTMLElement>('[data-tg-folder]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const folder = btn.dataset.tgFolder as 'all' | 'direct' | 'groups' | 'unread';
      if (!folder) return;
      ui.adminCommFolder = folder;
      renderApp(syncClient.getState());
    });
  });

  document.getElementById('tg-new-chat-btn')?.addEventListener('click', () => {
    ui.adminCommNewChatOpen = !ui.adminCommNewChatOpen;
    if (ui.adminCommNewChatOpen) ui.adminCommGroupFormOpen = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('tg-close-new-chat-btn')?.addEventListener('click', () => {
    ui.adminCommNewChatOpen = false;
    renderApp(syncClient.getState());
  });

  document.querySelectorAll<HTMLElement>('[data-tg-start-dm]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.tgStartDm || '';
      const role = (btn.dataset.tgStartRole as TeamRole) || 'operator';
      if (!name) return;
      const ch = syncClient.createDirectPeerChat(name, role);
      ui.adminCommChannelId = ch.id;
      ui.adminCommNewChatOpen = false;
      ui.adminCommMobileView = 'chat';
      syncClient.markAdminChannelRead(ch.id);
      renderApp(syncClient.getState());
    });
  });

  document.getElementById('tg-custom-dm-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const name = (document.getElementById('tg-custom-dm-name') as HTMLInputElement | null)?.value.trim() || '';
    const role =
      ((document.getElementById('tg-custom-dm-role') as HTMLSelectElement | null)?.value as TeamRole) ||
      'operator';
    if (!name) return;
    const ch = syncClient.createDirectPeerChat(name, role);
    ui.adminCommChannelId = ch.id;
    ui.adminCommNewChatOpen = false;
    ui.adminCommMobileView = 'chat';
    renderApp(syncClient.getState());
  });

  document.getElementById('tg-msg-search-toggle-btn')?.addEventListener('click', () => {
    ui.adminCommMsgSearchOpen = !ui.adminCommMsgSearchOpen;
    if (!ui.adminCommMsgSearchOpen) ui.adminCommMsgSearch = '';
    renderApp(syncClient.getState());
    if (ui.adminCommMsgSearchOpen) {
      setTimeout(() => (document.getElementById('tg-msg-search-input') as HTMLInputElement | null)?.focus(), 10);
    }
  });

  document.getElementById('tg-msg-search-clear-btn')?.addEventListener('click', () => {
    ui.adminCommMsgSearchOpen = false;
    ui.adminCommMsgSearch = '';
    renderApp(syncClient.getState());
  });

  document.getElementById('tg-msg-search-input')?.addEventListener('input', (ev) => {
    ui.adminCommMsgSearch = (ev.target as HTMLInputElement).value;
    const feedEl = document.getElementById('admin-comm-feed');
    if (feedEl) {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderContactAdminTab(syncClient.getState());
      const nextFeed = tmp.querySelector('#admin-comm-feed');
      if (nextFeed) {
        feedEl.innerHTML = nextFeed.innerHTML;
      }
    }
  });

  document.getElementById('tg-pin-channel-btn')?.addEventListener('click', () => {
    syncClient.togglePinChannel(ui.adminCommChannelId);
    renderApp(syncClient.getState());
  });

  document.getElementById('tg-mute-channel-btn')?.addEventListener('click', () => {
    syncClient.toggleMuteChannel(ui.adminCommChannelId);
    renderApp(syncClient.getState());
  });

  document.getElementById('tg-sim-reply-btn')?.addEventListener('click', async () => {
    await syncClient.simulatePeerReply(ui.adminCommChannelId);
    renderApp(syncClient.getState());
    const feed = document.getElementById('admin-comm-feed');
    if (feed) feed.scrollTop = feed.scrollHeight;
  });

  document.querySelectorAll<HTMLElement>('[data-reply-msg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.adminCommReplyToId = btn.dataset.replyMsg || null;
      ui.adminCommEditingMsgId = null;
      renderApp(syncClient.getState());
      setTimeout(() => (document.getElementById('admin-comm-input') as HTMLInputElement | null)?.focus(), 10);
    });
  });

  document.getElementById('tg-cancel-reply-btn')?.addEventListener('click', () => {
    ui.adminCommReplyToId = null;
    renderApp(syncClient.getState());
  });

  document.querySelectorAll<HTMLElement>('[data-edit-msg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const msgId = btn.dataset.editMsg || '';
      const list = syncClient.getState().adminCommMessages[ui.adminCommChannelId] ?? [];
      const target = list.find((m) => m.id === msgId);
      if (!target) return;
      ui.adminCommEditingMsgId = msgId;
      ui.adminCommEditingText = target.text || '';
      ui.adminCommReplyToId = null;
      renderApp(syncClient.getState());
      setTimeout(() => (document.getElementById('admin-comm-input') as HTMLInputElement | null)?.focus(), 10);
    });
  });

  document.getElementById('tg-cancel-edit-btn')?.addEventListener('click', () => {
    ui.adminCommEditingMsgId = null;
    ui.adminCommEditingText = '';
    renderApp(syncClient.getState());
  });

  document.querySelectorAll<HTMLElement>('[data-delete-msg]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const msgId = btn.dataset.deleteMsg || '';
      if (!msgId) return;
      await syncClient.deleteAdminCommMessage(ui.adminCommChannelId, msgId);
      showToast('Сообщение удалено');
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-open-react-msg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const msgId = btn.dataset.openReactMsg || '';
      ui.adminCommReactionPickerId = ui.adminCommReactionPickerId === msgId ? null : msgId;
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-react-msg]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const msgId = btn.dataset.reactMsg || '';
      const emoji = btn.dataset.reactEmoji || '';
      if (!msgId || !emoji) return;
      ui.adminCommReactionPickerId = null;
      await syncClient.toggleAdminMessageReaction(ui.adminCommChannelId, msgId, emoji);
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-pin-msg]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const msgId = btn.dataset.pinMsg || '';
      if (!msgId) return;
      await syncClient.togglePinAdminMessage(ui.adminCommChannelId, msgId);
      showToast('Закреп обновлён');
      renderApp(syncClient.getState());
    });
  });

  document.querySelectorAll<HTMLElement>('[data-scroll-msg]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const msgId = btn.dataset.scrollMsg || '';
      const el = document.getElementById(`msg-${msgId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('is-flash');
        setTimeout(() => el.classList.remove('is-flash'), 1200);
      }
    });
  });

  document.getElementById('admin-comm-rename-toggle-btn')?.addEventListener('click', () => {
    ui.adminCommRenameOpen = !ui.adminCommRenameOpen;
    renderApp(syncClient.getState());
  });

  document.getElementById('admin-comm-rename-cancel-btn')?.addEventListener('click', () => {
    ui.adminCommRenameOpen = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('admin-comm-rename-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const val = (document.getElementById('admin-comm-rename-input') as HTMLInputElement | null)?.value || '';
    const savedLabel = syncClient.setAdminCommTabLabel(val);
    ui.adminCommRenameOpen = false;
    showToast(`Вкладка переименована: «${savedLabel}»`);
    renderApp(syncClient.getState());
  });

  document.getElementById('admin-comm-new-group-btn')?.addEventListener('click', () => {
    ui.adminCommGroupFormOpen = !ui.adminCommGroupFormOpen;
    if (ui.adminCommGroupFormOpen) ui.adminCommNewChatOpen = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('admin-comm-cancel-group-btn')?.addEventListener('click', () => {
    ui.adminCommGroupFormOpen = false;
    renderApp(syncClient.getState());
  });

  document.getElementById('admin-comm-create-group-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const title = (document.getElementById('admin-grp-title') as HTMLInputElement | null)?.value.trim() || '';
    const membersRaw =
      (document.getElementById('admin-grp-members') as HTMLInputElement | null)?.value || '';
    const members = membersRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const created = syncClient.createAdminGroupRoom(title, members);
    ui.adminCommChannelId = created.id;
    ui.adminCommGroupFormOpen = false;
    ui.adminCommMobileView = 'chat';
    showToast(`Создана группа «${created.title}»`);
    renderApp(syncClient.getState());
  });

  document.getElementById('admin-comm-form')?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const input = document.getElementById('admin-comm-input') as HTMLInputElement | null;
    const text = input?.value.trim() || '';
    if (!text) return;
    try {
      if (ui.adminCommEditingMsgId) {
        await syncClient.editAdminCommMessage(ui.adminCommChannelId, ui.adminCommEditingMsgId, text);
        ui.adminCommEditingMsgId = null;
        ui.adminCommEditingText = '';
        showToast('Сообщение изменено');
      } else {
        await syncClient.sendAdminCommMessage({
          channelId: ui.adminCommChannelId,
          kind: 'text',
          text,
          ...(ui.adminCommReplyToId ? { replyToMessageId: ui.adminCommReplyToId } : {}),
        });
        ui.adminCommReplyToId = null;
      }
      renderApp(syncClient.getState());
      const feed = document.getElementById('admin-comm-feed');
      if (feed) feed.scrollTop = feed.scrollHeight;
      setTimeout(() => (document.getElementById('admin-comm-input') as HTMLInputElement | null)?.focus(), 10);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ошибка отправки сообщения');
    }
  });

  document.getElementById('admin-voice-record-btn')?.addEventListener('click', async () => {
    if (ui.adminCommVoiceRecording) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      showToast(
        isCaptureSecure()
          ? 'Микрофон не поддерживается в браузере — прикрепите аудиофайл кнопкой «Файл».'
          : describeMediaCaptureError(null, false)
      );
      return;
    }

    try {
      const { stream } = await acquireStudioMediaStream('voice');
      adminVoiceStream = stream;
      const supportedMime = getSupportedRecorderMimeType('voice');
      const fallbackMime = chooseRecorderMimeType('voice');
      const chunks: BlobPart[] = [];
      let recorder: MediaRecorder;
      try {
        recorder = supportedMime
          ? new MediaRecorder(stream, { mimeType: supportedMime })
          : new MediaRecorder(stream);
      } catch {
        recorder = new MediaRecorder(stream);
      }

      adminVoiceRecorder = recorder;
      adminVoiceAccumulatedMs = 0;
      adminVoiceStartedAt = Date.now();
      ui.adminCommVoiceRecording = true;
      ui.adminCommVoicePaused = false;
      ui.adminCommVoiceElapsedMs = 0;
      ui.adminCommVoiceStatus = 'Запись голосового для админа...';

      if (adminVoiceTimerId) clearInterval(adminVoiceTimerId);
      adminVoiceTimerId = setInterval(() => {
        if (!ui.adminCommVoiceRecording || ui.adminCommVoicePaused) return;
        const elapsed = adminVoiceAccumulatedMs + (Date.now() - adminVoiceStartedAt);
        ui.adminCommVoiceElapsedMs = elapsed;
        const timerEl = document.getElementById('admin-voice-timer');
        if (timerEl) timerEl.textContent = `${formatMediaDuration(elapsed)} / 3:00`;
        if (elapsed >= 180_000 && adminVoiceRecorder && adminVoiceRecorder.state !== 'inactive') {
          adminVoiceRecorder.stop();
        }
      }, 200);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) chunks.push(event.data);
      };

      recorder.onstop = async () => {
        const totalMs = Math.max(
          1000,
          adminVoiceAccumulatedMs + (ui.adminCommVoicePaused ? 0 : Date.now() - adminVoiceStartedAt)
        );
        const mimeType = recorder.mimeType || supportedMime || fallbackMime;
        const blob = new Blob(chunks, { type: mimeType });
        stopAdminVoiceCapture();

        if (blob.size === 0) {
          showToast('Пустой войс — удерживайте запись хотя бы 1 секунду');
          renderApp(syncClient.getState());
          return;
        }

        const dur = formatMediaDuration(totalMs);
        const fileName = buildRecorderFileName('voice', mimeType);
        const blobUrl = URL.createObjectURL(blob);

        let voiceDataUrl: string | undefined;
        try {
          voiceDataUrl = await new Promise<string | undefined>((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              resolve(
                typeof reader.result === 'string' && reader.result.length < 450_000
                  ? reader.result
                  : undefined
              );
            };
            reader.onerror = () => resolve(undefined);
            reader.readAsDataURL(blob);
          });
        } catch {
          voiceDataUrl = undefined;
        }

        const sent = await syncClient.sendAdminCommMessage({
          channelId: ui.adminCommChannelId,
          kind: 'voice',
          voiceDuration: dur,
          voiceFileName: fileName,
          voiceMimeType: mimeType,
          ...(voiceDataUrl ? { voiceDataUrl } : {}),
        });
        localBlobPreviewUrls.set(sent.id, blobUrl);
        await saveRecordedBlob(sent.id, blob);
        showToast(`Войс (${dur}) отправлен`);
        renderApp(syncClient.getState());
        const feed = document.getElementById('admin-comm-feed');
        if (feed) feed.scrollTop = feed.scrollHeight;
      };

      try {
        recorder.start(250);
      } catch {
        recorder.start();
      }
      renderApp(syncClient.getState());
    } catch (err) {
      stopAdminVoiceCapture();
      showToast(describeMediaCaptureError(err, isCaptureSecure()));
      renderApp(syncClient.getState());
    }
  });

  document.getElementById('admin-voice-pause-btn')?.addEventListener('click', () => {
    if (!adminVoiceRecorder) return;
    if (adminVoiceRecorder.state === 'recording' && typeof adminVoiceRecorder.pause === 'function') {
      adminVoiceRecorder.pause();
      adminVoiceAccumulatedMs += Date.now() - adminVoiceStartedAt;
      ui.adminCommVoicePaused = true;
      ui.adminCommVoiceStatus = 'Запись на паузе';
      renderApp(syncClient.getState());
    } else if (adminVoiceRecorder.state === 'paused' && typeof adminVoiceRecorder.resume === 'function') {
      adminVoiceRecorder.resume();
      adminVoiceStartedAt = Date.now();
      ui.adminCommVoicePaused = false;
      ui.adminCommVoiceStatus = 'Запись продолжается...';
      renderApp(syncClient.getState());
    }
  });

  document.getElementById('admin-voice-send-btn')?.addEventListener('click', () => {
    if (adminVoiceRecorder && adminVoiceRecorder.state !== 'inactive') {
      try {
        adminVoiceRecorder.requestData?.();
      } catch {
        // Ignore if unsupported
      }
      adminVoiceRecorder.stop();
    }
  });

  document.getElementById('admin-voice-cancel-btn')?.addEventListener('click', () => {
    stopAdminVoiceCapture();
    showToast('Запись войса отменена');
    renderApp(syncClient.getState());
  });

  document.getElementById('admin-voice-file-input')?.addEventListener('change', async (ev) => {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    const blobUrl = URL.createObjectURL(file);
    let fileDataUrl: string | undefined;
    try {
      fileDataUrl = await new Promise<string | undefined>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(
            typeof reader.result === 'string' && reader.result.length < 450_000
              ? reader.result
              : undefined
          );
        };
        reader.onerror = () => resolve(undefined);
        reader.readAsDataURL(file);
      });
    } catch {
      fileDataUrl = undefined;
    }

    const isAudio = file.type.startsWith('audio/');
    const sizeLabel =
      file.size >= 1_048_576
        ? `${(file.size / 1_048_576).toFixed(1)} МБ`
        : `${Math.max(1, Math.round(file.size / 1024))} КБ`;

    const sent = isAudio
      ? await syncClient.sendAdminCommMessage({
          channelId: ui.adminCommChannelId,
          kind: 'voice',
          text: `Аудиофайл: ${file.name}`,
          voiceDuration: '0:15',
          voiceFileName: file.name,
          voiceMimeType: file.type || 'audio/mpeg',
          ...(fileDataUrl ? { voiceDataUrl: fileDataUrl } : {}),
          ...(ui.adminCommReplyToId ? { replyToMessageId: ui.adminCommReplyToId } : {}),
        })
      : await syncClient.sendAdminCommMessage({
          channelId: ui.adminCommChannelId,
          kind: 'file',
          attachmentName: file.name,
          attachmentMimeType: file.type || 'application/octet-stream',
          attachmentSizeLabel: sizeLabel,
          ...(fileDataUrl ? { attachmentDataUrl: fileDataUrl } : {}),
          ...(ui.adminCommReplyToId ? { replyToMessageId: ui.adminCommReplyToId } : {}),
        });

    ui.adminCommReplyToId = null;
    localBlobPreviewUrls.set(sent.id, blobUrl);
    await saveRecordedBlob(sent.id, file);
    showToast(isAudio ? `Войс-файл «${file.name}» отправлен` : `Файл «${file.name}» отправлен`);
    renderApp(syncClient.getState());
    const feed = document.getElementById('admin-comm-feed');
    if (feed) feed.scrollTop = feed.scrollHeight;
  });

  document.querySelectorAll<HTMLElement>('[data-play-admin-voice]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const msgId = btn.dataset.playAdminVoice || '';
      if (!msgId) return;

      if (ui.adminCommPlayingVoiceId === msgId) {
        activeAudioPlayer?.pause();
        activeAudioPlayer = null;
        ui.adminCommPlayingVoiceId = null;
        renderApp(syncClient.getState());
        return;
      }

      activeAudioPlayer?.pause();
      activeAudioPlayer = null;
      ui.adminCommPlayingVoiceId = msgId;

      const messagesMap = syncClient.getState().adminCommMessages;
      let targetMsg = null;
      for (const list of Object.values(messagesMap)) {
        const found = list.find((m) => m.id === msgId);
        if (found) {
          targetMsg = found;
          break;
        }
      }

      let src = localBlobPreviewUrls.get(msgId) || targetMsg?.voiceDataUrl || null;
      if (!src) {
        src = await loadRecordedBlobUrl(msgId);
        if (src) localBlobPreviewUrls.set(msgId, src);
      }

      if (src) {
        const audio = new Audio(src);
        activeAudioPlayer = audio;
        audio.onended = () => {
          if (ui.adminCommPlayingVoiceId === msgId) {
            ui.adminCommPlayingVoiceId = null;
            renderApp(syncClient.getState());
          }
        };
        void audio.play().catch(() => {});
        renderApp(syncClient.getState());
        return;
      }

      // Demo fallback chime for pre-seeded sample voices
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = 440;
          gain.gain.setValueAtTime(0.06, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.4);
        }
      } catch {
        // Ignore AudioContext block
      }
      renderApp(syncClient.getState());
      setTimeout(() => {
        if (ui.adminCommPlayingVoiceId === msgId) {
          ui.adminCommPlayingVoiceId = null;
          renderApp(syncClient.getState());
        }
      }, 1500);
      showToast('Демо-войс: запишите свой войс кнопкой «Войс» для живого аудио');
    });
  });

  document.getElementById('admin-call-audio-btn')?.addEventListener('click', () => {
    const chId =
      ui.adminCommChannelId === 'ch-team-group' ? 'ch-admin-direct' : ui.adminCommChannelId;
    void launchAdminCallFlow({ channelId: chId, mode: 'audio', isGroup: false });
  });

  document.getElementById('admin-call-video-btn')?.addEventListener('click', () => {
    const chId =
      ui.adminCommChannelId === 'ch-team-group' ? 'ch-admin-direct' : ui.adminCommChannelId;
    void launchAdminCallFlow({ channelId: chId, mode: 'video', isGroup: false });
  });

  document.getElementById('admin-call-group-btn')?.addEventListener('click', () => {
    void launchAdminCallFlow({ channelId: 'ch-team-group', mode: 'video', isGroup: true });
  });

  document.querySelectorAll<HTMLElement>('[data-quick-call-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.quickCallTarget || 'ch-admin-direct';
      const mode = btn.dataset.quickCallMode === 'video' ? 'video' : 'audio';
      void launchAdminCallFlow({
        channelId: target,
        mode,
        isGroup: target === 'ch-team-group',
      });
    });
  });

  document.querySelectorAll<HTMLElement>('[data-channel-call]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.channelCall;
      const ch = syncClient
        .getState()
        .adminCommChannels.find((c) => c.id === ui.adminCommChannelId);
      const isGroup = kind === 'group' || ch?.kind === 'group_room';
      const mode = kind === 'audio' ? 'audio' : 'video';
      void launchAdminCallFlow({
        channelId: ui.adminCommChannelId,
        mode,
        isGroup,
      });
    });
  });

  document.getElementById('admin-call-toggle-mic-btn')?.addEventListener('click', () => {
    const cur = syncClient.getState().activeAdminCall;
    if (!cur) return;
    const nextMuted = !cur.micMuted;
    if (adminCallStream) {
      adminCallStream.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }
    syncClient.updateAdminCallControls({ micMuted: nextMuted });
    renderApp(syncClient.getState());
    attachAdminCallLocalVideo();
  });

  document.getElementById('admin-call-toggle-cam-btn')?.addEventListener('click', async () => {
    const cur = syncClient.getState().activeAdminCall;
    if (!cur) return;
    const nextCam = !cur.cameraEnabled;
    if (
      nextCam &&
      !adminCallStream?.getVideoTracks().length &&
      typeof navigator.mediaDevices?.getUserMedia === 'function'
    ) {
      try {
        const res = await acquireStudioMediaStream('circle');
        adminCallStream?.getTracks().forEach((t) => t.stop());
        adminCallStream = res.stream;
      } catch {
        // Keep simulated toggle if camera unavailable
      }
    } else if (adminCallStream) {
      adminCallStream.getVideoTracks().forEach((t) => {
        t.enabled = nextCam;
      });
    }
    syncClient.updateAdminCallControls({ cameraEnabled: nextCam });
    renderApp(syncClient.getState());
    attachAdminCallLocalVideo();
  });

  document.getElementById('admin-call-toggle-spk-btn')?.addEventListener('click', () => {
    const cur = syncClient.getState().activeAdminCall;
    if (!cur) return;
    syncClient.updateAdminCallControls({ speakerMuted: !cur.speakerMuted });
    renderApp(syncClient.getState());
    attachAdminCallLocalVideo();
  });

  document.querySelectorAll<HTMLElement>('[data-invite-call-name]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.inviteCallName || '';
      if (!name) return;
      void syncClient.inviteToAdminCall(name).then(() => {
        showToast(`${name} добавлен(а) в групповой звонок`);
        renderApp(syncClient.getState());
        attachAdminCallLocalVideo();
      });
    });
  });

  document.getElementById('admin-call-custom-invite-form')?.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const input = document.getElementById('admin-call-custom-invite-input') as HTMLInputElement | null;
    const name = input?.value.trim() || '';
    if (!name) return;
    void syncClient.inviteToAdminCall(name).then(() => {
      showToast(`${name} добавлен(а) в групповой звонок`);
      renderApp(syncClient.getState());
      attachAdminCallLocalVideo();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-toggle-peer-mute]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.dataset.togglePeerMute || '';
      if (!pid) return;
      syncClient.toggleRemoteParticipantMute(pid);
      renderApp(syncClient.getState());
      attachAdminCallLocalVideo();
    });
  });

  document.getElementById('admin-call-return-btn')?.addEventListener('click', () => {
    navigateToTab('contact-admin');
  });

  document.getElementById('admin-call-end-btn')?.addEventListener('click', () => {
    const elapsed = Math.max(1, ui.adminCommCallElapsedSec);
    stopAdminCallMedia();
    ui.adminCommCallElapsedSec = 0;
    void syncClient.endAdminCall(elapsed).then(() => {
      showToast(`Звонок завершён (${formatCallTimer(elapsed)})`);
      renderApp(syncClient.getState());
    });
  });
}

async function bootstrap(): Promise<void> {
  const existingToken = await loadSecureToken('api_session_token');
  if (existingToken && existingToken !== 'sk-fapmen-live-token') {
    ui.savedApiToken = existingToken;
    syncClient.setAuthToken(existingToken);
  }

  window.addEventListener('message', (ev) => {
    const data = ev.data as {
      type?: string;
      ok?: boolean;
      state?: string;
      platform?: PlatformId;
      accountId?: string;
      handle?: string;
      error?: string;
    } | null;
    if (!data || data.type !== 'fapmen:oauth_complete') return;
    if (ui.wizardOAuthState && data.state && data.state !== ui.wizardOAuthState) return;
    clearOAuthPolling();
    if (data.ok) {
      if (data.accountId) ui.wizardAccountId = data.accountId;
      ui.wizardError = null;
      ui.wizardOAuthHint = `Официальная авторизация ${data.platform ? PLATFORMS[data.platform].name : ''} завершена${data.handle ? ` (${data.handle})` : ''}.`;
      void syncClient.fetchSnapshot().then(() => {
        showToast('Аккаунт подключён через официальный OAuth!');
        renderApp(syncClient.getState());
      });
    } else {
      ui.wizardError = data.error || 'Официальная авторизация отклонена';
      renderApp(syncClient.getState());
    }
  });

  syncClient.subscribe((snapshot) => {
    renderApp(snapshot);
  });

  const snapshot = await syncClient.startSync();
  for (const item of snapshot.mediaItems) {
    if (!localBlobPreviewUrls.has(item.id)) {
      const blobUrl = await loadRecordedBlobUrl(item.id);
      if (blobUrl) {
        localBlobPreviewUrls.set(item.id, blobUrl);
      }
    }
  }
  renderApp(syncClient.getState());
  if (snapshot.session.role === 'tech_admin' || snapshot.session.role === 'owner') {
    try {
      const res = await syncClient.getOAuthApps();
      ui.oauthApps = res.apps;
      ui.oauthAppsLoaded = true;
      renderApp(syncClient.getState());
    } catch {
      // Ignore if unavailable
    }
  }
}

void bootstrap();

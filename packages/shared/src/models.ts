/**
 * Core domain models and platform constants for FAPMEN.
 */

export const PLATFORM_IDS = [
  'telegram',
  'whatsapp',
  'onlyfans',
  'tiktok',
  'instagram',
  'threads',
  'x',
  'reddit',
  'snapchat',
] as const;

export type PlatformId = (typeof PLATFORM_IDS)[number];

export const PLATFORM_KINDS = ['messenger', 'social'] as const;

export type PlatformKind = (typeof PLATFORM_KINDS)[number];

export const AUTH_METHODS = [
  'bot_or_mtproto',
  'qr_or_cloud',
  'oauth',
  'cookie_session',
] as const;

export type AuthMethod = (typeof AUTH_METHODS)[number];

export interface PlatformDescriptor {
  readonly id: PlatformId;
  readonly name: string;
  readonly kind: PlatformKind;
  readonly categoryLabel: string;
  readonly rgb: string;
  readonly hex: string;
  readonly authMethod: AuthMethod;
  readonly officialLoginUrl: string;
  readonly webAppUrl: string;
  readonly developerPortalUrl: string;
  readonly oauthAuthorizeUrl?: string;
  readonly oauthTokenUrl?: string;
  readonly oauthProfileUrl?: string;
  readonly defaultScopes?: string;
  readonly supportsPkce?: boolean;
}

export const PLATFORMS: Readonly<Record<PlatformId, PlatformDescriptor>> = {
  telegram: {
    id: 'telegram',
    name: 'Telegram',
    kind: 'messenger',
    categoryLabel: 'Мессенджер',
    rgb: '92, 169, 214',
    hex: '#5ca9d6',
    authMethod: 'bot_or_mtproto',
    officialLoginUrl: 'https://web.telegram.org/k/',
    webAppUrl: 'https://web.telegram.org/k/',
    developerPortalUrl: 'https://my.telegram.org/auth',
  },
  whatsapp: {
    id: 'whatsapp',
    name: 'WhatsApp',
    kind: 'messenger',
    categoryLabel: 'Мессенджер',
    rgb: '83, 184, 150',
    hex: '#53b896',
    authMethod: 'qr_or_cloud',
    officialLoginUrl: 'https://web.whatsapp.com/',
    webAppUrl: 'https://web.whatsapp.com/',
    developerPortalUrl: 'https://developers.facebook.com/apps/',
  },
  onlyfans: {
    id: 'onlyfans',
    name: 'OnlyFans',
    kind: 'social',
    categoryLabel: 'Сайт подписок',
    rgb: '84, 162, 212',
    hex: '#54a2d4',
    authMethod: 'cookie_session',
    officialLoginUrl: 'https://onlyfans.com/',
    webAppUrl: 'https://onlyfans.com/my/chats/',
    developerPortalUrl: 'https://onlyfans.com/my/settings/account',
  },
  tiktok: {
    id: 'tiktok',
    name: 'TikTok',
    kind: 'social',
    categoryLabel: 'Видеоплатформа',
    rgb: '214, 90, 122',
    hex: '#d65a7a',
    authMethod: 'oauth',
    officialLoginUrl: 'https://www.tiktok.com/login',
    webAppUrl: 'https://www.tiktok.com/messages',
    developerPortalUrl: 'https://developers.tiktok.com/',
    oauthAuthorizeUrl: 'https://www.tiktok.com/v2/auth/authorize/',
    oauthTokenUrl: 'https://open.tiktokapis.com/v2/oauth/token/',
    oauthProfileUrl: 'https://open.tiktokapis.com/v2/user/info/?fields=open_id,union_id,avatar_url,display_name,username',
    defaultScopes: 'user.info.basic,user.info.profile',
    supportsPkce: true,
  },
  instagram: {
    id: 'instagram',
    name: 'Instagram',
    kind: 'social',
    categoryLabel: 'Соцсеть',
    rgb: '214, 118, 108',
    hex: '#d6766c',
    authMethod: 'oauth',
    officialLoginUrl: 'https://www.instagram.com/accounts/login/',
    webAppUrl: 'https://www.instagram.com/direct/inbox/',
    developerPortalUrl: 'https://developers.facebook.com/apps/',
    oauthAuthorizeUrl: 'https://www.instagram.com/oauth/authorize',
    oauthTokenUrl: 'https://api.instagram.com/oauth/access_token',
    oauthProfileUrl: 'https://graph.instagram.com/me?fields=id,username,name,account_type',
    defaultScopes: 'instagram_business_basic,instagram_business_manage_messages',
    supportsPkce: false,
  },
  threads: {
    id: 'threads',
    name: 'Threads',
    kind: 'social',
    categoryLabel: 'Микроблог',
    rgb: '203, 213, 225',
    hex: '#cbd5e1',
    authMethod: 'oauth',
    officialLoginUrl: 'https://www.threads.net/login',
    webAppUrl: 'https://www.threads.net/',
    developerPortalUrl: 'https://developers.facebook.com/apps/',
    oauthAuthorizeUrl: 'https://threads.net/oauth/authorize',
    oauthTokenUrl: 'https://graph.threads.net/oauth/access_token',
    oauthProfileUrl: 'https://graph.threads.net/v1.0/me?fields=id,username,name',
    defaultScopes: 'threads_basic,threads_manage_replies',
    supportsPkce: false,
  },
  x: {
    id: 'x',
    name: 'X (Twitter)',
    kind: 'social',
    categoryLabel: 'Микроблог',
    rgb: '148, 163, 184',
    hex: '#94a3b8',
    authMethod: 'oauth',
    officialLoginUrl: 'https://x.com/i/flow/login',
    webAppUrl: 'https://x.com/messages',
    developerPortalUrl: 'https://developer.x.com/en/portal/dashboard',
    oauthAuthorizeUrl: 'https://x.com/i/oauth2/authorize',
    oauthTokenUrl: 'https://api.x.com/2/oauth2/token',
    oauthProfileUrl: 'https://api.x.com/2/users/me?user.fields=id,name,username,profile_image_url',
    defaultScopes: 'tweet.read users.read dm.read dm.write offline.access',
    supportsPkce: true,
  },
  reddit: {
    id: 'reddit',
    name: 'Reddit',
    kind: 'social',
    categoryLabel: 'Форум / Сайт',
    rgb: '214, 124, 82',
    hex: '#d67c52',
    authMethod: 'oauth',
    officialLoginUrl: 'https://www.reddit.com/login/',
    webAppUrl: 'https://www.reddit.com/chat',
    developerPortalUrl: 'https://www.reddit.com/prefs/apps',
    oauthAuthorizeUrl: 'https://www.reddit.com/api/v1/authorize',
    oauthTokenUrl: 'https://www.reddit.com/api/v1/access_token',
    oauthProfileUrl: 'https://oauth.reddit.com/api/v1/me',
    defaultScopes: 'identity read privatemessages submit',
    supportsPkce: false,
  },
  snapchat: {
    id: 'snapchat',
    name: 'Snapchat',
    kind: 'social',
    categoryLabel: 'Мессенджер',
    rgb: '217, 167, 90',
    hex: '#d9a75a',
    authMethod: 'oauth',
    officialLoginUrl: 'https://accounts.snapchat.com/',
    webAppUrl: 'https://web.snapchat.com/',
    developerPortalUrl: 'https://kit.snapchat.com/manage/',
    oauthAuthorizeUrl: 'https://accounts.snapchat.com/accounts/oauth2/auth',
    oauthTokenUrl: 'https://accounts.snapchat.com/accounts/oauth2/token',
    oauthProfileUrl: 'https://kit.snapchat.com/v1/me',
    defaultScopes: 'https://auth.snapchat.com/oauth2/api/user.display_name https://auth.snapchat.com/oauth2/api/user.external_id',
    supportsPkce: true,
  },
} as const;

export const CONNECTION_STATES = [
  'disconnected',
  'authorizing',
  'challenge_required',
  'connected',
  'rate_limited',
  'error',
] as const;

export type ConnectionState = (typeof CONNECTION_STATES)[number];

export type AiOperatorMode = 'autopilot' | 'drafts' | 'manual';

export interface AiOperatorConfig {
  mode: AiOperatorMode;
  tone: string;
  language: string;
  timezone: string;
  stopWords: string;
  personaPrompt: string;
  delayRange: string;
  typingSim: boolean;
  recordingSim: boolean;
}

export type AntiBanHealth = 'healthy' | 'risk';

export interface AntiBanConfig {
  dailyUsed: number;
  dailyLimit: number;
  health: AntiBanHealth;
  proxy?: string;
}

export interface VerifiedAccountProfile {
  externalUserId?: string;
  username?: string;
  displayName?: string;
  avatarUrl?: string;
  verifiedAt: string;
  source: 'official_api' | 'oauth_exchange' | 'weblink_session';
}

export interface OAuthAppPublicConfig {
  platform: PlatformId;
  clientId: string;
  hasClientSecret: boolean;
  maskedSecret?: string;
  redirectUri?: string;
  scopes?: string;
  configuredVia: 'env' | 'store';
  updatedAt: string;
}

export interface AccountConnectionSnapshot {
  accountId: string;
  platform: PlatformId;
  state: ConnectionState;
  updatedAt: string;
  authMethod: AuthMethod;
  challengeKind?: '2fa' | 'otp' | 'qr_scan' | 'email_code' | 'manual_review';
  retryAfterMs?: number;
  errorCode?: string;
  message?: string;
  liveVerified?: boolean;
}

export interface AccountCredentialsInput {
  platform: PlatformId;
  name: string;
  handle: string;
  authMethod?: AuthMethod;
  botToken?: string;
  apiId?: number;
  apiHash?: string;
  phoneNumber?: string;
  phoneNumberId?: string;
  accessToken?: string;
  refreshToken?: string;
  oauthCode?: string;
  oauthRedirectUri?: string;
  clientId?: string;
  clientSecret?: string;
  expiresAt?: string;
  scope?: string;
  externalUserId?: string;
  sessionCookie?: string;
  twoFactorPassword?: string;
  useQrPairing?: boolean;
  requires2FA?: boolean;
  userAgent?: string;
  proxy?: string;
  verifyOfficial?: boolean;
  liveVerified?: boolean;
  weblinkProfileKey?: string;
  verifiedProfile?: VerifiedAccountProfile;
  aiOperator?: Partial<AiOperatorConfig>;
  antiBan?: Partial<AntiBanConfig>;
}

export interface Account {
  id: string;
  platform: PlatformId;
  name: string;
  handle: string;
  connectionState: ConnectionState;
  authMethod: AuthMethod;
  aiOperator: AiOperatorConfig;
  antiBan: AntiBanConfig;
  externalUserId?: string;
  liveVerified?: boolean;
  tokenExpiresAt?: string;
  weblinkProfileKey?: string;
  verifiedProfile?: VerifiedAccountProfile;
  lastSyncAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const WARMUP_STATUSES = ['ok', 'good', 'bad'] as const;

export type WarmupStatus = (typeof WARMUP_STATUSES)[number];

export interface CrossPlatformLink {
  platform: PlatformId;
  handle: string;
  verified?: boolean;
  linkedAt?: string;
}

export interface AiDraftReply {
  id: string;
  text: string;
  mediaId?: string;
  confidence?: number;
  createdAt?: string;
}

export interface ContactAiBio {
  summary: string;
  communicationStyle: string;
  preferences: string[];
  notes?: string;
  updatedByAiAt: string;
}

export interface Contact {
  id: string;
  linkedAccountId: string;
  platform: PlatformId;
  externalUserId: string;
  displayName: string;
  handle: string;
  warmupStatus: WarmupStatus;
  warmupReason: string;
  aiPaused: boolean;
  lastContactMinutes: number;
  followUpSuggested: boolean;
  crossLinks: CrossPlatformLink[];
  sentMediaHistory: string[];
  aiDrafts: AiDraftReply[];
  aiBio?: ContactAiBio;
  lastMessagePreview?: string;
  updatedAt: string;
}

export const MEDIA_TYPES = ['voice', 'circle'] as const;

export type MediaType = (typeof MEDIA_TYPES)[number];

export interface MediaCategory {
  id: string;
  name: string;
  aiRule: string;
  accentHex: string;
  collapsed?: boolean;
}

export interface MediaItem {
  id: string;
  categoryId: string;
  type: MediaType;
  title: string;
  fileName: string;
  duration: string;
  aiTrigger: string;
  transcript: string;
  aiEnabled: boolean;
  variationGroup: string;
  antiRepeat: boolean;
  whisperAutoFilled?: boolean;
  storageKey?: string;
  mimeType?: string;
}

export type InboundEventType =
  | 'message.received'
  | 'reaction.received'
  | 'follow.received'
  | 'account.status_changed';

export interface InboundPlatformEvent {
  externalEventId: string;
  platform: PlatformId;
  accountId: string;
  type: InboundEventType;
  occurredAt: string;
  senderExternalId: string;
  senderHandle: string;
  senderDisplayName?: string;
  text?: string;
  attachments?: Array<{
    kind: 'voice' | 'video' | 'image' | 'file';
    url?: string;
    mimeType?: string;
  }>;
  metadata?: Record<string, string | number | boolean>;
}

export interface RoutedDistributionResult {
  deduplicated: boolean;
  eventId: string;
  accountId: string;
  contactId: string;
  stitchedFromPlatform?: PlatformId;
  warmupStatus: WarmupStatus;
  actionTaken: 'ignored_duplicate' | 'ai_replied' | 'draft_created' | 'manual_queued' | 'paused_skip';
  selectedMediaId?: string;
  pulseEventId?: string;
}

export type PulseKind = 'ready' | 'media' | 'bad' | 'ai' | 'connection' | 'info';

export interface PulseEvent {
  id: string;
  kind: PulseKind;
  accountId?: string;
  platform?: PlatformId;
  time: string;
  occurredAt: string;
  title: string;
  desc: string;
}

export const TEAM_ROLES = ['tech_admin', 'owner', 'worker_gl', 'girl', 'operator'] as const;

export type TeamRole = (typeof TEAM_ROLES)[number];

export const ROLE_LABELS: Readonly<Record<TeamRole, string>> = {
  tech_admin: 'Техадмин',
  owner: 'Админ',
  worker_gl: 'Воркер гл',
  girl: 'Девушки',
  operator: 'Воркер',
};

export type ClientTabId =
  | 'tech-panel'
  | 'worker-gl'
  | 'girls'
  | 'admin-workers'
  | 'profile'
  | 'chat'
  | 'ai-chat'
  | 'traffic'
  | 'media'
  | 'posts'
  | 'contact-admin'
  | 'settings';

export interface RoleCapabilities {
  canManageAdmins: boolean;
  canManageAccessKeys: boolean;
  canManageProxyPool: boolean;
  canToggleKillSwitch: boolean;
  canManageAiInfrastructure: boolean;
  canViewAuditLog: boolean;
  canManageBackups: boolean;
  canViewTeamTraffic: boolean;
  canManageTeamShifts: boolean;
  canModeratePosts: boolean;
  canViewWorkerRoster: boolean;
  canManageChatsAndMedia: boolean;
  canEditAiPersona: boolean;
  canManageOwnAccounts: boolean;
  canPublishPosts: boolean;
}

const AUTOMATED_WORKER_CAPABILITIES: RoleCapabilities = {
  canManageAdmins: false,
  canManageAccessKeys: false,
  canManageProxyPool: false,
  canToggleKillSwitch: false,
  canManageAiInfrastructure: false,
  canViewAuditLog: false,
  canManageBackups: false,
  canViewTeamTraffic: false,
  canManageTeamShifts: false,
  canModeratePosts: false,
  canViewWorkerRoster: true,
  canManageChatsAndMedia: true,
  canEditAiPersona: true,
  canManageOwnAccounts: true,
  canPublishPosts: false,
};

const ROLE_CAPABILITIES_MAP: Readonly<Record<TeamRole, RoleCapabilities>> = {
  tech_admin: {
    canManageAdmins: true,
    canManageAccessKeys: true,
    canManageProxyPool: true,
    canToggleKillSwitch: true,
    canManageAiInfrastructure: true,
    canViewAuditLog: true,
    canManageBackups: true,
    canViewTeamTraffic: true,
    canManageTeamShifts: true,
    canModeratePosts: true,
    canViewWorkerRoster: true,
    canManageChatsAndMedia: true,
    canEditAiPersona: true,
    canManageOwnAccounts: true,
    canPublishPosts: true,
  },
  owner: {
    canManageAdmins: false,
    canManageAccessKeys: false,
    canManageProxyPool: false,
    canToggleKillSwitch: false,
    canManageAiInfrastructure: false,
    canViewAuditLog: false,
    canManageBackups: false,
    canViewTeamTraffic: true,
    canManageTeamShifts: true,
    canModeratePosts: true,
    canViewWorkerRoster: true,
    canManageChatsAndMedia: true,
    canEditAiPersona: false,
    canManageOwnAccounts: true,
    canPublishPosts: true,
  },
  worker_gl: AUTOMATED_WORKER_CAPABILITIES,
  girl: AUTOMATED_WORKER_CAPABILITIES,
  operator: {
    canManageAdmins: false,
    canManageAccessKeys: false,
    canManageProxyPool: false,
    canToggleKillSwitch: false,
    canManageAiInfrastructure: false,
    canViewAuditLog: false,
    canManageBackups: false,
    canViewTeamTraffic: false,
    canManageTeamShifts: false,
    canModeratePosts: false,
    canViewWorkerRoster: false,
    canManageChatsAndMedia: false,
    canEditAiPersona: false,
    canManageOwnAccounts: true,
    canPublishPosts: true,
  },
};

/** Returns unified permission capabilities for a given team role (`worker_gl` and `girl` share the exact same set). */
export function getCapabilitiesForRole(role: TeamRole): RoleCapabilities {
  return ROLE_CAPABILITIES_MAP[role];
}

export function getAllowedTabsForRole(role: TeamRole): readonly ClientTabId[] {
  if (role === 'tech_admin') {
    return ['tech-panel', 'worker-gl', 'girls', 'admin-workers', 'traffic', 'contact-admin', 'settings'];
  }
  if (role === 'owner') {
    return ['worker-gl', 'girls', 'admin-workers', 'traffic', 'contact-admin', 'settings'];
  }
  if (role === 'worker_gl' || role === 'girl') {
    return ['profile', 'chat', 'ai-chat', 'media', 'admin-workers', 'contact-admin', 'settings'];
  }
  return ['profile', 'posts', 'contact-admin'];
}

export interface PostCampaignItem {
  id: string;
  accountId: string;
  platform: PlatformId;
  kind: 'post' | 'ad';
  title: string;
  text: string;
  targetUrl?: string;
  promoTag?: string;
  status: 'published' | 'scheduled' | 'paused';
  moderationStatus?: 'approved' | 'pending' | 'rejected';
  moderationNote?: string;
  authorName?: string;
  createdAt: string;
}

export interface AdminManagerSeat {
  id: string;
  name: string;
  shiftLabel: string;
  status: 'online' | 'busy';
  blocked?: boolean;
  managedWorkerIds: string[];
  kpiScore: number;
  lastAuditAt: string;
  notes?: string;
  recentActions: Array<{ id: string; text: string; time: string }>;
}

export interface ProxyPoolItem {
  id: string;
  url: string;
  protocol: 'http' | 'socks5';
  label: string;
  status: 'healthy' | 'degraded' | 'offline';
  latencyMs: number;
  assignedAccountId?: string;
  lastCheckedAt: string;
}

export interface RoleAccessKey {
  id: string;
  role: TeamRole;
  label: string;
  token: string;
  active: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorRole: TeamRole;
  action: string;
  target: string;
  createdAt: string;
}

export interface PromptVersionEntry {
  id: string;
  workerId: string;
  workerName: string;
  systemPrompt: string;
  savedBy: string;
  savedAt: string;
}

export interface AutomatedWorkerSettings {
  workerShiftStatus: 'online' | 'busy' | 'break';
  soundNotifications: boolean;
  autoPlayMediaPreview: boolean;
  compactWorkspace: boolean;
  defaultAiMode: AiOperatorMode;
  manualOverridePausedAi: boolean;
  studioDefaultCamera: 'user' | 'environment';
  autoSendMediaOnReady: boolean;
  personalStopTopics: string;
  alertOnSubWorkerFailures: boolean;
}

export interface RoleSettingsConfig {
  techAdmin: {
    globalModelFallback: boolean;
    strictStopWordsGuard: boolean;
    autoPromptAudit: boolean;
    defaultTemperature: number;
    maxPromptTokens: number;
    automationPaused: boolean;
    fastBioModel: string;
    vipChatModel: string;
    dailyTokenQuota: number;
    globalStopWords: string[];
    bioPromptTemplate: string;
  };
  owner: {
    autoRebalanceChats: boolean;
    targetReplySlaSec: number;
    alertOnConversionDrop: boolean;
    maxTeamDailyQuota: number;
    requirePostApproval: boolean;
    readyLeadAlertMinutes: number;
    shiftRosterEnabled: boolean;
  };
  automatedWorker: AutomatedWorkerSettings;
  operator: {
    workerShiftStatus: 'online' | 'busy' | 'break';
    soundNotifications: boolean;
    autoPlayMediaPreview: boolean;
    compactWorkspace: boolean;
    defaultPlatform: PlatformId;
    autoAssignPoolProxy: boolean;
    savedUserAgent: string;
    defaultPromoTag: string;
    defaultTargetUrl: string;
    alertOnSessionDrop: boolean;
  };
}

export interface TeamWorkerSeat {
  id: string;
  name: string;
  roleLabel: string;
  status: 'online' | 'busy' | 'offline';
  assignedAccountIds: string[];
  aiWorkerId: string;
  lastActiveAt: string;
  notes?: string;
}

export interface UserSession {
  userId: string;
  displayName: string;
  role: TeamRole;
  assignedAccountIds: string[];
  issuedAt: string;
  expiresAt: string;
}

export interface AiWorkerProfile {
  id: string;
  name: string;
  roleTitle: string;
  linkedAccountId?: string;
  platform?: PlatformId;
  avatarAccentHex: string;
  characterTraits: string;
  lifeBackstory: string;
  speakingStyle: string;
  hobbies: string[];
  mood: string;
  systemPrompt: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiChatMessage {
  id: string;
  workerId: string;
  role: 'user' | 'assistant';
  content: string;
  source: 'api' | 'persona_local';
  model?: string;
  createdAt: string;
}

export interface AiProviderConfigPublic {
  providerName: string;
  apiUrl: string;
  model: string;
  hasApiKey: boolean;
  maskedApiKey?: string;
  temperature: number;
  enabled: boolean;
  updatedAt?: string;
}

export type AdminCommChannelKind =
  | 'direct_admin'
  | 'direct_tech'
  | 'direct_peer'
  | 'saved_messages'
  | 'group_room';

export interface AdminCommChannel {
  id: string;
  kind: AdminCommChannelKind;
  title: string;
  subtitle: string;
  recipientRole: TeamRole | 'all';
  participantNames: string[];
  unreadCount: number;
  onlineCount: number;
  pinnedMessageId?: string;
  avatarColorHex?: string;
  isPinned?: boolean;
  muted?: boolean;
  lastActivityAt?: string;
}

export type AdminCommMessageKind = 'text' | 'voice' | 'file' | 'call_log';

export interface AdminCommCallSummary {
  mode: 'audio' | 'video';
  isGroup: boolean;
  durationSec: number;
  participants: string[];
}

export interface AdminCommMessage {
  id: string;
  channelId: string;
  senderRole: TeamRole;
  senderName: string;
  kind: AdminCommMessageKind;
  text?: string;
  voiceDuration?: string;
  voiceFileName?: string;
  voiceMimeType?: string;
  voiceDataUrl?: string;
  attachmentName?: string;
  attachmentMimeType?: string;
  attachmentSizeLabel?: string;
  attachmentDataUrl?: string;
  replyToMessageId?: string;
  replyToSenderName?: string;
  replyToPreview?: string;
  reactions?: Record<string, string[]>;
  editedAt?: string;
  pinned?: boolean;
  callSummary?: AdminCommCallSummary;
  createdAt: string;
  time: string;
  status: 'sent' | 'delivered' | 'read';
}

export interface AdminCallParticipant {
  id: string;
  name: string;
  role: TeamRole;
  muted: boolean;
  cameraOn: boolean;
  speaking: boolean;
  joinedAt: string;
  isSelf?: boolean;
}

export interface AdminCallSession {
  id: string;
  channelId: string;
  title: string;
  mode: 'audio' | 'video';
  isGroup: boolean;
  state: 'ringing' | 'active' | 'ended';
  startedAt: string;
  participants: AdminCallParticipant[];
  micMuted: boolean;
  cameraEnabled: boolean;
  speakerMuted: boolean;
  signalingTransport: 'webrtc_server' | 'demo_local';
}


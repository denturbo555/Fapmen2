import {
  getCapabilitiesForRole,
  PLATFORMS,
  ROLE_LABELS,
  validateAccountInput,
  validateWarmupUpdate,
  type Account,
  type AccountConnectionSnapshot,
  type AccountCredentialsInput,
  type AdminCallParticipant,
  type AdminCallSession,
  type AdminCommChannel,
  type AdminCommMessage,
  type AdminManagerSeat,
  type AiChatMessage,
  type AiOperatorConfig,
  type AiProviderConfigPublic,
  type AiWorkerProfile,
  type AuditLogEntry,
  type ConnectionState,
  type Contact,
  type ContactAiBio,
  type InboundPlatformEvent,
  type MediaCategory,
  type MediaItem,
  type MediaType,
  type OAuthAppPublicConfig,
  type PlatformId,
  type PostCampaignItem,
  type PromptVersionEntry,
  type ProxyPoolItem,
  type PulseEvent,
  type RoleAccessKey,
  type RoleCapabilities,
  type RoleSettingsConfig,
  type ServerWsEvent,
  type TeamRole,
  type TeamWorkerSeat,
  type UserSession,
  type WarmupStatus,
} from '@fapmen/shared';
import { loadSecureToken, saveSecureToken } from '../platform/bridge.ts';

export interface OAuthAppStatusEntry {
  platform: PlatformId;
  name: string;
  developerPortalUrl: string;
  defaultScopes: string;
  recommendedRedirectUri: string;
  supportsPkce: boolean;
  configured: boolean;
  app: OAuthAppPublicConfig | null;
}

export type SyncTransportMode = 'live' | 'connecting' | 'reconnecting' | 'demo_offline';

export class BackendHttpError extends Error {
  readonly status: number;
  readonly errorCode?: string;
  readonly hintForAi?: string;

  constructor(status: number, message: string, errorCode?: string, hintForAi?: string) {
    super(message);
    this.name = 'BackendHttpError';
    this.status = status;
    this.errorCode = errorCode;
    this.hintForAi = hintForAi;
  }
}

export interface DistributionStatusSnapshot {
  deduplicatedEvents: number;
  stitchedIdentities: number;
  antiRepeatRotations: number;
  aiRepliesSent: number;
  draftsPending: number;
  lastSyncedAt: string;
}

export interface TrafficMetricsSnapshot {
  period: '24h' | '7d' | '30d';
  totalMessages: number;
  activeDialogs: number;
  avgReplyTime: string;
  conversionRate: string;
  hourly: Array<{ label: string; value: number }>;
  byPlatform: Array<{ platform: PlatformId; messages: number; percent: number }>;
  funnelFlows: Array<{
    from: PlatformId;
    to: PlatformId;
    leads: number;
    converted: number;
    rate: string;
  }>;
}

export interface ClientSnapshotState {
  mode: SyncTransportMode;
  backendUrl: string;
  wsConnected: boolean;
  reconnectAttempt: number;
  lastError: string | null;
  session: UserSession;
  accounts: Account[];
  contacts: Contact[];
  mediaCategories: MediaCategory[];
  mediaItems: MediaItem[];
  pulseEvents: PulseEvent[];
  distribution: DistributionStatusSnapshot;
  traffic: TrafficMetricsSnapshot;
  connectionSnapshots: Record<string, AccountConnectionSnapshot>;
  adminSeats: AdminManagerSeat[];
  workerGlSeats: TeamWorkerSeat[];
  girlSeats: TeamWorkerSeat[];
  teamWorkers: TeamWorkerSeat[];
  postCampaigns: PostCampaignItem[];
  aiWorkers: AiWorkerProfile[];
  aiChats: Record<string, AiChatMessage[]>;
  aiProvider: AiProviderConfigPublic;
  roleSettings: RoleSettingsConfig;
  proxyPool: ProxyPoolItem[];
  roleAccessKeys: RoleAccessKey[];
  auditLog: AuditLogEntry[];
  promptVersions: PromptVersionEntry[];
  adminCommTabLabel: string;
  adminCommChannels: AdminCommChannel[];
  adminCommMessages: Record<string, AdminCommMessage[]>;
  activeAdminCall: AdminCallSession | null;
}

export interface AiStabilityWorkerEntry {
  worker: TeamWorkerSeat;
  aiWorker: AiWorkerProfile | null;
  boundAccounts: Account[];
  stabilityPercent: number;
  avgLatencyMs: number;
  fallbackRatePercent: number;
  activeChatsCount: number;
  totalChatsCount: number;
  providerModeLabel: string;
}

export interface AiStabilityReport {
  clusterUptimePercent: number;
  avgLatencyMs: number;
  fallbackRatePercent: number;
  apiEnabled: boolean;
  hasApiKey: boolean;
  modelName: string;
  providerName: string;
  boundPromptsCount: number;
  workers: AiStabilityWorkerEntry[];
}

export interface AdminSupervisorView {
  admin: AdminManagerSeat;
  supervisedWorkers: WorkerWorkspaceView[];
  totalAccounts: number;
  totalContacts: number;
  avgAiStabilityPercent: number;
}

export interface WorkerWorkspaceView {
  worker: TeamWorkerSeat;
  accounts: Account[];
  contacts: Contact[];
  aiWorker: AiWorkerProfile | null;
  aiMessages: AiChatMessage[];
}

export interface WorkerTrafficEntry {
  worker: TeamWorkerSeat;
  accountsCount: number;
  connectedAccountsCount: number;
  contactsCount: number;
  messagesCount: number;
  sharePercent: number;
  dialogsCount: number;
  readyLeads: number;
  warmupLeads: number;
  coldLeads: number;
  conversionRate: string;
  conversionNum: number;
  avgReplyTime: string;
  avgReplySec: number;
  dailyQuotaUsed: number;
  dailyQuotaLimit: number;
  quotaPercent: number;
  aiActiveContacts: number;
  aiPausedContacts: number;
  byPlatform: Array<{ platform: PlatformId; messages: number; dialogs: number; percent: number }>;
  hourly: Array<{ label: string; value: number }>;
}

export interface TeamTrafficReport {
  period: '24h' | '7d' | '30d';
  summary: {
    workersCount: number;
    onlineWorkersCount: number;
    totalMessages: number;
    avgMessagesPerWorker: number;
    totalDialogs: number;
    avgDialogsPerWorker: number;
    totalReadyLeads: number;
    avgReadyPerWorker: number;
    avgConversionRate: string;
    avgReplyTime: string;
    totalQuotaUsed: number;
    totalQuotaLimit: number;
    byPlatform: Array<{ platform: PlatformId; messages: number; percent: number }>;
  };
  workers: WorkerTrafficEntry[];
}

export interface ChallengeSubmission {
  accountId: string;
  code: string;
  password?: string;
  challengeKind?: AccountConnectionSnapshot['challengeKind'];
}

export interface HealthCheckResult {
  accountId: string;
  healthy: boolean;
  latencyMs: number;
  proxyReachable: boolean;
  connectionState: ConnectionState;
  checkedAt: string;
  message: string;
}

export interface SyncClientOptions {
  baseUrl?: string;
  wsUrl?: string;
  fetchImpl?: typeof fetch;
  webSocketFactory?: (url: string) => WebSocket;
  initialRole?: TeamRole;
  maxBackoffMs?: number;
}

function nowIso(): string {
  return new Date().toISOString();
}

function formatHm(date = new Date()): string {
  return date.toTimeString().slice(0, 5);
}

export function extractBioPreferences(text: string): string[] {
  const lower = text.toLowerCase();
  const prefs: string[] = [];
  if (/(гс|голосов|voice|аудио)/.test(lower)) prefs.push('Голосовые (ГС)');
  if (/(круж|видео|reels|ролик|закат)/.test(lower)) prefs.push('Видео и кружки');
  if (/(vip|эксклюзив|закрыт|custom|приват|сет)/.test(lower)) prefs.push('Эксклюзив / VIP');
  if (/(кофе|чай|утро|вечер|гуля)/.test(lower)) prefs.push('Повседневные темы');
  if (/(спорт|зал|машин|путешеств|музык|кино)/.test(lower)) prefs.push('Хобби и лайфстайл');
  if (/[a-z]{3,}/i.test(text) && !/[а-яё]{2,}/i.test(text)) prefs.push('English (EN)');
  if (prefs.length === 0) prefs.push('Личный диалог');
  return prefs;
}

export function buildAiContactBioFromMessage(
  existing: ContactAiBio | undefined,
  text: string,
  displayName: string,
  updatedAt: string = nowIso()
): ContactAiBio {
  const clean = text.trim();
  const lower = clean.toLowerCase();
  const extracted = extractBioPreferences(clean);
  const mergedPrefs = Array.from(
    new Set([...extracted, ...(existing?.preferences ?? []).filter((p) => p !== 'Сбор данных')])
  ).slice(0, 6);

  let style = existing?.communicationStyle || 'Живой диалог в мессенджере.';
  if (/[a-z]{3,}/i.test(clean) && !/[а-яё]{2,}/i.test(clean)) {
    style = 'Общается на английском (EN), конкретные запросы.';
  } else if (clean.length > 75 || clean.includes('?')) {
    style = 'Развёрнутый и вовлечённый, задаёт встречные вопросы.';
  } else if (/(ахах|😂|😊|😉|🔥|❤|!)/.test(lower)) {
    style = 'Эмоциональный, дружелюбный, использует эмодзи и тёплый тон.';
  } else if (clean.length > 0 && clean.length <= 28) {
    style = 'Краткий и прямой стиль общения, без длинных вступлений.';
  }

  let focusNote = '';
  if (/(vip|эксклюзив|закрыт|custom|цен|сколько)/.test(lower)) {
    focusNote = 'Проявляет прямой интерес к эксклюзиву и закрытому формату.';
  } else if (/(гс|голосов|voice)/.test(lower)) {
    focusNote = 'Хорошо откликается на персональные голосовые сообщения.';
  } else if (/(круж|видео|закат)/.test(lower)) {
    focusNote = 'Нравятся живые видео-кружки и визуальная подача.';
  } else if (/(выходн|позже|занят)/.test(lower)) {
    focusNote = 'Отвечает не сразу, удобнее писать ближе к вечеру или выходным.';
  } else if (clean) {
    focusNote = `Недавняя тема: «${clean.slice(0, 72)}${clean.length > 72 ? '…' : ''}».`;
  }

  const baseSummary =
    existing?.summary && !existing.summary.includes('начнёт дополнять био')
      ? existing.summary
      : `Собеседник ${displayName} ведёт переписку с учётом своих интересов.`;

  const summary =
    focusNote && !baseSummary.includes(focusNote)
      ? `${baseSummary.replace(/\.*$/, '.')} ${focusNote}`.slice(0, 260)
      : baseSummary;

  return {
    summary,
    communicationStyle: style,
    preferences: mergedPrefs,
    updatedByAiAt: updatedAt,
  };
}

function normalizeFunnelFlows(
  rawFlows: unknown,
): TrafficMetricsSnapshot['funnelFlows'] {
  if (!Array.isArray(rawFlows)) return [];
  return rawFlows.map((item) => {
    const f = item as Record<string, unknown>;
    const leads = typeof f.leads === 'number' ? f.leads : typeof f.visits === 'number' ? f.visits : 0;
    const converted =
      typeof f.converted === 'number'
        ? f.converted
        : typeof f.readyCount === 'number'
          ? f.readyCount
          : 0;
    const rate =
      typeof f.rate === 'string'
        ? f.rate
        : typeof f.conversion === 'string'
          ? f.conversion
          : '0.0%';
    return {
      from: f.from as PlatformId,
      to: f.to as PlatformId,
      leads,
      converted,
      rate,
    };
  });
}

function isOfflineNetworkFailure(err: unknown): boolean {
  return !(err instanceof BackendHttpError);
}

function createDemoSnapshot(
  role: TeamRole = 'tech_admin',
  assignedIds = ['acc-tg-main', 'acc-ig-main']
): ClientSnapshotState {
  const ts = nowIso();

  const accounts: Account[] = [
    {
      id: 'acc-tg-main',
      platform: 'telegram',
      name: 'Винда TG',
      handle: '@vinda_vice',
      connectionState: 'connected',
      authMethod: 'bot_or_mtproto',
      aiOperator: {
        mode: 'autopilot',
        tone: 'Лёгкий флирт и дружелюбие',
        language: 'RU',
        timezone: 'UTC+3 (Москва)',
        stopWords: 'бесплатно, спам, бот, политика',
        personaPrompt: 'Общайся живо, короткими фразами. При вопросах о настроении отправляй ГС или кружок.',
        delayRange: '15–45 сек',
        typingSim: true,
        recordingSim: true,
      },
      antiBan: {
        dailyUsed: 18,
        dailyLimit: 40,
        health: 'healthy',
        proxy: 'NL-Residential #1',
      },
      lastSyncAt: ts,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'acc-wa-main',
      platform: 'whatsapp',
      name: 'Личный WA',
      handle: '+7 999 480-12-34',
      connectionState: 'challenge_required',
      authMethod: 'qr_or_cloud',
      aiOperator: {
        mode: 'drafts',
        tone: 'Тёплый и спокойный',
        language: 'RU',
        timezone: 'UTC+3 (Москва)',
        stopWords: 'бесплатно, спам',
        personaPrompt: 'Уточняй удобное время общения, предлагай черновик оператору.',
        delayRange: '20–60 сек',
        typingSim: true,
        recordingSim: false,
      },
      antiBan: {
        dailyUsed: 9,
        dailyLimit: 35,
        health: 'healthy',
        proxy: 'DE-Mobile #2',
      },
      lastSyncAt: ts,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'acc-ig-main',
      platform: 'instagram',
      name: 'Leonida IG',
      handle: '@leonida.sunset',
      connectionState: 'connected',
      authMethod: 'oauth',
      aiOperator: {
        mode: 'autopilot',
        tone: 'Уверенный и игривый',
        language: 'RU / EN',
        timezone: 'UTC+3 (Москва)',
        stopWords: 'спам, реклама',
        personaPrompt: 'Переводи активные диалоги с Reels в Telegram или OnlyFans.',
        delayRange: '10–30 сек',
        typingSim: true,
        recordingSim: true,
      },
      antiBan: {
        dailyUsed: 32,
        dailyLimit: 40,
        health: 'risk',
        proxy: 'US-Miami #4',
      },
      lastSyncAt: ts,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'acc-of-vip',
      platform: 'onlyfans',
      name: 'Vice VIP OF',
      handle: '@vice_vip_of',
      connectionState: 'disconnected',
      authMethod: 'cookie_session',
      aiOperator: {
        mode: 'drafts',
        tone: 'VIP эксклюзив',
        language: 'EN / RU',
        timezone: 'UTC+0',
        stopWords: 'free, leak',
        personaPrompt: 'Подготавливай персональные предложения и кружки под VIP-подписчиков.',
        delayRange: '15–40 сек',
        typingSim: true,
        recordingSim: true,
      },
      antiBan: {
        dailyUsed: 5,
        dailyLimit: 30,
        health: 'healthy',
        proxy: 'UK-Residential #3',
      },
      lastSyncAt: ts,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'acc-tt-funnel',
      platform: 'tiktok',
      name: 'Sunset TikTok',
      handle: '@sunset.vibes',
      connectionState: 'connected',
      authMethod: 'oauth',
      aiOperator: {
        mode: 'autopilot',
        tone: 'Быстрый перелив в TG',
        language: 'RU',
        timezone: 'UTC+3',
        stopWords: 'бан, ссылка',
        personaPrompt: 'Отвечай на комментарии и веди тёплых зрителей в Telegram.',
        delayRange: '20–50 сек',
        typingSim: true,
        recordingSim: false,
      },
      antiBan: {
        dailyUsed: 14,
        dailyLimit: 40,
        health: 'healthy',
        proxy: 'PL-Mobile #5',
      },
      lastSyncAt: ts,
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  const contacts: Contact[] = [
    {
      id: 'cnt-alex',
      linkedAccountId: 'acc-tg-main',
      platform: 'telegram',
      externalUserId: 'tg_901234',
      displayName: 'Макс Версетти',
      handle: '@max_vc',
      warmupStatus: 'good',
      warmupReason: 'Сам спросил про эксклюзив и готов к следующему шагу',
      aiPaused: false,
      lastContactMinutes: 12,
      followUpSuggested: false,
      crossLinks: [
        { platform: 'tiktok', handle: '@max_tt', verified: true },
        { platform: 'onlyfans', handle: '@max_of_vip', verified: false },
      ],
      sentMediaHistory: ['med-1'],
      aiDrafts: [
        {
          id: 'dr-1',
          text: 'Только освободилась, записала тебе короткий кружок с закатом 🌅',
          mediaId: 'med-2',
          confidence: 0.94,
          createdAt: ts,
        },
      ],
      lastMessagePreview: 'А куда можно перейти, чтобы глянуть закрытый сет?',
      aiBio: {
        summary:
          'Активный подписчик, пришёл с TikTok. Быстро переходит к делу, ценит живые видео-кружки и атмосферу без сухих шаблонов.',
        communicationStyle: 'Короткие прямые сообщения на «ты», без лишних формальностей.',
        preferences: ['Закрытые сеты / VIP', 'Видео-кружки', 'Быстрые ответы', 'Эстетика заката'],
        updatedByAiAt: ts,
      },
      updatedAt: ts,
    },
    {
      id: 'cnt-elena',
      linkedAccountId: 'acc-tg-main',
      platform: 'telegram',
      externalUserId: 'tg_445811',
      displayName: 'Артём Неон',
      handle: '@artem_neon',
      warmupStatus: 'ok',
      warmupReason: 'Живой диалог, задаёт вопросы о дне и интересах',
      aiPaused: false,
      lastContactMinutes: 85,
      followUpSuggested: true,
      crossLinks: [{ platform: 'instagram', handle: '@artem.ig', verified: true }],
      sentMediaHistory: ['med-3'],
      aiDrafts: [
        {
          id: 'dr-2',
          text: 'Всё супер! Сейчас пью кофе и разбираю дела, а у тебя как день?',
          mediaId: 'med-1',
          confidence: 0.88,
          createdAt: ts,
        },
      ],
      aiBio: {
        summary:
          'Любит непринуждённую переписку про повседневные дела, кофе и вечерние планы. Позитивно реагирует на тёплые ГС.',
        communicationStyle: 'Дружелюбный, задаёт встречные вопросы, отвечает развёрнуто.',
        preferences: ['Голосовые (ГС)', 'Повседневное общение', 'Кофе и прогулки'],
        updatedByAiAt: ts,
      },
      lastMessagePreview: 'Чем сегодня занята вечером?',
      updatedAt: ts,
    },
    {
      id: 'cnt-ig-sofia',
      linkedAccountId: 'acc-ig-main',
      platform: 'instagram',
      externalUserId: 'ig_778201',
      displayName: 'Крис Майами',
      handle: '@chris_miami',
      warmupStatus: 'good',
      warmupReason: 'Перешёл из Reels в Direct, активный прогрев',
      aiPaused: false,
      lastContactMinutes: 25,
      followUpSuggested: false,
      crossLinks: [{ platform: 'telegram', handle: '@chris_tg', verified: true }],
      sentMediaHistory: [],
      aiDrafts: [
        {
          id: 'dr-3',
          text: 'Напиши мне в TG @vinda_vice, там отвечу голосовым 😉',
          confidence: 0.91,
          createdAt: ts,
        },
      ],
      aiBio: {
        summary:
          'Откликнулся на Reels в Instagram, обращает внимание на визуальную подачу и атмосферу роликов. Готов к переходу в Telegram.',
        communicationStyle: 'Эмоциональный, делает комплименты, легко идёт на контакт.',
        preferences: ['Визуальный контент / Reels', 'Переход в Telegram', 'Атмосферные видео'],
        updatedByAiAt: ts,
      },
      lastMessagePreview: 'Привет! Видел твоё видео, очень атмосферно',
      updatedAt: ts,
    },
    {
      id: 'cnt-wa-den',
      linkedAccountId: 'acc-wa-main',
      platform: 'whatsapp',
      externalUserId: 'wa_79001122',
      displayName: 'Дэн Оушен',
      handle: '+7 916 555-01-92',
      warmupStatus: 'bad',
      warmupReason: 'Не отвечает больше 48 часов, интерес снизился',
      aiPaused: true,
      lastContactMinutes: 2980,
      followUpSuggested: true,
      crossLinks: [],
      sentMediaHistory: ['med-1', 'med-2'],
      aiDrafts: [],
      aiBio: {
        summary:
          'Редко заходит в мессенджер в будни, предпочитает откладывать разговоры на выходные. Нужны ненавязчивые касания.',
        communicationStyle: 'Сдержанный, лаконичный, отвечает с большими паузами.',
        preferences: ['Минимум навязчивости', 'Общение на выходных'],
        updatedByAiAt: ts,
      },
      lastMessagePreview: 'Хорошо, напишу ближе к выходным',
      updatedAt: ts,
    },
    {
      id: 'cnt-of-leo',
      linkedAccountId: 'acc-of-vip',
      platform: 'onlyfans',
      externalUserId: 'of_33910',
      displayName: 'Leo Gold',
      handle: '@leo_gold_vip',
      warmupStatus: 'good',
      warmupReason: 'VIP-подписчик с высоким чеком, ждёт персоналку',
      aiPaused: false,
      lastContactMinutes: 40,
      followUpSuggested: false,
      crossLinks: [{ platform: 'x', handle: '@leo_x', verified: false }],
      sentMediaHistory: [],
      aiDrafts: [],
      aiBio: {
        summary:
          'Англоязычный VIP-подписчик с высоким чеком. Ценит персонализированные голосовые обращения по имени и эксклюзив.',
        communicationStyle: 'Вежливый английский (EN), конкретные запросы на кастом.',
        preferences: ['English (EN)', 'Кастомные ГС', 'VIP-подход', 'Эксклюзивный контент'],
        updatedByAiAt: ts,
      },
      lastMessagePreview: 'Hey! Do you have a custom voice note today?',
      updatedAt: ts,
    },
  ];

  const mediaCategories: MediaCategory[] = [
    {
      id: 'cat-how-are-you',
      name: 'Ответ на «Как дела?»',
      aiRule: 'Использовать, когда собеседник спрашивает про настроение, день или дела',
      accentHex: '#6ea8d6',
      collapsed: false,
    },
    {
      id: 'cat-greeting',
      name: 'Приветствие и знак внимания',
      aiRule: 'Использовать на первом касании после перелива с соцсетей',
      accentHex: '#c96b82',
      collapsed: false,
    },
    {
      id: 'cat-vip',
      name: 'Прогрев к эксклюзиву',
      aiRule: 'Отправлять контактам со статусом «готов», не повторяя отправленные файлы',
      accentHex: '#ffbe55',
      collapsed: false,
    },
  ];

  const mediaItems: MediaItem[] = [
    {
      id: 'med-1',
      categoryId: 'cat-how-are-you',
      type: 'voice',
      title: 'Уютное утро с кофе',
      fileName: 'morning_coffee_ru.ogg',
      duration: '0:14',
      aiTrigger: 'Когда спрашивают «как дела?» или «чем занята?»',
      transcript: 'Привет! Только заварила кофе, сегодня классное настроение, рассказывай как твой день.',
      aiEnabled: true,
      variationGroup: 'как_дела',
      antiRepeat: true,
      whisperAutoFilled: true,
    },
    {
      id: 'med-2',
      categoryId: 'cat-how-are-you',
      type: 'circle',
      title: 'Кружок на закате',
      fileName: 'sunset_circle_01.mp4',
      duration: '0:18',
      aiTrigger: 'Вечерний ответ с живой эмоцией (анти-повтор)',
      transcript: 'Показываю вид на закат и улыбаюсь в камеру, зову поболтать перед сном.',
      aiEnabled: true,
      variationGroup: 'как_дела',
      antiRepeat: true,
      whisperAutoFilled: true,
    },
    {
      id: 'med-3',
      categoryId: 'cat-greeting',
      type: 'voice',
      title: 'Первое касание после TikTok',
      fileName: 'tiktok_bridge_hello.ogg',
      duration: '0:11',
      aiTrigger: 'После перехода контакта из TikTok / Instagram',
      transcript: 'Ой, рада что написал сюда! Тут удобнее общаться, давай знакомиться ближе.',
      aiEnabled: true,
      variationGroup: 'приветствие',
      antiRepeat: true,
      whisperAutoFilled: false,
    },
    {
      id: 'med-4',
      categoryId: 'cat-vip',
      type: 'circle',
      title: 'Приглашение в VIP-канал',
      fileName: 'vip_invite_circle.mp4',
      duration: '0:21',
      aiTrigger: 'Когда контакт в статусе «готов» спрашивает про закрытый контент',
      transcript: 'Как раз выложила новую серию в закрытом, лови персональное приглашение.',
      aiEnabled: true,
      variationGroup: 'дожим',
      antiRepeat: true,
      whisperAutoFilled: true,
    },
  ];

  const pulseEvents: PulseEvent[] = [
    {
      id: 'pls-1',
      kind: 'ready',
      accountId: 'acc-tg-main',
      platform: 'telegram',
      time: formatHm(),
      occurredAt: ts,
      title: 'Макс Версетти перешёл в статус «готов»',
      desc: 'ИИ распознал запрос на закрытый сет и подготовил кружок с анти-повтором.',
    },
    {
      id: 'pls-2',
      kind: 'connection',
      accountId: 'acc-wa-main',
      platform: 'whatsapp',
      time: formatHm(),
      occurredAt: ts,
      title: 'Личный WA требует подтверждения (QR / 2FA)',
      desc: 'Перейдите в Мастер подключения для сканирования QR или ввода кода.',
    },
    {
      id: 'pls-3',
      kind: 'ai',
      accountId: 'acc-ig-main',
      platform: 'instagram',
      time: formatHm(),
      occurredAt: ts,
      title: 'Склейка кросс-платформы: IG → Telegram',
      desc: 'Крис Майами (@chris_miami) сопоставлен с @chris_tg (дедупликация активна).',
    },
    {
      id: 'pls-4',
      kind: 'media',
      accountId: 'acc-tg-main',
      platform: 'telegram',
      time: formatHm(),
      occurredAt: ts,
      title: 'Отправлено ГС без повтора',
      desc: 'morning_coffee_ru.ogg отправлено Артёму Неону (исключено из повторной ротации).',
    },
  ];

  const connectionSnapshots: Record<string, AccountConnectionSnapshot> = {};
  for (const acc of accounts) {
    connectionSnapshots[acc.id] = {
      accountId: acc.id,
      platform: acc.platform,
      state: acc.connectionState,
      updatedAt: ts,
      authMethod: acc.authMethod,
      challengeKind: acc.connectionState === 'challenge_required' ? 'qr_scan' : undefined,
      message:
        acc.connectionState === 'connected'
          ? 'Сессия активна · WebSocket и анти-бан метрики в норме'
          : acc.connectionState === 'challenge_required'
            ? 'Требуется сканирование QR-кода или подтверждение входа'
            : 'Ожидает подключения',
    };
  }

  return {
    mode: 'demo_offline',
    backendUrl: 'http://127.0.0.1:4100',
    wsConnected: false,
    reconnectAttempt: 0,
    lastError: null,
    session: {
      userId:
        role === 'tech_admin'
          ? 'usr-tech-1'
          : role === 'owner'
            ? 'usr-owner-1'
            : role === 'worker_gl'
              ? 'usr-wgl-1'
              : role === 'girl'
                ? 'usr-girl-1'
                : 'usr-operator-1',
      displayName:
        role === 'tech_admin'
          ? 'Техадмин'
          : role === 'owner'
            ? 'Админ'
            : role === 'worker_gl'
              ? 'Воркер гл'
              : role === 'girl'
                ? 'Девушка'
                : 'Воркер #1',
      role,
      assignedAccountIds: assignedIds,
      issuedAt: ts,
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
    },
    accounts,
    contacts,
    mediaCategories,
    mediaItems,
    pulseEvents,
    distribution: {
      deduplicatedEvents: 142,
      stitchedIdentities: 38,
      antiRepeatRotations: 64,
      aiRepliesSent: 219,
      draftsPending: 3,
      lastSyncedAt: ts,
    },
    traffic: {
      period: '24h',
      totalMessages: 842,
      activeDialogs: 31,
      avgReplyTime: '28 сек',
      conversionRate: '34.2%',
      hourly: [
        { label: '09', value: 24 },
        { label: '11', value: 42 },
        { label: '13', value: 64 },
        { label: '15', value: 58 },
        { label: '17', value: 78 },
        { label: '19', value: 92 },
        { label: '21', value: 86 },
        { label: '23', value: 61 },
      ],
      byPlatform: [
        { platform: 'telegram', messages: 386, percent: 46 },
        { platform: 'instagram', messages: 214, percent: 25 },
        { platform: 'tiktok', messages: 128, percent: 15 },
        { platform: 'onlyfans', messages: 72, percent: 9 },
        { platform: 'whatsapp', messages: 42, percent: 5 },
      ],
      funnelFlows: [
        { from: 'tiktok', to: 'telegram', leads: 118, converted: 44, rate: '37.3%' },
        { from: 'instagram', to: 'telegram', leads: 94, converted: 36, rate: '38.3%' },
        { from: 'telegram', to: 'onlyfans', leads: 62, converted: 24, rate: '38.7%' },
        { from: 'x', to: 'onlyfans', leads: 34, converted: 11, rate: '32.4%' },
      ],
    },
    connectionSnapshots,
    adminSeats: [
      {
        id: 'adm-viktor',
        name: 'Виктор · Админ',
        shiftLabel: 'Основная смена · Telegram, Instagram & VIP',
        status: 'online',
        managedWorkerIds: ['wgl-artur', 'girl-vika', 'tw-alina', 'tw-denis'],
        kpiScore: 96,
        lastAuditAt: ts,
        notes: 'Контролирует распределение чатов Алины и Дениса, проверяет прогрев VIP-лидов.',
        recentActions: [
          { id: 'act-1', text: 'Проверил дневные лимиты аккаунта Винда TG (18/40)', time: formatHm() },
          { id: 'act-2', text: 'Оценил конверсию по переливу Telegram → OnlyFans (38.7%)', time: formatHm() },
          { id: 'act-3', text: 'Назначил контроль базы для смены', time: formatHm() },
        ],
      },
      {
        id: 'adm-marina',
        name: 'Марина · Админ (вечер)',
        shiftLabel: 'Вечерняя смена · Контент и прогрев',
        status: 'busy',
        managedWorkerIds: ['wgl-ilya', 'girl-leonida', 'tw-katya'],
        kpiScore: 91,
        lastAuditAt: ts,
        notes: 'Отслеживает скорость ответа воркеров вечером и проверяет стабильность диалогов.',
        recentActions: [
          { id: 'act-4', text: 'Проверила очередь входящих сообщений у воркера Катя', time: formatHm() },
          { id: 'act-5', text: 'Утвердила скрипт сопровождения новых лидов без изменения промпта ИИ', time: formatHm() },
        ],
      },
    ],
    workerGlSeats: [
      {
        id: 'wgl-artur',
        name: 'Артур ГЛ',
        roleLabel: 'Воркер гл · Автоматизация и воронки',
        status: 'online',
        assignedAccountIds: ['acc-tg-main', 'acc-ig-main', 'acc-wa-main'],
        aiWorkerId: 'wrk-vinda',
        lastActiveAt: ts,
        notes: 'Ведёт автоматизацию ИИ, базу ГС/кружков и контролирует обычных воркеров.',
      },
      {
        id: 'wgl-ilya',
        name: 'Илья ГЛ',
        roleLabel: 'Воркер гл · Автопрогрев и чаты',
        status: 'online',
        assignedAccountIds: ['acc-of-vip', 'acc-tg-main'],
        aiWorkerId: 'wrk-eva-vip',
        lastActiveAt: ts,
        notes: 'Отвечает за автосценарии и проверяет публикации воркеров.',
      },
    ],
    girlSeats: [
      {
        id: 'girl-vika',
        name: 'Вика (модель)',
        roleLabel: 'Девушка · Личный профиль, ГС и кружки',
        status: 'online',
        assignedAccountIds: ['acc-tg-main', 'acc-of-vip'],
        aiWorkerId: 'wrk-vinda',
        lastActiveAt: ts,
        notes: 'Записывает персональные ГС и кружки, ведёт диалоги и контролирует воркеров.',
      },
      {
        id: 'girl-leonida',
        name: 'Леонида (модель)',
        roleLabel: 'Девушка · Instagram, Reels & База',
        status: 'busy',
        assignedAccountIds: ['acc-ig-main', 'acc-wa-main'],
        aiWorkerId: 'wrk-leonida',
        lastActiveAt: ts,
        notes: 'Общается в чатах, настраивает стиль ИИ и курирует посты воркеров.',
      },
    ],
    teamWorkers: [
      {
        id: 'tw-alina',
        name: 'Алина',
        roleLabel: 'Воркер · Подключение аккаунтов и посты',
        status: 'online',
        assignedAccountIds: ['acc-tg-main', 'acc-ig-main'],
        aiWorkerId: 'wrk-vinda',
        lastActiveAt: ts,
        notes: 'Подключает аккаунты и публикует посты и рекламные интеграции.',
      },
      {
        id: 'tw-denis',
        name: 'Денис',
        roleLabel: 'Воркер · Аккаунты и реклама',
        status: 'online',
        assignedAccountIds: ['acc-wa-main', 'acc-of-vip'],
        aiWorkerId: 'wrk-eva-vip',
        lastActiveAt: ts,
        notes: 'Привязывает рабочие профили и запускает промо-посты.',
      },
      {
        id: 'tw-katya',
        name: 'Катя',
        roleLabel: 'Воркер · Контент и объявления',
        status: 'busy',
        assignedAccountIds: ['acc-tg-main'],
        aiWorkerId: 'wrk-leonida',
        lastActiveAt: ts,
        notes: 'Ведёт сетку постов и подключает свежие аккаунты.',
      },
    ],
    postCampaigns: [
      {
        id: 'post-demo-1',
        accountId: 'acc-ig-main',
        platform: 'instagram',
        kind: 'post',
        title: 'Вечерний Reels + анонс закрытого клуба',
        text: 'Новые фото с заката уже в профиле — напиши «VIP» в директ, чтобы получить доступ.',
        targetUrl: 'https://t.me/vinda_vice',
        promoTag: '#sunset #vip',
        status: 'published',
        moderationStatus: 'approved',
        authorName: 'Алина',
        createdAt: ts,
      },
      {
        id: 'post-demo-2',
        accountId: 'acc-tg-main',
        platform: 'telegram',
        kind: 'ad',
        title: 'Рекламный пост · Личный канал Вики',
        text: 'Живые кружки каждый день, приватное общение без ботов и эксклюзивный контент.',
        targetUrl: 'https://onlyfans.com/vinda_vip',
        promoTag: 'UTM: tg_promo_01',
        status: 'published',
        moderationStatus: 'approved',
        authorName: 'Денис',
        createdAt: ts,
      },
      {
        id: 'post-demo-3',
        accountId: 'acc-of-vip',
        platform: 'onlyfans',
        kind: 'ad',
        title: 'Промо-акция выходного дня -30%',
        text: 'Ограниченная акция на подписку и персональный кружок по запросу.',
        promoTag: 'PROMO30',
        status: 'scheduled',
        moderationStatus: 'pending',
        moderationNote: 'Ожидает проверки Админа перед публикацией',
        authorName: 'Денис',
        createdAt: ts,
      },
    ],
    aiWorkers: [
      {
        id: 'wrk-vinda',
        name: 'Вика (Винда)',
        roleTitle: 'Ведущая Telegram-прогрева',
        linkedAccountId: 'acc-tg-main',
        platform: 'telegram',
        avatarAccentHex: '#6ea8d6',
        characterTraits:
          'Лёгкая, внимательная, с тёплым чувством юмора и живым темпом. Не любит сухих скриптов — чувствует настроение собеседника с двух фраз.',
        lifeBackstory:
          'Живу у моря, утро начинаю с большого латте на миндальном и поездки вдоль набережной. Днём записываю короткие кружки, а вечером люблю музыку, сериалы в оригинале и уютную переписку.',
        speakingStyle: 'Короткие живые фразы, обращение на «ты», мягкий флирт без навязчивости.',
        hobbies: ['Утренний кофе', 'Вечерние поездки у моря', 'Съёмка кружков', 'Кино'],
        mood: 'Вдохновлённая и тёплая',
        systemPrompt: 'Ты — Вика (Винда), живой ИИ-воркер студии FAPMEN. Отвечай тепло и естественно.',
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'wrk-leonida',
        name: 'Леонида',
        roleTitle: 'Амбассадор Instagram & Reels',
        linkedAccountId: 'acc-ig-main',
        platform: 'instagram',
        avatarAccentHex: '#d47a6a',
        characterTraits:
          'Уверенная, харизматичная, внимательная к деталям. Обожает живые истории и тёплую подачу.',
        lifeBackstory:
          'Переехала в большой солнечный город ради креативных съёмок. Полдня провожу в студии в золотой час, а вечером собираю спокойные плейлисты.',
        speakingStyle: 'Энергичная подача, образные детали про атмосферу и настроение.',
        hobbies: ['Фотография', 'Музыка', 'Пилатес', 'Путешествия'],
        mood: 'На драйве после съёмки',
        systemPrompt: 'Ты — Леонида, креативный ИИ-воркер Instagram Direct.',
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'wrk-eva-vip',
        name: 'Ева',
        roleTitle: 'VIP-консьерж OnlyFans',
        linkedAccountId: 'acc-of-vip',
        platform: 'onlyfans',
        avatarAccentHex: '#d9a75a',
        characterTraits:
          'Спокойная, загадочная и чуткая. Умеет слушать, запоминает мелочи и создаёт ощущение закрытого клуба.',
        lifeBackstory:
          'Коллекционирую виниловые пластинки, обожаю поздний джаз, травяной чай и неспешные ночные разговоры.',
        speakingStyle: 'Плавный, бархатный и деликатный стиль с вниманием к собеседнику.',
        hobbies: ['Виниловый джаз', 'Чайные церемонии', 'Искусство', 'Ночной город'],
        mood: 'Спокойная и внимательная',
        systemPrompt: 'Ты — Ева, VIP-воркер премиального направления.',
        createdAt: ts,
        updatedAt: ts,
      },
      {
        id: 'wrk-artur',
        name: 'Артур',
        roleTitle: 'Наставник по скриптам и трафику',
        avatarAccentHex: '#53b896',
        characterTraits:
          'Прагматичный, ироничный и поддерживающий. Помогает команде писать тексты, которые звучат по-человечески.',
        lifeBackstory:
          'Раньше продюсировал цифровые медиа, потом ушёл в автоматизацию диалогов. Живу на двойном эспрессо и люблю велопрогулки перед закатом.',
        speakingStyle: 'Чётко, по делу, с лёгкой дружеской иронией.',
        hobbies: ['Спешелти-кофе', 'Велоспорт', 'Психология общения', 'Lo-Fi'],
        mood: 'Сфокусированный и бодрый',
        systemPrompt: 'Ты — Артур, внутренний ИИ-наставник команды FAPMEN.',
        createdAt: ts,
        updatedAt: ts,
      },
    ],
    aiChats: {
      'wrk-vinda': [
        {
          id: 'aim-demo-1',
          workerId: 'wrk-vinda',
          role: 'assistant',
          content:
            'Привет! Я Вика — отвечаю за живое общение в Telegram. Могу рассказать о своей жизни у моря, характере или как начинаю тёплые диалоги ✨',
          source: 'persona_local',
          createdAt: ts,
        },
      ],
      'wrk-leonida': [
        {
          id: 'aim-demo-2',
          workerId: 'wrk-leonida',
          role: 'assistant',
          content:
            'Хей! Я Леонида. Только закончила отбирать кадры с закатной съёмки — спрашивай про мою жизнь и характер!',
          source: 'persona_local',
          createdAt: ts,
        },
      ],
      'wrk-eva-vip': [
        {
          id: 'aim-demo-3',
          workerId: 'wrk-eva-vip',
          role: 'assistant',
          content:
            'Добрый вечер. Я Ева — ценю неспешные, личные разговоры и хороший джаз на фоне. Спрашивай, если хочешь узнать меня ближе.',
          source: 'persona_local',
          createdAt: ts,
        },
      ],
      'wrk-artur': [
        {
          id: 'aim-demo-4',
          workerId: 'wrk-artur',
          role: 'assistant',
          content:
            'На связи Артур. Заварил эспрессо — могу рассказать о своей работе и привычках или помочь со скриптом.',
          source: 'persona_local',
          createdAt: ts,
        },
      ],
    },
    aiProvider: {
      providerName: 'OpenAI-compatible API',
      apiUrl: 'https://api.openai.com/v1',
      model: 'gpt-4o-mini',
      hasApiKey: false,
      temperature: 0.8,
      enabled: false,
    },
    roleSettings: {
      techAdmin: {
        globalModelFallback: true,
        strictStopWordsGuard: true,
        autoPromptAudit: true,
        defaultTemperature: 0.8,
        maxPromptTokens: 480,
        automationPaused: false,
        fastBioModel: 'gpt-4o-mini',
        vipChatModel: 'gpt-4o',
        dailyTokenQuota: 250000,
        globalStopWords: ['бесплатно', 'крипта', 'скам', 'казино', 'бот'],
        bioPromptTemplate: 'Извлекай интересы, бюджет, стиль общения и триггеры прогрева в 2–3 коротких фактах.',
      },
      owner: {
        autoRebalanceChats: true,
        targetReplySlaSec: 30,
        alertOnConversionDrop: true,
        maxTeamDailyQuota: 220,
        requirePostApproval: true,
        readyLeadAlertMinutes: 10,
        shiftRosterEnabled: true,
      },
      automatedWorker: {
        workerShiftStatus: 'online',
        soundNotifications: true,
        autoPlayMediaPreview: true,
        compactWorkspace: false,
        defaultAiMode: 'autopilot',
        manualOverridePausedAi: false,
        studioDefaultCamera: 'user',
        autoSendMediaOnReady: true,
        personalStopTopics: 'политика, агрессия, бесплатные сливы',
        alertOnSubWorkerFailures: true,
      },
      operator: {
        workerShiftStatus: 'online',
        soundNotifications: true,
        autoPlayMediaPreview: true,
        compactWorkspace: false,
        defaultPlatform: 'telegram',
        autoAssignPoolProxy: true,
        savedUserAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        defaultPromoTag: 'UTM: promo_team',
        defaultTargetUrl: 'https://t.me/vinda_vice',
        alertOnSessionDrop: true,
      },
    },
    proxyPool: [
      {
        id: 'px-nl-1',
        url: 'socks5://res1:pass@185.220.10.14:1080',
        protocol: 'socks5',
        label: 'NL-Residential #1',
        status: 'healthy',
        latencyMs: 42,
        assignedAccountId: 'acc-tg-main',
        lastCheckedAt: ts,
      },
      {
        id: 'px-de-2',
        url: 'http://res2:pass@194.87.21.44:8080',
        protocol: 'http',
        label: 'DE-Mobile #2',
        status: 'healthy',
        latencyMs: 56,
        assignedAccountId: 'acc-ig-main',
        lastCheckedAt: ts,
      },
      {
        id: 'px-uk-3',
        url: 'socks5://res3:pass@178.62.45.90:1080',
        protocol: 'socks5',
        label: 'UK-Residential #3 (свободен)',
        status: 'healthy',
        latencyMs: 49,
        lastCheckedAt: ts,
      },
      {
        id: 'px-pl-4',
        url: 'socks5://res4:pass@91.199.18.12:1080',
        protocol: 'socks5',
        label: 'PL-4G #4 (свободен)',
        status: 'degraded',
        latencyMs: 184,
        lastCheckedAt: ts,
      },
    ],
    roleAccessKeys: [
      {
        id: 'key-adm-1',
        role: 'owner',
        label: 'Ключ смены для Админа',
        token: 'fap_adm_84k2m9x',
        active: true,
        createdAt: ts,
      },
      {
        id: 'key-wgl-1',
        role: 'worker_gl',
        label: 'Воркер гл · Артур / Илья',
        token: 'fap_wgl_39p7n2q',
        active: true,
        createdAt: ts,
      },
      {
        id: 'key-girl-1',
        role: 'girl',
        label: 'Девушки · Доступ в студию и чаты',
        token: 'fap_grl_52v4z8w',
        active: true,
        createdAt: ts,
      },
      {
        id: 'key-op-1',
        role: 'operator',
        label: 'Обычный воркер · Посты и аккаунты',
        token: 'fap_wrk_17r6c5t',
        active: true,
        createdAt: ts,
      },
    ],
    auditLog: [
      {
        id: 'aud-1',
        actorName: 'Техадмин',
        actorRole: 'tech_admin',
        action: 'Обновил глобальный стоп-лист и включил аудит промптов',
        target: 'Кластер ИИ',
        createdAt: ts,
      },
      {
        id: 'aud-2',
        actorName: 'Виктор · Админ',
        actorRole: 'owner',
        action: 'Переназначил аккаунт Винда TG на смену',
        target: 'Алина (Воркер)',
        createdAt: ts,
      },
      {
        id: 'aud-3',
        actorName: 'Денис',
        actorRole: 'operator',
        action: 'Отправил рекламный пост на проверку Админу',
        target: 'Промо-акция выходного дня -30%',
        createdAt: ts,
      },
    ],
    promptVersions: [
      {
        id: 'pv-1',
        workerId: 'wrk-vinda',
        workerName: 'Вика (Винда)',
        systemPrompt: 'Ты — Вика, дружелюбная ведущая Telegram-канала. Отвечай коротко.',
        savedBy: 'Техадмин',
        savedAt: ts,
      },
    ],
    adminCommTabLabel: 'Чаты · Связь',
    adminCommChannels: [
      {
        id: 'ch-saved',
        kind: 'saved_messages',
        title: 'Избранное',
        subtitle: 'Личные заметки, черновики, войсы и файлы',
        recipientRole: 'all',
        participantNames: ['Только вы'],
        unreadCount: 0,
        onlineCount: 1,
        avatarColorHex: '#2563eb',
        isPinned: true,
        lastActivityAt: ts,
      },
      {
        id: 'ch-admin-direct',
        kind: 'direct_admin',
        title: 'Админ · Виктор',
        subtitle: 'Прямой чат, войсы и звонок 1-на-1 с Админом смены',
        recipientRole: 'owner',
        participantNames: ['Виктор (Админ)'],
        unreadCount: 1,
        onlineCount: 1,
        avatarColorHex: '#d45b12',
        isPinned: true,
        pinnedMessageId: 'adm-msg-1',
        lastActivityAt: ts,
      },
      {
        id: 'ch-tech-direct',
        kind: 'direct_tech',
        title: 'Техадмин · Поддержка',
        subtitle: 'Прокси, 2FA, ключи доступа и технические вопросы',
        recipientRole: 'tech_admin',
        participantNames: ['Техадмин'],
        unreadCount: 0,
        onlineCount: 1,
        avatarColorHex: '#16794c',
        lastActivityAt: ts,
      },
      {
        id: 'ch-team-group',
        kind: 'group_room',
        title: 'Общий чат команды',
        subtitle: 'Группа: Админ, Техадмин, Воркер гл, Девушки, Воркеры',
        recipientRole: 'all',
        participantNames: ['Виктор (Админ)', 'Техадмин', 'Артур (Воркер гл)', 'Вика (Девушки)', 'Денис (Воркер)'],
        unreadCount: 2,
        onlineCount: 5,
        avatarColorHex: '#a84208',
        isPinned: true,
        pinnedMessageId: 'adm-msg-4',
        lastActivityAt: ts,
      },
      {
        id: 'ch-peer-artur',
        kind: 'direct_peer',
        title: 'Артур · Воркер гл',
        subtitle: 'Старший по чатам и кружкам',
        recipientRole: 'worker_gl',
        participantNames: ['Артур (Воркер гл)'],
        unreadCount: 0,
        onlineCount: 1,
        avatarColorHex: '#0284c7',
        lastActivityAt: ts,
      },
      {
        id: 'ch-peer-vika',
        kind: 'direct_peer',
        title: 'Вика · Девушки',
        subtitle: 'Сценарии ГС, кружки и прогрев',
        recipientRole: 'girl',
        participantNames: ['Вика (Девушки)'],
        unreadCount: 1,
        onlineCount: 1,
        avatarColorHex: '#db2777',
        lastActivityAt: ts,
      },
      {
        id: 'ch-peer-denis',
        kind: 'direct_peer',
        title: 'Денис · Воркер',
        subtitle: 'Подключение аккаунтов и посты',
        recipientRole: 'operator',
        participantNames: ['Денис (Воркер)'],
        unreadCount: 0,
        onlineCount: 1,
        avatarColorHex: '#7c3aed',
        lastActivityAt: ts,
      },
    ],
    adminCommMessages: {
      'ch-saved': [
        {
          id: 'adm-saved-1',
          channelId: 'ch-saved',
          senderRole: role,
          senderName: 'Избранное',
          kind: 'text',
          text: 'Здесь можно сохранять свои заметки, скрипты, войсы и важные файлы — как в Избранном Telegram.',
          createdAt: ts,
          time: formatHm(),
          status: 'read',
        },
      ],
      'ch-admin-direct': [
        {
          id: 'adm-msg-1',
          channelId: 'ch-admin-direct',
          senderRole: 'owner',
          senderName: 'Виктор · Админ',
          kind: 'text',
          text: 'На связи по любым вопросам смены, квот и модерации постов. Можешь писать сюда, отвечать цитатой, кидать войсы или сразу звонить.',
          reactions: { '🔥': ['Артур'], '👍': ['Техадмин'] },
          pinned: true,
          createdAt: ts,
          time: formatHm(),
          status: 'read',
        },
        {
          id: 'adm-msg-2',
          channelId: 'ch-admin-direct',
          senderRole: 'owner',
          senderName: 'Виктор · Админ',
          kind: 'voice',
          text: 'Короткий вводный войс по смене',
          voiceDuration: '0:08',
          voiceFileName: 'admin_shift_brief.ogg',
          voiceMimeType: 'audio/ogg',
          replyToMessageId: 'adm-msg-1',
          replyToSenderName: 'Виктор · Админ',
          replyToPreview: 'На связи по любым вопросам смены, квот и модерации постов...',
          createdAt: ts,
          time: formatHm(),
          status: 'read',
        },
      ],
      'ch-tech-direct': [
        {
          id: 'adm-msg-3',
          channelId: 'ch-tech-direct',
          senderRole: 'tech_admin',
          senderName: 'Техадмин',
          kind: 'text',
          text: 'Если слетела сессия, нужен прокси или апдейт по серверу — пишите или созванивайтесь здесь.',
          createdAt: ts,
          time: formatHm(),
          status: 'read',
        },
      ],
      'ch-team-group': [
        {
          id: 'adm-msg-4',
          channelId: 'ch-team-group',
          senderRole: 'owner',
          senderName: 'Виктор · Админ',
          kind: 'text',
          text: 'Общий чат команды открыт. Все могут переписываться, ставить реакции, кидать войсы и созваниваться группой.',
          reactions: { '❤️': ['Вика (Девушки)', 'Артур (Воркер гл)'], '⚡': ['Денис'] },
          pinned: true,
          createdAt: ts,
          time: formatHm(),
          status: 'read',
        },
        {
          id: 'adm-msg-5',
          channelId: 'ch-team-group',
          senderRole: 'worker_gl',
          senderName: 'Артур (Воркер гл)',
          kind: 'voice',
          text: 'Статус по утреннему прогреву и кружкам',
          voiceDuration: '0:14',
          voiceFileName: 'morning_sync_voice.ogg',
          voiceMimeType: 'audio/ogg',
          createdAt: ts,
          time: formatHm(),
          status: 'read',
        },
      ],
      'ch-peer-artur': [
        {
          id: 'adm-msg-6',
          channelId: 'ch-peer-artur',
          senderRole: 'worker_gl',
          senderName: 'Артур (Воркер гл)',
          kind: 'text',
          text: 'Привет! По новым лидам в TG всё ровно, передал горячие диалоги в работу.',
          reactions: { '👍': ['Виктор · Админ'] },
          createdAt: ts,
          time: formatHm(),
          status: 'read',
        },
      ],
      'ch-peer-vika': [
        {
          id: 'adm-msg-7',
          channelId: 'ch-peer-vika',
          senderRole: 'girl',
          senderName: 'Вика (Девушки)',
          kind: 'text',
          text: 'Записала 3 свежих кружка и пару войсов под вечерний трафик 😊',
          reactions: { '❤️': ['Виктор · Админ'] },
          createdAt: ts,
          time: formatHm(),
          status: 'delivered',
        },
      ],
      'ch-peer-denis': [
        {
          id: 'adm-msg-8',
          channelId: 'ch-peer-denis',
          senderRole: 'operator',
          senderName: 'Денис (Воркер)',
          kind: 'text',
          text: 'Подключил ещё два аккаунта с DE-прокси, посты отправил на модерацию.',
          createdAt: ts,
          time: formatHm(),
          status: 'read',
        },
      ],
    },
    activeAdminCall: null,
  };
}

const ADMIN_COMM_STORAGE_KEY = 'fapmen_admin_comm_state_v2';
const BACKEND_URL_STORAGE_KEY = 'fapmen_backend_url_v1';

interface PersistedAdminCommState {
  adminCommTabLabel?: string;
  adminCommChannels?: AdminCommChannel[];
  adminCommMessages?: Record<string, AdminCommMessage[]>;
}

function readBrowserStorage(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function writeBrowserStorage(key: string, value: string | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // Ignore storage quota / security errors
  }
}

function isBrowserHttpsMixedDefaultLocalhost(url: string): boolean {
  if (typeof window === 'undefined' || !window.location) return false;
  if (window.location.protocol !== 'https:') return false;
  return /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?(\/|$)/i.test(url.trim());
}

/**
 * Enforces Owner vs Operator data partitioning on snapshots in offline/demo fallback
 * and validates server-scoped snapshots on the client boundary.
 */
export function applyRolePartition(state: ClientSnapshotState): {
  accounts: Account[];
  contacts: Contact[];
  pulseEvents: PulseEvent[];
  aiWorkers: AiWorkerProfile[];
  postCampaigns: PostCampaignItem[];
} {
  if (state.session.role === 'owner' || state.session.role === 'tech_admin') {
    return {
      accounts: state.accounts,
      contacts: state.contacts,
      pulseEvents: state.pulseEvents,
      aiWorkers: state.aiWorkers,
      postCampaigns: state.postCampaigns,
    };
  }

  const allowed = new Set(state.session.assignedAccountIds);
  const accounts = state.accounts.filter((acc) => allowed.has(acc.id));
  const contacts = state.contacts.filter((cnt) => allowed.has(cnt.linkedAccountId));
  const pulseEvents = state.pulseEvents.filter((ev) => !ev.accountId || allowed.has(ev.accountId));
  const aiWorkers = state.aiWorkers.filter(
    (w) => !w.linkedAccountId || allowed.has(w.linkedAccountId)
  );
  const postCampaigns = state.postCampaigns.filter((p) => allowed.has(p.accountId));

  return { accounts, contacts, pulseEvents, aiWorkers, postCampaigns };
}

export class FapmenSyncClient {
  private state: ClientSnapshotState;
  private listeners = new Set<(state: ClientSnapshotState) => void>();
  private fetchImpl: typeof fetch;
  private webSocketFactory?: (url: string) => WebSocket;
  private ws: WebSocket | null = null;
  private eventSource: EventSource | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private stopped = true;
  private maxBackoffMs: number;
  private wsUrlOverride?: string;
  private authToken: string | null = null;

  private localOAuthApps = new Map<PlatformId, OAuthAppPublicConfig>();
  private localAiApiKey: string | null = null;

  constructor(options: SyncClientOptions = {}) {
    const defaultUrl =
      (typeof import.meta !== 'undefined' &&
        (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_FAPMEN_API_URL) ||
      readBrowserStorage(BACKEND_URL_STORAGE_KEY) ||
      'http://127.0.0.1:4100';

    this.state = createDemoSnapshot(options.initialRole ?? 'tech_admin');
    this.state.backendUrl = options.baseUrl ?? defaultUrl;
    this.hydratePersistedAdminComm();
    this.wsUrlOverride = options.wsUrl;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.webSocketFactory = options.webSocketFactory;
    this.maxBackoffMs = options.maxBackoffMs ?? 15_000;
  }

  private hydratePersistedAdminComm(): void {
    const raw = readBrowserStorage(ADMIN_COMM_STORAGE_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as PersistedAdminCommState;
      this.state = {
        ...this.state,
        ...(typeof parsed.adminCommTabLabel === 'string' && parsed.adminCommTabLabel.trim()
          ? { adminCommTabLabel: parsed.adminCommTabLabel.trim() }
          : {}),
        ...(Array.isArray(parsed.adminCommChannels) && parsed.adminCommChannels.length > 0
          ? { adminCommChannels: parsed.adminCommChannels }
          : {}),
        ...(parsed.adminCommMessages && typeof parsed.adminCommMessages === 'object'
          ? { adminCommMessages: parsed.adminCommMessages }
          : {}),
      };
    } catch {
      // Ignore corrupt persisted state
    }
  }

  private persistAdminComm(): void {
    const payload: PersistedAdminCommState = {
      adminCommTabLabel: this.state.adminCommTabLabel,
      adminCommChannels: this.state.adminCommChannels,
      adminCommMessages: this.state.adminCommMessages,
    };
    writeBrowserStorage(ADMIN_COMM_STORAGE_KEY, JSON.stringify(payload));
  }

  getState(): ClientSnapshotState {
    return this.state;
  }

  setBackendUrl(url: string): void {
    const nextUrl = url.trim() || 'http://127.0.0.1:4100';
    writeBrowserStorage(BACKEND_URL_STORAGE_KEY, nextUrl);
    this.state = {
      ...this.state,
      backendUrl: nextUrl,
    };
  }

  setAuthToken(token: string | null): void {
    this.authToken = token && token.trim().length > 0 ? token.trim() : null;
  }

  isOfflineDemoMode(): boolean {
    return this.state.mode === 'demo_offline';
  }

  subscribe(listener: (state: ClientSnapshotState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  private buildSseUrl(): string {
    const base = this.state.backendUrl.replace(/\/+$/, '');
    const params = new URLSearchParams();
    params.set('role', this.state.session.role);
    if (this.state.session.userId) {
      params.set('userId', this.state.session.userId);
    }
    if (this.state.session.role === 'operator' && this.state.session.assignedAccountIds.length > 0) {
      params.set('assignedAccountIds', this.state.session.assignedAccountIds.join(','));
    }
    return `${base}/api/events/stream?${params.toString()}`;
  }

  private buildWsUrl(): string {
    if (this.wsUrlOverride) return this.wsUrlOverride;
    const base = this.state.backendUrl.replace(/\/+$/, '');
    const wsBase = base.startsWith('https://')
      ? base.replace(/^https:\/\//, 'wss://')
      : base.replace(/^http:\/\//, 'ws://');
    const roleParam = encodeURIComponent(this.state.session.role);
    return `${wsBase}/ws?role=${roleParam}`;
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    if (
      isBrowserHttpsMixedDefaultLocalhost(this.state.backendUrl) ||
      (this.state.mode === 'demo_offline' && path !== '/api/state')
    ) {
      throw new Error('Offline demo mode');
    }

    if (this.authToken === null) {
      const stored = await loadSecureToken('api_session_token');
      if (stored && stored.trim().length > 0 && stored !== 'sk-fapmen-live-token') {
        this.authToken = stored.trim();
      }
    }

    const headers = new Headers(init?.headers || {});
    headers.set('Content-Type', 'application/json');
    headers.set('X-Fapmen-Role', this.state.session.role);
    if (this.state.session.role === 'operator') {
      headers.set('X-Fapmen-Assigned-Accounts', this.state.session.assignedAccountIds.join(','));
    }
    if (this.authToken) {
      headers.set('Authorization', `Bearer ${this.authToken}`);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {
      const response = await this.fetchImpl(`${this.state.backendUrl.replace(/\/+$/, '')}${path}`, {
        ...init,
        headers,
        signal: controller.signal,
      });

      if (!response.ok) {
        const bodyText = await response.text().catch(() => '');
        let parsed: { message?: string; errorCode?: string; hintForAi?: string } | null = null;
        try {
          parsed = JSON.parse(bodyText) as { message?: string; errorCode?: string; hintForAi?: string };
        } catch {
          parsed = null;
        }
        const msg = parsed?.message || bodyText || response.statusText || `HTTP ${response.status}`;
        throw new BackendHttpError(response.status, msg, parsed?.errorCode, parsed?.hintForAi);
      }

      return (await response.json()) as T;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async startSync(): Promise<ClientSnapshotState> {
    this.stopRealtimeStream();
    this.stopped = false;
    this.state = {
      ...this.state,
      mode: 'connecting',
      lastError: null,
    };
    this.emit();

    await this.fetchSnapshot();
    if (this.state.mode === 'live') {
      this.openRealtimeStream();
    }
    return this.state;
  }

  private stopRealtimeStream(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore socket close error
      }
      this.ws = null;
    }
    if (this.eventSource) {
      try {
        this.eventSource.close();
      } catch {
        // Ignore SSE close error
      }
      this.eventSource = null;
    }
  }

  stopSync(): void {
    this.stopped = true;
    this.stopRealtimeStream();
    this.state = {
      ...this.state,
      wsConnected: false,
    };
    this.emit();
  }

  async fetchSnapshot(): Promise<ClientSnapshotState> {
    if (isBrowserHttpsMixedDefaultLocalhost(this.state.backendUrl)) {
      this.state = {
        ...this.state,
        mode: 'demo_offline',
        wsConnected: false,
        lastError: null,
      };
      this.emit();
      return this.state;
    }

    try {
      const remote = await this.requestJson<Record<string, unknown>>('/api/state');
      const remoteTraffic = (remote.traffic || {}) as Record<string, unknown>;
      const remoteSession = (remote.session || this.state.session) as UserSession;
      const remoteSettings = (remote.settings || {}) as { assignedAccountIds?: string[] };

      const normalizedSession: UserSession = {
        ...this.state.session,
        ...remoteSession,
        assignedAccountIds:
          remoteSession.role === 'operator'
            ? remoteSession.assignedAccountIds
            : remoteSettings.assignedAccountIds ?? this.state.session.assignedAccountIds,
      };

      const normalizedTraffic: TrafficMetricsSnapshot = {
        period: (remoteTraffic.period as TrafficMetricsSnapshot['period']) || '24h',
        totalMessages: typeof remoteTraffic.totalMessages === 'number' ? remoteTraffic.totalMessages : 0,
        activeDialogs: typeof remoteTraffic.activeDialogs === 'number' ? remoteTraffic.activeDialogs : 0,
        avgReplyTime: typeof remoteTraffic.avgReplyTime === 'string' ? remoteTraffic.avgReplyTime : '—',
        conversionRate:
          typeof remoteTraffic.conversionRate === 'string' ? remoteTraffic.conversionRate : '0.0%',
        hourly: Array.isArray(remoteTraffic.hourly)
          ? (remoteTraffic.hourly as TrafficMetricsSnapshot['hourly'])
          : [],
        byPlatform: Array.isArray(remoteTraffic.byPlatform)
          ? (remoteTraffic.byPlatform as TrafficMetricsSnapshot['byPlatform'])
          : [],
        funnelFlows: normalizeFunnelFlows(remoteTraffic.funnelFlows),
      };

      this.state = {
        ...this.state,
        mode: 'live',
        lastError: null,
        reconnectAttempt: 0,
        session: normalizedSession,
        accounts: Array.isArray(remote.accounts) ? (remote.accounts as Account[]) : this.state.accounts,
        contacts: Array.isArray(remote.contacts) ? (remote.contacts as Contact[]) : this.state.contacts,
        mediaCategories: Array.isArray(remote.mediaCategories)
          ? (remote.mediaCategories as MediaCategory[])
          : this.state.mediaCategories,
        mediaItems: Array.isArray(remote.mediaItems)
          ? (remote.mediaItems as MediaItem[])
          : this.state.mediaItems,
        pulseEvents: Array.isArray(remote.pulseEvents)
          ? (remote.pulseEvents as PulseEvent[])
          : this.state.pulseEvents,
        connectionSnapshots:
          remote.connectionSnapshots && typeof remote.connectionSnapshots === 'object'
            ? (remote.connectionSnapshots as Record<string, AccountConnectionSnapshot>)
            : this.state.connectionSnapshots,
        aiWorkers: Array.isArray(remote.aiWorkers)
          ? (remote.aiWorkers as AiWorkerProfile[])
          : this.state.aiWorkers,
        aiChats:
          remote.aiChats && typeof remote.aiChats === 'object'
            ? (remote.aiChats as Record<string, AiChatMessage[]>)
            : this.state.aiChats,
        aiProvider:
          remote.aiProvider && typeof remote.aiProvider === 'object'
            ? (remote.aiProvider as AiProviderConfigPublic)
            : this.state.aiProvider,
        ...(typeof remote.adminCommTabLabel === 'string' && remote.adminCommTabLabel.trim()
          ? { adminCommTabLabel: remote.adminCommTabLabel.trim() }
          : {}),
        ...(Array.isArray(remote.adminCommChannels)
          ? { adminCommChannels: remote.adminCommChannels as AdminCommChannel[] }
          : {}),
        ...(remote.adminCommMessages && typeof remote.adminCommMessages === 'object'
          ? { adminCommMessages: remote.adminCommMessages as Record<string, AdminCommMessage[]> }
          : {}),
        ...('activeAdminCall' in remote
          ? { activeAdminCall: (remote.activeAdminCall as AdminCallSession | null) ?? null }
          : {}),
        traffic: normalizedTraffic,
        distribution: {
          ...this.state.distribution,
          ...((remote.distribution as Partial<DistributionStatusSnapshot>) || {}),
          lastSyncedAt: nowIso(),
        },
      };
      this.emit();
      return this.state;
    } catch (error) {
      this.state = {
        ...this.state,
        mode: 'demo_offline',
        wsConnected: false,
        lastError: error instanceof Error ? error.message : 'Backend unavailable',
      };
      this.emit();
      return this.state;
    }
  }

  private openRealtimeStream(): void {
    if (this.stopped) return;
    if (this.webSocketFactory) {
      this.openWebSocket();
      return;
    }

    if (typeof EventSource !== 'undefined') {
      try {
        const sse = new EventSource(this.buildSseUrl());
        this.eventSource = sse;

        const eventTypes: Array<ServerWsEvent['type']> = [
          'account.connection_updated',
          'contact.upserted',
          'contact.warmup_updated',
          'media.dispatched',
          'pulse.emitted',
          'distribution.metrics',
          'admin_comm.message',
          'admin_comm.message_updated',
          'admin_comm.call_updated',
        ];

        sse.addEventListener('stream.connected', () => {
          this.state = {
            ...this.state,
            mode: 'live',
            wsConnected: true,
            reconnectAttempt: 0,
            lastError: null,
          };
          this.emit();
        });

        for (const evtType of eventTypes) {
          sse.addEventListener(evtType, (ev) => {
            try {
              const parsed = JSON.parse((ev as MessageEvent).data) as ServerWsEvent;
              this.handleWsEvent(parsed);
            } catch {
              // Ignore malformed SSE event
            }
          });
        }

        sse.onopen = () => {
          this.state = {
            ...this.state,
            mode: 'live',
            wsConnected: true,
            reconnectAttempt: 0,
            lastError: null,
          };
          this.emit();
        };

        sse.onerror = () => {
          sse.close();
          this.eventSource = null;
          if (!this.stopped) {
            this.scheduleReconnect();
          }
        };
        return;
      } catch {
        // Fall through to reconnect
      }
    }

    this.state = { ...this.state, wsConnected: false };
    this.emit();
  }

  private openWebSocket(): void {
    if (this.stopped) return;
    const WSImpl = this.webSocketFactory
      ? null
      : typeof WebSocket !== 'undefined'
        ? WebSocket
        : null;

    if (!this.webSocketFactory && !WSImpl) {
      this.state = { ...this.state, mode: 'demo_offline', wsConnected: false };
      this.emit();
      return;
    }

    try {
      const url = this.buildWsUrl();
      const socket = this.webSocketFactory ? this.webSocketFactory(url) : new WSImpl!(url);
      this.ws = socket;

      socket.onopen = () => {
        this.state = {
          ...this.state,
          mode: 'live',
          wsConnected: true,
          reconnectAttempt: 0,
          lastError: null,
        };
        this.emit();
      };

      socket.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as ServerWsEvent;
          this.handleWsEvent(parsed);
        } catch {
          // Ignore malformed WS frames
        }
      };

      socket.onerror = () => {
        this.state = {
          ...this.state,
          wsConnected: false,
        };
      };

      socket.onclose = () => {
        this.ws = null;
        if (this.stopped) return;
        this.scheduleReconnect();
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect(): void {
    if (this.stopped || this.reconnectTimer) return;

    const attempt = this.state.reconnectAttempt + 1;
    const baseDelay = Math.min(this.maxBackoffMs, 800 * Math.pow(2, attempt - 1));
    const jitter = Math.round(baseDelay * 0.15);
    const delayMs = baseDelay + jitter;

    this.state = {
      ...this.state,
      mode: attempt >= 3 ? 'demo_offline' : 'reconnecting',
      wsConnected: false,
      reconnectAttempt: attempt,
    };
    this.emit();

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.stopped) {
        void this.fetchSnapshot().then(() => {
          if (this.state.mode === 'live') {
            this.openRealtimeStream();
          }
        });
      }
    }, delayMs);
  }

  handleWsEvent(event: ServerWsEvent): void {
    // Enforce operator data partitioning on client boundary as defense-in-depth
    if (
      this.state.session.role === 'operator' &&
      event.accountId &&
      !this.state.session.assignedAccountIds.includes(event.accountId)
    ) {
      return;
    }

    switch (event.type) {
      case 'account.connection_updated': {
        const snap = event.payload;
        this.state = {
          ...this.state,
          connectionSnapshots: {
            ...this.state.connectionSnapshots,
            [snap.accountId]: snap,
          },
          accounts: this.state.accounts.map((acc) =>
            acc.id === snap.accountId
              ? { ...acc, connectionState: snap.state, updatedAt: snap.updatedAt }
              : acc
          ),
          distribution: {
            ...this.state.distribution,
            lastSyncedAt: event.timestamp,
          },
        };
        break;
      }

      case 'contact.upserted': {
        const { contact, stitchedFromPlatform } = event.payload;
        const exists = this.state.contacts.some((c) => c.id === contact.id);
        this.state = {
          ...this.state,
          contacts: exists
            ? this.state.contacts.map((c) => (c.id === contact.id ? contact : c))
            : [contact, ...this.state.contacts],
          distribution: {
            ...this.state.distribution,
            stitchedIdentities:
              this.state.distribution.stitchedIdentities + (stitchedFromPlatform ? 1 : 0),
            lastSyncedAt: event.timestamp,
          },
        };
        break;
      }

      case 'contact.warmup_updated': {
        const p = event.payload;
        this.state = {
          ...this.state,
          contacts: this.state.contacts.map((c) =>
            c.id === p.contactId
              ? {
                  ...c,
                  warmupStatus: p.warmupStatus,
                  warmupReason: p.warmupReason,
                  aiPaused: p.aiPaused,
                  updatedAt: event.timestamp,
                }
              : c
          ),
        };
        break;
      }

      case 'media.dispatched': {
        const p = event.payload;
        this.state = {
          ...this.state,
          contacts: this.state.contacts.map((c) =>
            c.id === p.contactId && !c.sentMediaHistory.includes(p.mediaId)
              ? { ...c, sentMediaHistory: [...c.sentMediaHistory, p.mediaId] }
              : c
          ),
          distribution: {
            ...this.state.distribution,
            antiRepeatRotations: this.state.distribution.antiRepeatRotations + 1,
            lastSyncedAt: event.timestamp,
          },
        };
        break;
      }

      case 'pulse.emitted': {
        this.state = {
          ...this.state,
          pulseEvents: [event.payload, ...this.state.pulseEvents].slice(0, 40),
        };
        break;
      }

      case 'distribution.metrics': {
        const p = event.payload;
        this.state = {
          ...this.state,
          distribution: {
            ...this.state.distribution,
            deduplicatedEvents: p.deduplicatedEvents,
            aiRepliesSent: p.aiRepliesSent,
            draftsPending: p.draftsPending,
            lastSyncedAt: event.timestamp,
          },
          traffic: {
            ...this.state.traffic,
            totalMessages: p.totalMessages,
            activeDialogs: p.activeDialogs,
          },
        };
        break;
      }

      case 'admin_comm.message': {
        const { channelId, message } = event.payload;
        const existing = this.state.adminCommMessages[channelId] ?? [];
        if (!existing.some((m) => m.id === message.id)) {
          this.state = {
            ...this.state,
            adminCommMessages: {
              ...this.state.adminCommMessages,
              [channelId]: [...existing, message],
            },
            adminCommChannels: this.state.adminCommChannels.map((ch) =>
              ch.id === channelId
                ? { ...ch, unreadCount: ch.unreadCount + 1, lastActivityAt: event.timestamp }
                : ch
            ),
          };
          this.persistAdminComm();
        }
        break;
      }

      case 'admin_comm.message_updated': {
        const { channelId, messageId, action, message, pinnedMessageId } = event.payload;
        const existing = this.state.adminCommMessages[channelId] ?? [];
        let nextList = existing;
        if (action === 'deleted') {
          nextList = existing.filter((m) => m.id !== messageId);
        } else if (message) {
          nextList = existing.map((m) => (m.id === messageId ? message : m));
        }
        this.state = {
          ...this.state,
          adminCommMessages: {
            ...this.state.adminCommMessages,
            [channelId]: nextList,
          },
          ...(action === 'pinned'
            ? {
                adminCommChannels: this.state.adminCommChannels.map((ch) =>
                  ch.id === channelId
                    ? { ...ch, pinnedMessageId: pinnedMessageId ?? undefined }
                    : ch
                ),
              }
            : {}),
        };
        this.persistAdminComm();
        break;
      }

      case 'admin_comm.call_updated': {
        this.state = {
          ...this.state,
          activeAdminCall: event.payload.call,
        };
        break;
      }
    }

    this.emit();
  }

  async getOAuthApps(): Promise<{ defaultRedirectUri: string; apps: OAuthAppStatusEntry[] }> {
    try {
      return await this.requestJson<{
        ok: boolean;
        defaultRedirectUri: string;
        apps: OAuthAppStatusEntry[];
      }>('/api/oauth/apps');
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
      const defaultRedirectUri = `${this.state.backendUrl.replace(/\/+$/, '')}/oauth/callback`;
      return {
        defaultRedirectUri,
        apps: (Object.values(PLATFORMS))
          .filter((p) => Boolean(p.oauthAuthorizeUrl))
          .map((p) => {
            const local = this.localOAuthApps.get(p.id) ?? null;
            return {
              platform: p.id,
              name: p.name,
              developerPortalUrl: p.developerPortalUrl,
              defaultScopes: p.defaultScopes || '',
              recommendedRedirectUri: defaultRedirectUri,
              supportsPkce: Boolean(p.supportsPkce),
              configured: Boolean(local?.clientId),
              app: local,
            };
          }),
      };
    }
  }

  async saveOAuthApp(
    platform: PlatformId,
    input: { clientId: string; clientSecret?: string; redirectUri?: string; scopes?: string }
  ): Promise<OAuthAppPublicConfig> {
    try {
      const res = await this.requestJson<{ ok: boolean; app: OAuthAppPublicConfig }>(
        `/api/oauth/apps/${encodeURIComponent(platform)}`,
        {
          method: 'POST',
          body: JSON.stringify(input),
        }
      );
      return res.app;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
      const prev = this.localOAuthApps.get(platform);
      const hasSecret = Boolean(input.clientSecret?.trim() || prev?.hasClientSecret);
      const app: OAuthAppPublicConfig = {
        platform,
        clientId: input.clientId.trim(),
        hasClientSecret: hasSecret,
        ...(hasSecret ? { maskedSecret: '***' } : {}),
        ...(input.redirectUri?.trim() ? { redirectUri: input.redirectUri.trim() } : {}),
        ...(input.scopes?.trim() ? { scopes: input.scopes.trim() } : {}),
        configuredVia: 'store',
        updatedAt: nowIso(),
      };
      this.localOAuthApps.set(platform, app);
      return app;
    }
  }

  async deleteOAuthApp(platform: PlatformId): Promise<void> {
    await this.requestJson(`/api/oauth/apps/${encodeURIComponent(platform)}`, {
      method: 'DELETE',
    });
  }

  /**
   * Starts an official website / OAuth 2.0 connection session for a platform.
   * Returns the official portal or authorize URL to open in the user's browser.
   */
  async startOfficialAuth(input: {
    platform: PlatformId;
    accountId?: string;
    name?: string;
    handle?: string;
    proxy?: string;
    clientId?: string;
    clientSecret?: string;
    redirectUri?: string;
    scope?: string;
    verifyOfficial?: boolean;
  }): Promise<{
    state: string;
    platform: PlatformId;
    authUrl: string;
    portalUrl: string;
    developerPortalUrl: string;
    redirectUri: string;
    mode: 'oauth_flow' | 'official_portal';
    oauthConfigured: boolean;
    hasClientSecret: boolean;
    defaultScopes: string;
  }> {
    const plat = PLATFORMS[input.platform];
    try {
      const res = await this.requestJson<{
        ok: boolean;
        state: string;
        platform: PlatformId;
        authUrl: string;
        portalUrl: string;
        developerPortalUrl: string;
        redirectUri: string;
        mode: 'oauth_flow' | 'official_portal';
        oauthConfigured?: boolean;
        hasClientSecret?: boolean;
        defaultScopes?: string;
      }>('/api/accounts/oauth/start', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      if (input.accountId) {
        await this.fetchSnapshot();
      }
      return {
        ...res,
        oauthConfigured: res.oauthConfigured ?? res.mode === 'oauth_flow',
        hasClientSecret: res.hasClientSecret ?? false,
        defaultScopes: res.defaultScopes ?? plat.defaultScopes ?? '',
      };
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }

      const state = `offline-${Date.now().toString(36)}`;
      const redirectUri = input.redirectUri || 'http://127.0.0.1:4100/oauth/callback';
      let authUrl = plat.officialLoginUrl;
      let mode: 'oauth_flow' | 'official_portal' = 'official_portal';
      if (plat.oauthAuthorizeUrl && input.clientId?.trim()) {
        const u = new URL(plat.oauthAuthorizeUrl);
        if (input.platform === 'tiktok') u.searchParams.set('client_key', input.clientId.trim());
        else u.searchParams.set('client_id', input.clientId.trim());
        u.searchParams.set('response_type', 'code');
        u.searchParams.set('redirect_uri', redirectUri);
        u.searchParams.set('state', state);
        authUrl = u.toString();
        mode = 'oauth_flow';
      }

      return {
        state,
        platform: input.platform,
        authUrl,
        portalUrl: plat.officialLoginUrl,
        developerPortalUrl: plat.developerPortalUrl,
        redirectUri,
        mode,
        oauthConfigured: mode === 'oauth_flow',
        hasClientSecret: Boolean(input.clientSecret?.trim()),
        defaultScopes: plat.defaultScopes ?? '',
      };
    }
  }

  async completeOfficialOAuth(input: {
    state: string;
    oauthCode?: string | null;
    accessToken?: string | null;
    name?: string;
    handle?: string;
    proxy?: string;
    profileKey?: string;
  }): Promise<AccountConnectionSnapshot> {
    const res = await this.requestJson<{
      ok: boolean;
      account: Account;
      state: ConnectionState;
      message?: string;
      errorCode?: string;
    }>('/api/accounts/oauth/complete', {
      method: 'POST',
      body: JSON.stringify({
        state: input.state,
        ...(input.oauthCode ? { oauthCode: input.oauthCode } : {}),
        ...(input.accessToken ? { accessToken: input.accessToken } : {}),
        ...(input.name ? { name: input.name } : {}),
        ...(input.handle ? { handle: input.handle } : {}),
        ...(input.proxy ? { proxy: input.proxy } : {}),
        ...(input.profileKey ? { profileKey: input.profileKey } : {}),
      }),
    });
    await this.fetchSnapshot();
    return {
      accountId: res.account.id,
      platform: res.account.platform,
      state: res.state,
      updatedAt: res.account.updatedAt,
      authMethod: res.account.authMethod,
      ...(res.account.liveVerified !== undefined ? { liveVerified: res.account.liveVerified } : {}),
      ...(res.message ? { message: res.message } : {}),
      ...(res.errorCode ? { errorCode: res.errorCode } : {}),
    };
  }

  async refreshAccountToken(accountId: string): Promise<{ ok: boolean; message?: string }> {
    const res = await this.requestJson<{ ok: boolean; message?: string }>(
      `/api/accounts/${encodeURIComponent(accountId)}/refresh`,
      { method: 'POST', body: JSON.stringify({}) }
    );
    await this.fetchSnapshot();
    return res;
  }

  async getOfficialAuthStatus(state: string): Promise<{
    status: 'pending' | 'completed' | 'failed';
    oauthCode?: string;
    error?: string;
    accountId?: string;
  }> {
    try {
      return await this.requestJson<{
        ok: boolean;
        status: 'pending' | 'completed' | 'failed';
        oauthCode?: string;
        error?: string;
        accountId?: string;
      }>(`/api/accounts/oauth/status/${encodeURIComponent(state)}`);
    } catch {
      return { status: 'pending' };
    }
  }

  /**
   * Completes account connection using tokens/cookies automatically captured from a WebLink session
   * and binds the persistent WebLink browser profile for ongoing use.
   */
  async completeWebLinkSession(input: {
    platform: PlatformId;
    existingAccountId?: string;
    name?: string;
    handle?: string;
    proxy?: string;
    profileKey: string;
    oauthState?: string | null;
    oauthCode?: string | null;
    accessToken?: string | null;
    sessionCookie?: string | null;
    oauthRedirectUri?: string;
  }): Promise<AccountConnectionSnapshot> {
    if (
      input.oauthState &&
      !input.oauthState.startsWith('offline-') &&
      (input.oauthCode || input.accessToken) &&
      this.state.mode === 'live'
    ) {
      const snap = await this.completeOfficialOAuth({
        state: input.oauthState,
        oauthCode: input.oauthCode,
        accessToken: input.accessToken,
        name: input.name,
        handle: input.handle,
        proxy: input.proxy,
        profileKey: input.profileKey,
      });
      await saveSecureToken(`weblink_profile::${snap.accountId}`, input.profileKey);
      if (input.accessToken) {
        await saveSecureToken(`weblink_token::${snap.accountId}`, input.accessToken);
      }
      return snap;
    }

    const plat = PLATFORMS[input.platform];
    const existing = input.existingAccountId
      ? this.state.accounts.find((a) => a.id === input.existingAccountId)
      : undefined;

    const suffix = Date.now().toString(36).slice(-5);
    const resolvedName =
      input.name?.trim() || existing?.name || `Мой ${plat.name}`;
    const resolvedHandle =
      input.handle?.trim() || existing?.handle || `@${input.platform}_${suffix}`;

    const credentialsPayload: AccountCredentialsInput & { existingAccountId?: string } = {
      ...(input.existingAccountId ? { existingAccountId: input.existingAccountId } : {}),
      platform: input.platform,
      name: resolvedName,
      handle: resolvedHandle,
      weblinkProfileKey: input.profileKey,
      ...(input.proxy?.trim() ? { proxy: input.proxy.trim() } : {}),
      ...(input.oauthCode ? { oauthCode: input.oauthCode } : {}),
      ...(input.accessToken ? { accessToken: input.accessToken } : {}),
      ...(input.sessionCookie
        ? {
            sessionCookie: input.sessionCookie,
            ...(input.platform === 'onlyfans' && typeof navigator !== 'undefined'
              ? { userAgent: navigator.userAgent }
              : {}),
            ...(plat.authMethod === 'oauth' ? { authMethod: 'cookie_session' as const } : {}),
          }
        : {}),
      ...(input.oauthRedirectUri && (input.oauthCode || input.accessToken)
        ? { oauthRedirectUri: input.oauthRedirectUri }
        : {}),
    };

    const snap = await this.connect(credentialsPayload);
    await saveSecureToken(`weblink_profile::${snap.accountId}`, input.profileKey);
    if (input.sessionCookie) {
      await saveSecureToken(`weblink_session::${snap.accountId}`, input.sessionCookie);
    } else if (input.accessToken) {
      await saveSecureToken(`weblink_token::${snap.accountId}`, input.accessToken);
    }
    return snap;
  }

  /**
   * Executes Account Connection flow (`connect`).
   * Validates credentials via `@fapmen/shared`, submits to live backend, or falls back when offline.
   */
  async connect(
    input: AccountCredentialsInput & { existingAccountId?: string }
  ): Promise<AccountConnectionSnapshot> {
    const hasAutoDiscoverableOfficialCreds =
      input.verifyOfficial === true &&
      (Boolean(input.botToken?.trim()) ||
        (Boolean(input.phoneNumberId?.trim()) && Boolean(input.accessToken?.trim())) ||
        Boolean(input.accessToken?.trim()));

    const normalizedInput: AccountCredentialsInput & { existingAccountId?: string } =
      hasAutoDiscoverableOfficialCreds
        ? {
            ...input,
            name: input.name.trim() || `Официальный ${PLATFORMS[input.platform].name}`,
            handle: input.handle.trim() || `@auto_${input.platform}`,
          }
        : input;

    const validated = validateAccountInput(normalizedInput);
    if (!validated.ok) {
      const msg = validated.errors.map((e) => `${e.field}: ${e.message}`).join('; ');
      throw new Error(msg);
    }

    const plat = PLATFORMS[validated.value.platform];
    const authMethod = validated.value.authMethod ?? plat.authMethod;
    const accountId = input.existingAccountId;

    try {
      const res = await this.requestJson<{
        ok: boolean;
        account: Account;
        state: ConnectionState;
        challenge?: { kind: AccountConnectionSnapshot['challengeKind']; prompt?: string };
        message?: string;
        errorCode?: string;
        hintForAi?: string;
      }>('/api/accounts/connect', {
        method: 'POST',
        body: JSON.stringify({
          ...validated.value,
          ...(hasAutoDiscoverableOfficialCreds && !input.name.trim() ? { name: '' } : {}),
          ...(hasAutoDiscoverableOfficialCreds && !input.handle.trim() ? { handle: '' } : {}),
          ...(accountId ? { existingAccountId: accountId } : {}),
          authMethod,
        }),
      });

      const snap: AccountConnectionSnapshot = {
        accountId: res.account.id,
        platform: res.account.platform,
        state: res.state,
        updatedAt: res.account.updatedAt,
        authMethod: res.account.authMethod,
        ...(res.account.liveVerified !== undefined ? { liveVerified: res.account.liveVerified } : {}),
        ...(res.challenge?.kind ? { challengeKind: res.challenge.kind } : {}),
        ...(res.errorCode ? { errorCode: res.errorCode } : {}),
        ...(res.message ? { message: res.message } : {}),
      };
      await this.fetchSnapshot();
      return snap;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }

      const fallbackId = accountId ?? `acc-${validated.value.platform}-${Date.now()}`;
      const ts = nowIso();
      const needsChallenge =
        authMethod === 'qr_or_cloud' ||
        (authMethod === 'bot_or_mtproto' &&
          (validated.value.requires2FA === true ||
            (Boolean(validated.value.phoneNumber) && !validated.value.botToken)));

      const nextState: ConnectionState = needsChallenge ? 'challenge_required' : 'connected';
      const challengeKind: AccountConnectionSnapshot['challengeKind'] =
        authMethod === 'qr_or_cloud'
          ? 'qr_scan'
          : authMethod === 'bot_or_mtproto'
            ? 'otp'
            : undefined;

      const existing = this.state.accounts.find((a) => a.id === fallbackId);
      const updatedAccount: Account = existing
        ? {
            ...existing,
            name: validated.value.name,
            handle: validated.value.handle,
            connectionState: nextState,
            authMethod,
            antiBan: {
              ...existing.antiBan,
              proxy: validated.value.proxy ?? existing.antiBan.proxy,
            },
            lastSyncAt: ts,
            updatedAt: ts,
          }
        : {
            id: fallbackId,
            platform: validated.value.platform,
            name: validated.value.name,
            handle: validated.value.handle,
            connectionState: nextState,
            authMethod,
            aiOperator: {
              mode: 'drafts',
              tone: 'Лёгкий флирт и дружелюбие',
              language: 'RU',
              timezone: 'UTC+3 (Москва)',
              stopWords: 'бесплатно, спам',
              personaPrompt: 'Дружелюбный старт общения.',
              delayRange: '15–45 сек',
              typingSim: true,
              recordingSim: true,
            },
            antiBan: {
              dailyUsed: 0,
              dailyLimit: 40,
              health: 'healthy',
              proxy: validated.value.proxy ?? 'NL-Residential #1',
            },
            lastSyncAt: ts,
            createdAt: ts,
            updatedAt: ts,
          };

      const snapshot: AccountConnectionSnapshot = {
        accountId: fallbackId,
        platform: validated.value.platform,
        state: nextState,
        updatedAt: ts,
        authMethod,
        challengeKind,
        message:
          nextState === 'challenge_required'
            ? authMethod === 'qr_or_cloud'
              ? 'Отсканируйте QR-код в приложении или введите код привязки'
              : 'Введите одноразовый код (2FA / OTP), отправленный платформой'
            : `Подключено к ${plat.name} (локальный режим)`,
      };

      const nextAccounts = existing
        ? this.state.accounts.map((a) => (a.id === fallbackId ? updatedAccount : a))
        : [updatedAccount, ...this.state.accounts];

      if (validated.value.botToken) {
        await saveSecureToken(`acc_token_${fallbackId}`, validated.value.botToken);
      } else if (validated.value.sessionCookie) {
        await saveSecureToken(`acc_cookie_${fallbackId}`, validated.value.sessionCookie);
      }

      this.state = {
        ...this.state,
        mode: 'demo_offline',
        accounts: nextAccounts,
        connectionSnapshots: {
          ...this.state.connectionSnapshots,
          [fallbackId]: snapshot,
        },
        pulseEvents: [
          {
            id: `pls-${Date.now()}`,
            kind: 'connection' as const,
            accountId: fallbackId,
            platform: validated.value.platform,
            time: formatHm(),
            occurredAt: ts,
            title:
              nextState === 'challenge_required'
                ? `${updatedAccount.name}: ожидается подтверждение (${challengeKind})`
                : `${updatedAccount.name} подключён`,
            desc: snapshot.message || '',
          },
          ...this.state.pulseEvents,
        ].slice(0, 40),
      };
      this.emit();
      return snapshot;
    }
  }

  /**
   * Submits a 2FA / OTP / QR verification challenge step.
   */
  async submitChallenge(input: ChallengeSubmission): Promise<AccountConnectionSnapshot> {
    const cleanCode = input.code.trim();
    const cleanPassword = input.password?.trim() || '';
    if (cleanCode.length < 3 && cleanPassword.length < 4 && input.challengeKind !== 'qr_scan') {
      throw new Error('Введите код подтверждения (минимум 3 символа)');
    }

    const existingSnap = this.state.connectionSnapshots[input.accountId];
    const resolvedKind = input.challengeKind ?? existingSnap?.challengeKind ?? '2fa';

    try {
      const res = await this.requestJson<{
        ok: boolean;
        account: Account;
        state: ConnectionState;
        message?: string;
        errorCode?: string;
      }>(`/api/accounts/${encodeURIComponent(input.accountId)}/challenge`, {
        method: 'POST',
        body: JSON.stringify({
          kind: resolvedKind,
          ...(cleanCode ? { code: cleanCode, pairingToken: cleanCode } : {}),
          ...(cleanPassword ? { password: cleanPassword } : {}),
          ...(resolvedKind === 'qr_scan' ? { confirmed: true } : {}),
        }),
      });
      await this.fetchSnapshot();
      return {
        accountId: res.account.id,
        platform: res.account.platform,
        state: res.state,
        updatedAt: res.account.updatedAt,
        authMethod: res.account.authMethod,
        ...(res.message ? { message: res.message } : {}),
        ...(res.errorCode ? { errorCode: res.errorCode } : {}),
      };
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }

      const ts = nowIso();
      const account = this.state.accounts.find((a) => a.id === input.accountId);
      if (!account) {
        throw new Error(`Account ${input.accountId} not found`);
      }

      const snapshot: AccountConnectionSnapshot = {
        accountId: account.id,
        platform: account.platform,
        state: 'connected',
        updatedAt: ts,
        authMethod: account.authMethod,
        message: 'Подтверждение пройдено · Сессия активна',
      };

      this.state = {
        ...this.state,
        accounts: this.state.accounts.map((a) =>
          a.id === account.id ? { ...a, connectionState: 'connected', lastSyncAt: ts, updatedAt: ts } : a
        ),
        connectionSnapshots: {
          ...this.state.connectionSnapshots,
          [account.id]: snapshot,
        },
        pulseEvents: [
          {
            id: `pls-${Date.now()}`,
            kind: 'connection' as const,
            accountId: account.id,
            platform: account.platform,
            time: formatHm(),
            occurredAt: ts,
            title: `${account.name}: 2FA/QR подтверждение завершено`,
            desc: 'Аккаунт переведён в статус connected.',
          },
          ...this.state.pulseEvents,
        ].slice(0, 40),
      };
      this.emit();
      return snapshot;
    }
  }

  /**
   * Executes proxy & session health check for a connected/configured account.
   */
  async healthCheck(accountId: string): Promise<HealthCheckResult> {
    try {
      const raw = await this.requestJson<{
        ok: boolean;
        state: ConnectionState;
        latencyMs: number;
        proxyHealthy: boolean;
        message: string;
        checkedAt: string;
      }>(`/api/accounts/${encodeURIComponent(accountId)}/health`, { method: 'POST' });

      await this.fetchSnapshot();
      return {
        accountId,
        healthy: raw.ok,
        latencyMs: raw.latencyMs,
        proxyReachable: raw.proxyHealthy,
        connectionState: raw.state,
        checkedAt: raw.checkedAt,
        message: raw.message,
      };
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }

      const ts = nowIso();
      const account = this.state.accounts.find((a) => a.id === accountId);
      if (!account) {
        throw new Error(`Account ${accountId} not found`);
      }

      const hasProxy = Boolean(account.antiBan.proxy && account.antiBan.proxy.trim().length > 0);
      const isRisk = account.antiBan.dailyUsed >= account.antiBan.dailyLimit * 0.8;
      const nextState: ConnectionState =
        account.connectionState === 'disconnected'
          ? 'disconnected'
          : account.connectionState === 'challenge_required'
            ? 'challenge_required'
            : isRisk
              ? 'rate_limited'
              : 'connected';

      const result: HealthCheckResult = {
        accountId,
        healthy: hasProxy && nextState === 'connected',
        latencyMs: hasProxy ? 42 : 118,
        proxyReachable: hasProxy,
        connectionState: nextState,
        checkedAt: ts,
        message: !hasProxy
          ? 'Прокси не задан — рекомендуется указать residential/mobile proxy'
          : isRisk
            ? 'Лимит сообщений близок к суточному порогу (anti-ban cooldown)'
            : `Прокси ${account.antiBan.proxy} отвечает стабильно (42 ms)`,
      };

      this.state = {
        ...this.state,
        accounts: this.state.accounts.map((a) =>
          a.id === accountId
            ? {
                ...a,
                connectionState: nextState,
                antiBan: { ...a.antiBan, health: isRisk ? 'risk' : 'healthy' },
                lastSyncAt: ts,
                updatedAt: ts,
              }
            : a
        ),
        connectionSnapshots: {
          ...this.state.connectionSnapshots,
          [accountId]: {
            accountId,
            platform: account.platform,
            state: nextState,
            updatedAt: ts,
            authMethod: account.authMethod,
            message: result.message,
          },
        },
      };
      this.emit();
      return result;
    }
  }

  /**
   * Cleanly disconnects an account session.
   */
  async disconnect(accountId: string): Promise<AccountConnectionSnapshot> {
    try {
      const res = await this.requestJson<{ ok: boolean; account: Account }>(
        `/api/accounts/${encodeURIComponent(accountId)}/disconnect`,
        { method: 'POST' }
      );
      await this.fetchSnapshot();
      return {
        accountId: res.account.id,
        platform: res.account.platform,
        state: res.account.connectionState,
        updatedAt: res.account.updatedAt,
        authMethod: res.account.authMethod,
        message: 'Сессия остановлена оператором',
      };
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }

      const ts = nowIso();
      const account = this.state.accounts.find((a) => a.id === accountId);
      if (!account) {
        throw new Error(`Account ${accountId} not found`);
      }

      const snapshot: AccountConnectionSnapshot = {
        accountId,
        platform: account.platform,
        state: 'disconnected',
        updatedAt: ts,
        authMethod: account.authMethod,
        message: 'Сессия остановлена оператором',
      };

      this.state = {
        ...this.state,
        accounts: this.state.accounts.map((a) =>
          a.id === accountId ? { ...a, connectionState: 'disconnected', updatedAt: ts } : a
        ),
        connectionSnapshots: {
          ...this.state.connectionSnapshots,
          [accountId]: snapshot,
        },
      };
      this.emit();
      return snapshot;
    }
  }

  updateRoleScope(role: TeamRole, assignedAccountIds?: string[], workerDisplayName?: string): void {
    const defaultAccounts =
      role === 'worker_gl'
        ? this.state.workerGlSeats[0]?.assignedAccountIds
        : role === 'girl'
          ? this.state.girlSeats[0]?.assignedAccountIds
          : this.state.teamWorkers[0]?.assignedAccountIds;
    const isSubAdminRole = role === 'operator' || role === 'worker_gl' || role === 'girl';
    const nextAssigned =
      assignedAccountIds ??
      (isSubAdminRole && this.state.session.assignedAccountIds.length === 0
        ? (defaultAccounts ?? ['acc-tg-main'])
        : this.state.session.assignedAccountIds);
    this.state = {
      ...this.state,
      session: {
        ...this.state.session,
        role,
        displayName:
          role === 'tech_admin'
            ? 'Техадмин'
            : role === 'owner'
              ? 'Админ'
              : role === 'worker_gl'
                ? workerDisplayName || this.state.workerGlSeats[0]?.name || 'Воркер гл'
                : role === 'girl'
                  ? workerDisplayName || this.state.girlSeats[0]?.name || 'Девушка'
                  : workerDisplayName || this.state.teamWorkers[0]?.name || 'Воркер #1',
        assignedAccountIds: nextAssigned,
      },
    };
    this.emit();
    if (!this.stopped) {
      void this.fetchSnapshot().then(() => {
        if (this.state.mode === 'live') {
          this.stopRealtimeStream();
          this.openRealtimeStream();
        }
      });
    }
  }

  getWorkerWorkspaceView(teamWorkerId: string): WorkerWorkspaceView | null {
    const worker = [...this.state.teamWorkers, ...this.state.workerGlSeats, ...this.state.girlSeats].find(
      (w) => w.id === teamWorkerId
    );
    if (!worker) return null;
    const allowed = new Set(worker.assignedAccountIds);
    const accounts = this.state.accounts.filter((a) => allowed.has(a.id));
    const contacts = this.state.contacts.filter((c) => allowed.has(c.linkedAccountId));
    const aiWorker =
      this.state.aiWorkers.find((w) => w.id === worker.aiWorkerId) ??
      this.state.aiWorkers.find((w) => !w.linkedAccountId || allowed.has(w.linkedAccountId)) ??
      this.state.aiWorkers[0] ??
      null;
    const aiMessages = aiWorker ? this.state.aiChats[aiWorker.id] ?? [] : [];
    return {
      worker,
      accounts,
      contacts,
      aiWorker,
      aiMessages,
    };
  }

  getTeamTrafficReport(periodOverride?: '24h' | '7d' | '30d'): TeamTrafficReport {
    const period = periodOverride ?? this.state.traffic.period;
    const periodMult = period === '24h' ? 1 : period === '7d' ? 6 : 22;
    const dialogMult = period === '24h' ? 3 : period === '7d' ? 11 : 34;
    const leadMult = period === '24h' ? 1 : period === '7d' ? 4.5 : 15;
    const coldMult = period === '24h' ? 1 : period === '7d' ? 3.5 : 11;
    const hours = ['09', '11', '13', '15', '17', '19', '21', '23'];
    const baseCurve = [26, 44, 62, 58, 76, 92, 84, 56];

    const rawEntries = this.state.teamWorkers.map((tw, idx) => {
      const view = this.getWorkerWorkspaceView(tw.id);
      const accounts = view?.accounts ?? [];
      const contacts = view?.contacts ?? [];
      const aiMessages = view?.aiMessages ?? [];
      const connectedAccountsCount = accounts.filter((a) => a.connectionState === 'connected').length;
      const dailyQuotaUsed = accounts.reduce((s, a) => s + a.antiBan.dailyUsed, 0);
      const dailyQuotaLimit = accounts.reduce((s, a) => s + a.antiBan.dailyLimit, 0);
      const quotaPercent =
        dailyQuotaLimit > 0 ? Math.min(100, Math.round((dailyQuotaUsed / dailyQuotaLimit) * 100)) : 0;

      const rawAccMsgs = accounts.reduce((s, a) => s + Math.max(8, a.antiBan.dailyUsed), 0);
      const messagesCount = Math.max(
        accounts.length > 0 ? 12 * periodMult : 0,
        Math.round((rawAccMsgs * 3 + contacts.length * 16 + aiMessages.length * 4) * periodMult)
      );
      const dialogsCount = contacts.length * dialogMult + accounts.length * 2;
      const readyLeads = Math.round(
        (contacts.filter((c) => c.warmupStatus === 'good').length * 4 + accounts.length) * leadMult
      );
      const warmupLeads = Math.round(
        (contacts.filter((c) => c.warmupStatus === 'ok').length * 4 + accounts.length) * leadMult
      );
      const coldLeads = Math.round(
        (contacts.filter((c) => c.warmupStatus === 'bad').length * 3 + (contacts.length > 0 ? 1 : 0)) *
          coldMult
      );
      const totalLeads = Math.max(1, readyLeads + warmupLeads + coldLeads);
      const conversionNum = Math.round((readyLeads / totalLeads) * 1000) / 10;
      const avgReplySec = Math.max(
        14,
        34 - connectedAccountsCount * 3 - (tw.status === 'online' ? 4 : 0) + idx * 3
      );

      const platMap = new Map<PlatformId, { messages: number; dialogs: number }>();
      for (const acc of accounts) {
        const cur = platMap.get(acc.platform) ?? { messages: 0, dialogs: 0 };
        cur.messages += Math.max(10, acc.antiBan.dailyUsed * 3) * periodMult;
        cur.dialogs += 2;
        platMap.set(acc.platform, cur);
      }
      for (const cnt of contacts) {
        const cur = platMap.get(cnt.platform) ?? { messages: 0, dialogs: 0 };
        cur.messages += 16 * periodMult;
        cur.dialogs += dialogMult;
        platMap.set(cnt.platform, cur);
      }

      const platEntries = Array.from(platMap.entries()).sort((a, b) => b[1].messages - a[1].messages);
      const platTotal = platEntries.reduce((s, [, v]) => s + v.messages, 0) || 1;
      const byPlatform = platEntries.map(([platform, v]) => ({
        platform,
        messages: v.messages,
        dialogs: v.dialogs,
        percent: Math.round((v.messages / platTotal) * 100),
      }));

      const activityScale = Math.min(1.15, Math.max(0.45, (accounts.length * 0.25 + contacts.length * 0.15) || 0.45));
      const hourly = hours.map((label, hIdx) => {
        const wave = ((idx * 7 + hIdx * 11) % 18) - 8;
        const val = Math.min(100, Math.max(14, Math.round(baseCurve[hIdx] * activityScale + wave)));
        return { label, value: val };
      });

      const aiPausedContacts = contacts.filter((c) => c.aiPaused).length;

      return {
        worker: tw,
        accountsCount: accounts.length,
        connectedAccountsCount,
        contactsCount: contacts.length,
        messagesCount,
        sharePercent: 0,
        dialogsCount,
        readyLeads,
        warmupLeads,
        coldLeads,
        conversionRate: `${conversionNum.toFixed(1)}%`,
        conversionNum,
        avgReplyTime: `${avgReplySec} сек`,
        avgReplySec,
        dailyQuotaUsed,
        dailyQuotaLimit,
        quotaPercent,
        aiActiveContacts: contacts.length - aiPausedContacts,
        aiPausedContacts,
        byPlatform,
        hourly,
      };
    });

    const totalMessages = rawEntries.reduce((s, w) => s + w.messagesCount, 0);
    const totalDialogs = rawEntries.reduce((s, w) => s + w.dialogsCount, 0);
    const totalReadyLeads = rawEntries.reduce((s, w) => s + w.readyLeads, 0);
    const workers = rawEntries
      .map((w) => ({
        ...w,
        sharePercent: totalMessages > 0 ? Math.round((w.messagesCount / totalMessages) * 100) : 0,
      }))
      .sort((a, b) => b.messagesCount - a.messagesCount);

    const teamPlatMap = new Map<PlatformId, number>();
    for (const w of workers) {
      for (const p of w.byPlatform) {
        teamPlatMap.set(p.platform, (teamPlatMap.get(p.platform) ?? 0) + p.messages);
      }
    }
    const teamPlatTotal = Array.from(teamPlatMap.values()).reduce((s, v) => s + v, 0) || 1;
    const byPlatform = Array.from(teamPlatMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([platform, messages]) => ({
        platform,
        messages,
        percent: Math.round((messages / teamPlatTotal) * 100),
      }));

    const count = workers.length;
    return {
      period,
      summary: {
        workersCount: count,
        onlineWorkersCount: workers.filter((w) => w.worker.status === 'online').length,
        totalMessages,
        avgMessagesPerWorker: count > 0 ? Math.round(totalMessages / count) : 0,
        totalDialogs,
        avgDialogsPerWorker: count > 0 ? Math.round((totalDialogs / count) * 10) / 10 : 0,
        totalReadyLeads,
        avgReadyPerWorker: count > 0 ? Math.round((totalReadyLeads / count) * 10) / 10 : 0,
        avgConversionRate:
          count > 0
            ? `${(workers.reduce((s, w) => s + w.conversionNum, 0) / count).toFixed(1)}%`
            : '0.0%',
        avgReplyTime:
          count > 0
            ? `${Math.round(workers.reduce((s, w) => s + w.avgReplySec, 0) / count)} сек`
            : '0 сек',
        totalQuotaUsed: workers.reduce((s, w) => s + w.dailyQuotaUsed, 0),
        totalQuotaLimit: workers.reduce((s, w) => s + w.dailyQuotaLimit, 0),
        byPlatform,
      },
      workers,
    };
  }

  getAiStabilityReport(): AiStabilityReport {
    const provider = this.state.aiProvider;
    const apiReady = Boolean(provider.enabled && provider.hasApiKey);
    const workers: AiStabilityWorkerEntry[] = this.state.teamWorkers.map((tw, idx) => {
      const view = this.getWorkerWorkspaceView(tw.id);
      const boundAccounts = view?.accounts ?? [];
      const contacts = view?.contacts ?? [];
      const aiWorker = view?.aiWorker ?? null;
      const connectedCount = boundAccounts.filter((a) => a.connectionState === 'connected').length;
      const totalChatsCount = contacts.length;
      const activeChatsCount = contacts.filter((c) => !c.aiPaused).length;
      const baseStability = apiReady ? 98.4 : 99.6;
      const penalty = (boundAccounts.length - connectedCount) * 0.6 + (tw.status === 'busy' ? 0.3 : 0);
      const stabilityPercent = Math.max(92, Math.min(99.9, Math.round((baseStability - penalty - idx * 0.2) * 10) / 10));
      const avgLatencyMs = apiReady ? 780 + idx * 140 : 120 + idx * 25;
      const fallbackRatePercent = apiReady ? Math.round((0.4 + idx * 0.2) * 10) / 10 : 0;
      const providerModeLabel = apiReady
        ? `${provider.model} · Live API`
        : 'Локальный движок персоны';

      return {
        worker: tw,
        aiWorker,
        boundAccounts,
        stabilityPercent,
        avgLatencyMs,
        fallbackRatePercent,
        activeChatsCount,
        totalChatsCount,
        providerModeLabel,
      };
    });

    const count = Math.max(1, workers.length);
    const clusterUptimePercent =
      Math.round((workers.reduce((s, w) => s + w.stabilityPercent, 0) / count) * 10) / 10;
    const avgLatencyMs = Math.round(workers.reduce((s, w) => s + w.avgLatencyMs, 0) / count);
    const fallbackRatePercent =
      Math.round((workers.reduce((s, w) => s + w.fallbackRatePercent, 0) / count) * 10) / 10;

    return {
      clusterUptimePercent,
      avgLatencyMs,
      fallbackRatePercent,
      apiEnabled: provider.enabled,
      hasApiKey: provider.hasApiKey,
      modelName: provider.model,
      providerName: provider.providerName,
      boundPromptsCount: workers.filter((w) => Boolean(w.aiWorker)).length,
      workers,
    };
  }

  getAdminSupervisorViews(): AdminSupervisorView[] {
    const stability = this.getAiStabilityReport();
    const stabilityMap = new Map(stability.workers.map((w) => [w.worker.id, w.stabilityPercent]));

    return this.state.adminSeats.map((admin) => {
      const supervisedWorkers = admin.managedWorkerIds
        .map((id) => this.getWorkerWorkspaceView(id))
        .filter((v): v is WorkerWorkspaceView => Boolean(v));
      const totalAccounts = supervisedWorkers.reduce((s, v) => s + v.accounts.length, 0);
      const totalContacts = supervisedWorkers.reduce((s, v) => s + v.contacts.length, 0);
      const avgAiStabilityPercent =
        supervisedWorkers.length > 0
          ? Math.round(
              (supervisedWorkers.reduce((s, v) => s + (stabilityMap.get(v.worker.id) ?? 99.0), 0) /
                supervisedWorkers.length) *
                10
            ) / 10
          : 99.0;
      return {
        admin,
        supervisedWorkers,
        totalAccounts,
        totalContacts,
        avgAiStabilityPercent,
      };
    });
  }

  getCapabilities(): RoleCapabilities {
    return getCapabilitiesForRole(this.state.session.role);
  }

  private requireCapability(cap: keyof RoleCapabilities, message: string): void {
    if (!this.getCapabilities()[cap]) {
      throw new Error(message);
    }
  }

  private appendAudit(action: string, target: string): void {
    const entry: AuditLogEntry = {
      id: `aud-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      actorName: this.state.session.displayName,
      actorRole: this.state.session.role,
      action,
      target,
      createdAt: nowIso(),
    };
    this.state = {
      ...this.state,
      auditLog: [entry, ...this.state.auditLog].slice(0, 80),
    };
  }

  updateRoleSettings(patch: {
    techAdmin?: Partial<RoleSettingsConfig['techAdmin']>;
    owner?: Partial<RoleSettingsConfig['owner']>;
    automatedWorker?: Partial<RoleSettingsConfig['automatedWorker']>;
    operator?: Partial<RoleSettingsConfig['operator']>;
  }): RoleSettingsConfig {
    const role = this.state.session.role;
    const isTech = role === 'tech_admin';
    const canOwner = isTech || role === 'owner';
    const canAuto = isTech || role === 'worker_gl' || role === 'girl';

    if (patch.techAdmin && !isTech) {
      throw new Error('Настройки Техадмина доступны только роли Техадмин');
    }
    if (patch.owner && !canOwner) {
      throw new Error('Настройки Админа недоступны для текущей роли');
    }

    this.state = {
      ...this.state,
      roleSettings: {
        techAdmin: patch.techAdmin
          ? { ...this.state.roleSettings.techAdmin, ...patch.techAdmin }
          : this.state.roleSettings.techAdmin,
        owner: patch.owner && canOwner
          ? { ...this.state.roleSettings.owner, ...patch.owner }
          : this.state.roleSettings.owner,
        automatedWorker: patch.automatedWorker && canAuto
          ? { ...this.state.roleSettings.automatedWorker, ...patch.automatedWorker }
          : this.state.roleSettings.automatedWorker,
        operator: patch.operator
          ? { ...this.state.roleSettings.operator, ...patch.operator }
          : this.state.roleSettings.operator,
      },
    };
    this.appendAudit('Обновил настройки роли', ROLE_LABELS[role]);
    this.emit();
    return this.state.roleSettings;
  }

  saveAdminSeat(input: {
    id?: string;
    name: string;
    shiftLabel: string;
    managedWorkerIds?: string[];
    notes?: string;
  }): AdminManagerSeat {
    this.requireCapability('canManageAdmins', 'Управление Админами доступно только Техадмину');
    const ts = nowIso();
    const existing = input.id ? this.state.adminSeats.find((a) => a.id === input.id) : undefined;
    const seat: AdminManagerSeat = existing
      ? {
          ...existing,
          name: input.name.trim(),
          shiftLabel: input.shiftLabel.trim(),
          managedWorkerIds: input.managedWorkerIds ?? existing.managedWorkerIds,
          notes: input.notes?.trim() || existing.notes,
          lastAuditAt: ts,
        }
      : {
          id: `adm-${Date.now().toString(36)}`,
          name: input.name.trim(),
          shiftLabel: input.shiftLabel.trim() || 'Новая смена',
          status: 'online',
          blocked: false,
          managedWorkerIds: input.managedWorkerIds ?? this.state.teamWorkers.slice(0, 1).map((w) => w.id),
          kpiScore: 95,
          lastAuditAt: ts,
          notes: input.notes?.trim() || 'Назначен Техадмином.',
          recentActions: [{ id: `act-${Date.now()}`, text: 'Добавлен Техадмином в систему', time: formatHm() }],
        };
    const next = existing
      ? this.state.adminSeats.map((a) => (a.id === seat.id ? seat : a))
      : [seat, ...this.state.adminSeats];
    this.state = { ...this.state, adminSeats: next };
    this.appendAudit(existing ? 'Обновил карточку Админа' : 'Добавил нового Админа', seat.name);
    this.emit();
    return seat;
  }

  toggleAdminBlocked(adminId: string): void {
    this.requireCapability('canManageAdmins', 'Блокировка Админов доступна только Техадмину');
    let targetName = adminId;
    let nextBlocked = false;
    this.state = {
      ...this.state,
      adminSeats: this.state.adminSeats.map((a) => {
        if (a.id !== adminId) return a;
        targetName = a.name;
        nextBlocked = !a.blocked;
        return { ...a, blocked: nextBlocked };
      }),
    };
    this.appendAudit(nextBlocked ? 'Заблокировал Админа' : 'Разблокировал Админа', targetName);
    this.emit();
  }

  reassignAdminWorker(adminId: string, workerId: string): void {
    this.requireCapability('canManageAdmins', 'Перепривязка воркеров между Админами доступна только Техадмину');
    const admin = this.state.adminSeats.find((a) => a.id === adminId);
    if (!admin) return;
    const has = admin.managedWorkerIds.includes(workerId);
    this.state = {
      ...this.state,
      adminSeats: this.state.adminSeats.map((a) => {
        if (a.id === adminId) {
          return {
            ...a,
            managedWorkerIds: has
              ? a.managedWorkerIds.filter((id) => id !== workerId)
              : [...a.managedWorkerIds, workerId],
          };
        }
        return has
          ? a
          : { ...a, managedWorkerIds: a.managedWorkerIds.filter((id) => id !== workerId) };
      }),
    };
    this.appendAudit('Изменил привязку воркера у Админа', `${admin.name} ↔ ${workerId}`);
    this.emit();
  }

  createRoleAccessKey(role: TeamRole, label: string): RoleAccessKey {
    this.requireCapability('canManageAccessKeys', 'Выдача ключей доступа доступна только Техадмину');
    const code = Math.random().toString(36).slice(2, 9);
    const prefix =
      role === 'tech_admin' ? 'tch' : role === 'owner' ? 'adm' : role === 'worker_gl' ? 'wgl' : role === 'girl' ? 'grl' : 'wrk';
    const item: RoleAccessKey = {
      id: `key-${Date.now().toString(36)}`,
      role,
      label: label.trim() || `${ROLE_LABELS[role]} · Ключ доступа`,
      token: `fap_${prefix}_${code}`,
      active: true,
      createdAt: nowIso(),
    };
    this.state = {
      ...this.state,
      roleAccessKeys: [item, ...this.state.roleAccessKeys],
    };
    this.appendAudit(`Создал ключ доступа (${ROLE_LABELS[role]})`, item.label);
    this.emit();
    return item;
  }

  revokeRoleAccessKey(keyId: string): void {
    this.requireCapability('canManageAccessKeys', 'Отзыв ключей доступен только Техадмину');
    let label = keyId;
    this.state = {
      ...this.state,
      roleAccessKeys: this.state.roleAccessKeys.map((k) => {
        if (k.id !== keyId) return k;
        label = k.label;
        return { ...k, active: !k.active };
      }),
    };
    this.appendAudit('Переключил статус ключа роли', label);
    this.emit();
  }

  addProxyToPool(url: string, label?: string): ProxyPoolItem {
    this.requireCapability('canManageProxyPool', 'Управление пулом прокси доступно только Техадмину');
    const clean = url.trim();
    const protocol: 'http' | 'socks5' = /^https?:\/\//i.test(clean) ? 'http' : 'socks5';
    const item: ProxyPoolItem = {
      id: `px-${Date.now().toString(36)}`,
      url: clean,
      protocol,
      label: label?.trim() || `${protocol.toUpperCase()} #${this.state.proxyPool.length + 1}`,
      status: 'healthy',
      latencyMs: 38 + Math.floor(Math.random() * 45),
      lastCheckedAt: nowIso(),
    };
    this.state = {
      ...this.state,
      proxyPool: [item, ...this.state.proxyPool],
    };
    this.appendAudit('Добавил прокси в общий пул', item.label);
    this.emit();
    return item;
  }

  checkProxyPool(): ProxyPoolItem[] {
    this.requireCapability('canManageProxyPool', 'Проверка пула прокси доступна только Техадмину');
    const ts = nowIso();
    const next = this.state.proxyPool.map((px, idx) => {
      const latency = px.status === 'offline' ? 0 : 32 + ((idx * 29 + 17) % 95);
      const status: ProxyPoolItem['status'] =
        latency === 0 ? 'offline' : latency > 140 ? 'degraded' : 'healthy';
      return { ...px, latencyMs: latency, status, lastCheckedAt: ts };
    });
    this.state = { ...this.state, proxyPool: next };
    this.appendAudit('Выполнил проверку пула прокси', `${next.filter((p) => p.status === 'healthy').length}/${next.length} активно`);
    this.emit();
    return next;
  }

  removeProxyFromPool(proxyId: string): void {
    this.requireCapability('canManageProxyPool', 'Удаление прокси доступно только Техадмину');
    this.state = {
      ...this.state,
      proxyPool: this.state.proxyPool.filter((p) => p.id !== proxyId),
    };
    this.appendAudit('Удалил прокси из пула', proxyId);
    this.emit();
  }

  assignFreeProxyToAccount(accountId?: string): ProxyPoolItem | null {
    this.requireCapability('canManageOwnAccounts', 'Нет доступа к выдаче прокси');
    const free = this.state.proxyPool.find((p) => !p.assignedAccountId && p.status !== 'offline');
    if (!free) return null;
    if (accountId) {
      const ts = nowIso();
      this.state = {
        ...this.state,
        proxyPool: this.state.proxyPool.map((p) =>
          p.id === free.id ? { ...p, assignedAccountId: accountId } : p
        ),
        accounts: this.state.accounts.map((a) =>
          a.id === accountId ? { ...a, antiBan: { ...a.antiBan, proxy: free.url }, updatedAt: ts } : a
        ),
      };
      this.appendAudit('Назначил свободный прокси на аккаунт', `${free.label} → ${accountId}`);
      this.emit();
    }
    return free;
  }

  toggleAutomationKillSwitch(): boolean {
    this.requireCapability('canToggleKillSwitch', 'Стоп-кран автоматизации доступен только Техадмину');
    const nextPaused = !this.state.roleSettings.techAdmin.automationPaused;
    this.state = {
      ...this.state,
      roleSettings: {
        ...this.state.roleSettings,
        techAdmin: {
          ...this.state.roleSettings.techAdmin,
          automationPaused: nextPaused,
        },
      },
      pulseEvents: [
        {
          id: `pls-kill-${Date.now()}`,
          kind: nextPaused ? 'bad' : 'ready',
          time: formatHm(),
          occurredAt: nowIso(),
          title: nextPaused ? 'СТОП-КРАН: автоматизация остановлена' : 'Автоматизация команды возобновлена',
          desc: nextPaused
            ? 'Техадмин активировал глобальную паузу автоответов ИИ и постинга.'
            : 'Техадмин снял блокировку — автоответы и публикации работают в штатном режиме.',
        },
        ...this.state.pulseEvents,
      ],
    };
    this.appendAudit(nextPaused ? 'Включил СТОП-КРАН автоматизации' : 'Отключил СТОП-КРАН автоматизации', 'Вся команда');
    this.emit();
    return nextPaused;
  }

  runPromptSandboxTest(
    workerId: string,
    testInput: string
  ): { reply: string; latencyMs: number; estTokens: number; modelUsed: string; stopWordsHit: string[] } {
    this.requireCapability('canManageAiInfrastructure', 'A/B песочница ИИ доступна только Техадмину');
    const worker = this.state.aiWorkers.find((w) => w.id === workerId) ?? this.state.aiWorkers[0];
    const cleanInput = testInput.trim() || 'Привет, как проходит твой день?';
    const lower = cleanInput.toLowerCase();
    const stopWords = this.state.roleSettings.techAdmin.globalStopWords;
    const stopWordsHit = stopWords.filter((sw) => sw.trim() && lower.includes(sw.trim().toLowerCase()));
    const modelUsed = /(vip|эксклюзив|цен|подпис)/.test(lower)
      ? this.state.roleSettings.techAdmin.vipChatModel
      : this.state.roleSettings.techAdmin.fastBioModel;
    const reply =
      stopWordsHit.length > 0 && this.state.roleSettings.techAdmin.strictStopWordsGuard
        ? `[Фильтр стоп-слов] Сработало правило: ${stopWordsHit.join(', ')}. Ответ скорректирован под безопасный стиль.`
        : worker
          ? `[${worker.name} · ${worker.mood}] Привет! ${worker.speakingStyle.split('.')[0]}. Если коротко — ${worker.lifeBackstory.slice(0, 110)}...`
          : 'Персона ИИ не найдена.';
    const estTokens = Math.min(
      this.state.roleSettings.techAdmin.maxPromptTokens,
      Math.max(48, Math.round((cleanInput.length + reply.length) * 0.45))
    );
    return {
      reply,
      latencyMs: 310,
      estTokens,
      modelUsed,
      stopWordsHit,
    };
  }

  rollbackPromptVersion(versionId: string): AiWorkerProfile | null {
    this.requireCapability('canManageAiInfrastructure', 'Откат версий промптов доступен только Техадмину');
    const ver = this.state.promptVersions.find((v) => v.id === versionId);
    if (!ver) return null;
    const ts = nowIso();
    let updated: AiWorkerProfile | null = null;
    this.state = {
      ...this.state,
      aiWorkers: this.state.aiWorkers.map((w) => {
        if (w.id !== ver.workerId) return w;
        updated = { ...w, systemPrompt: ver.systemPrompt, updatedAt: ts };
        return updated;
      }),
    };
    this.appendAudit('Откатил системный промпт к предыдущей версии', ver.workerName);
    this.emit();
    return updated;
  }

  exportTechBackupJson(): string {
    this.requireCapability('canManageBackups', 'Экспорт конфигурации доступен только Техадмину');
    this.appendAudit('Выгрузил JSON-бэкап конфигурации', 'Роли, промпты, прокси, настройки');
    this.emit();
    return JSON.stringify(
      {
        exportedAt: nowIso(),
        roleSettings: this.state.roleSettings,
        proxyPool: this.state.proxyPool,
        roleAccessKeys: this.state.roleAccessKeys,
        aiWorkers: this.state.aiWorkers,
        adminSeats: this.state.adminSeats,
        promptVersions: this.state.promptVersions,
      },
      null,
      2
    );
  }

  importTechBackupJson(rawJson: string): void {
    this.requireCapability('canManageBackups', 'Импорт конфигурации доступен только Техадмину');
    const parsed = JSON.parse(rawJson) as Partial<ClientSnapshotState>;
    this.state = {
      ...this.state,
      ...(parsed.roleSettings ? { roleSettings: parsed.roleSettings } : {}),
      ...(Array.isArray(parsed.proxyPool) ? { proxyPool: parsed.proxyPool } : {}),
      ...(Array.isArray(parsed.roleAccessKeys) ? { roleAccessKeys: parsed.roleAccessKeys } : {}),
      ...(Array.isArray(parsed.aiWorkers) ? { aiWorkers: parsed.aiWorkers } : {}),
      ...(Array.isArray(parsed.adminSeats) ? { adminSeats: parsed.adminSeats } : {}),
      ...(Array.isArray(parsed.promptVersions) ? { promptVersions: parsed.promptVersions } : {}),
    };
    this.appendAudit('Восстановил конфигурацию из JSON-бэкапа', 'Система');
    this.emit();
  }

  updateTeamWorkerStatus(workerId: string, status: 'online' | 'busy' | 'offline'): void {
    this.requireCapability('canManageTeamShifts', 'Управление сменами доступно Админу и Техадмину');
    const ts = nowIso();
    const patchList = (list: TeamWorkerSeat[]) =>
      list.map((w) => (w.id === workerId ? { ...w, status, lastActiveAt: ts } : w));
    this.state = {
      ...this.state,
      teamWorkers: patchList(this.state.teamWorkers),
      workerGlSeats: patchList(this.state.workerGlSeats),
      girlSeats: patchList(this.state.girlSeats),
    };
    this.appendAudit('Изменил статус смены сотрудника', `${workerId} → ${status}`);
    this.emit();
  }

  assignWorkerAiPreset(workerId: string, aiWorkerId: string): void {
    this.requireCapability('canManageTeamShifts', 'Назначение пресета ИИ доступно Админу и Техадмину');
    const patchList = (list: TeamWorkerSeat[]) =>
      list.map((w) => (w.id === workerId ? { ...w, aiWorkerId } : w));
    this.state = {
      ...this.state,
      teamWorkers: patchList(this.state.teamWorkers),
      workerGlSeats: patchList(this.state.workerGlSeats),
      girlSeats: patchList(this.state.girlSeats),
    };
    this.appendAudit('Назначил готовый пресет ИИ сотруднику', `${workerId} → ${aiWorkerId}`);
    this.emit();
  }

  moderatePostCampaign(postId: string, decision: 'approved' | 'rejected', note?: string): void {
    this.requireCapability('canModeratePosts', 'Модерация постов доступна только Админу и Техадмину');
    let title = postId;
    this.state = {
      ...this.state,
      postCampaigns: this.state.postCampaigns.map((p) => {
        if (p.id !== postId) return p;
        title = p.title;
        return {
          ...p,
          moderationStatus: decision,
          moderationNote:
            note?.trim() || (decision === 'approved' ? 'Одобрено к публикации' : 'Отклонено модератором'),
          status: decision === 'approved' ? 'published' : 'paused',
        };
      }),
    };
    this.appendAudit(decision === 'approved' ? 'Одобрил публикацию' : 'Отклонил публикацию', title);
    this.emit();
  }

  toggleTeamWorkerAccount(teamWorkerId: string, accountId: string): void {
    const patchSeat = (list: TeamWorkerSeat[]) =>
      list.map((tw) => {
        if (tw.id !== teamWorkerId) return tw;
        const has = tw.assignedAccountIds.includes(accountId);
        return {
          ...tw,
          assignedAccountIds: has
            ? tw.assignedAccountIds.filter((id) => id !== accountId)
            : [...tw.assignedAccountIds, accountId],
        };
      });
    this.state = {
      ...this.state,
      teamWorkers: patchSeat(this.state.teamWorkers),
      workerGlSeats: patchSeat(this.state.workerGlSeats),
      girlSeats: patchSeat(this.state.girlSeats),
    };
    this.emit();
  }

  saveTeamWorker(input: {
    id?: string;
    name: string;
    roleLabel: string;
    assignedAccountIds: string[];
    notes?: string;
    rosterKind?: 'worker_gl' | 'girl' | 'worker';
  }): TeamWorkerSeat {
    const ts = nowIso();
    const kind = input.rosterKind ?? 'worker';
    const targetList =
      kind === 'worker_gl'
        ? this.state.workerGlSeats
        : kind === 'girl'
          ? this.state.girlSeats
          : this.state.teamWorkers;
    const existing = input.id ? targetList.find((tw) => tw.id === input.id) : undefined;
    const prefix = kind === 'worker_gl' ? 'wgl' : kind === 'girl' ? 'girl' : 'tw';
    const seat: TeamWorkerSeat = existing
      ? {
          ...existing,
          name: input.name,
          roleLabel: input.roleLabel,
          assignedAccountIds: input.assignedAccountIds,
          notes: input.notes,
        }
      : {
          id: `${prefix}-${Date.now().toString(36)}`,
          name: input.name,
          roleLabel:
            input.roleLabel ||
            (kind === 'worker_gl'
              ? 'Воркер гл · Автоматизация'
              : kind === 'girl'
                ? 'Девушка · Профиль и База'
                : 'Воркер · Аккаунты и посты'),
          status: 'online',
          assignedAccountIds: input.assignedAccountIds,
          aiWorkerId: this.state.aiWorkers[0]?.id ?? 'wrk-vinda',
          lastActiveAt: ts,
          notes: input.notes,
        };
    const nextList = existing
      ? targetList.map((tw) => (tw.id === seat.id ? seat : tw))
      : [seat, ...targetList];
    this.state = {
      ...this.state,
      ...(kind === 'worker_gl'
        ? { workerGlSeats: nextList }
        : kind === 'girl'
          ? { girlSeats: nextList }
          : { teamWorkers: nextList }),
    };
    this.emit();
    return seat;
  }

  createPostCampaign(input: {
    accountId: string;
    kind: 'post' | 'ad';
    title: string;
    text: string;
    targetUrl?: string;
    promoTag?: string;
    status?: 'published' | 'scheduled';
  }): PostCampaignItem {
    this.requireCapability('canPublishPosts', 'У текущей роли нет прав на публикацию постов');
    const acc = this.state.accounts.find((a) => a.id === input.accountId) ?? this.state.accounts[0];
    const combined = `${input.title} ${input.text}`.toLowerCase();
    const hitStop = this.state.roleSettings.techAdmin.strictStopWordsGuard
      ? this.state.roleSettings.techAdmin.globalStopWords.find(
          (w) => w.trim() && combined.includes(w.trim().toLowerCase())
        )
      : undefined;
    const isOperator = this.state.session.role === 'operator';
    const needsApproval = isOperator && this.state.roleSettings.owner.requirePostApproval;
    const killSwitchActive = this.state.roleSettings.techAdmin.automationPaused;

    const moderationStatus: PostCampaignItem['moderationStatus'] = hitStop
      ? 'rejected'
      : needsApproval
        ? 'pending'
        : 'approved';
    const finalStatus: PostCampaignItem['status'] =
      hitStop || needsApproval || killSwitchActive ? 'paused' : input.status ?? 'published';
    const moderationNote = hitStop
      ? `Стоп-слово: «${hitStop}»`
      : killSwitchActive
        ? 'Отложено: включён стоп-кран Техадмина'
        : needsApproval
          ? 'Ожидает одобрения Админа'
          : undefined;

    const item: PostCampaignItem = {
      id: `post-${Date.now().toString(36)}`,
      accountId: acc?.id || input.accountId,
      platform: acc?.platform || 'telegram',
      kind: input.kind,
      title: input.title.trim() || (input.kind === 'ad' ? 'Рекламный пост' : 'Публикация'),
      text: input.text.trim(),
      ...(input.targetUrl?.trim() ? { targetUrl: input.targetUrl.trim() } : {}),
      ...(input.promoTag?.trim() ? { promoTag: input.promoTag.trim() } : {}),
      status: finalStatus,
      moderationStatus,
      ...(moderationNote ? { moderationNote } : {}),
      authorName: this.state.session.displayName,
      createdAt: nowIso(),
    };
    this.state = {
      ...this.state,
      postCampaigns: [item, ...this.state.postCampaigns],
    };
    this.appendAudit(
      hitStop ? 'Пост заблокирован стоп-листом' : needsApproval ? 'Отправил пост на модерацию' : 'Создал публикацию',
      item.title
    );
    this.emit();
    return item;
  }

  togglePostCampaignStatus(postId: string): void {
    this.state = {
      ...this.state,
      postCampaigns: this.state.postCampaigns.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          status: p.status === 'published' ? 'paused' : 'published',
        };
      }),
    };
    this.emit();
  }

  deletePostCampaign(postId: string): void {
    this.state = {
      ...this.state,
      postCampaigns: this.state.postCampaigns.filter((p) => p.id !== postId),
    };
    this.emit();
  }

  async persistAssignedAccounts(assignedAccountIds: string[]): Promise<void> {
    this.state = {
      ...this.state,
      session: {
        ...this.state.session,
        assignedAccountIds,
      },
    };
    this.emit();

    try {
      await this.requestJson('/api/settings', {
        method: 'POST',
        body: JSON.stringify({ assignedAccountIds }),
      });
      await this.fetchSnapshot();
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }
  }

  async updateContactWarmup(
    contactId: string,
    warmupStatus: WarmupStatus,
    warmupReason: string,
    aiPaused?: boolean
  ): Promise<void> {
    const validated = validateWarmupUpdate({ contactId, warmupStatus, warmupReason, aiPaused });
    if (!validated.ok) {
      throw new Error(validated.errors.map((e) => e.message).join(', '));
    }

    try {
      await this.requestJson(`/api/contacts/${encodeURIComponent(contactId)}/warmup`, {
        method: 'POST',
        body: JSON.stringify(validated.value),
      });
      await this.fetchSnapshot();
      return;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    const ts = nowIso();
    this.state = {
      ...this.state,
      contacts: this.state.contacts.map((c) =>
        c.id === contactId
          ? {
              ...c,
              warmupStatus,
              warmupReason: validated.value.warmupReason,
              aiPaused: aiPaused ?? c.aiPaused,
              updatedAt: ts,
            }
          : c
      ),
    };
    this.emit();
  }

  async toggleContactAi(contactId: string): Promise<void> {
    try {
      await this.requestJson(`/api/contacts/${encodeURIComponent(contactId)}/toggle-ai`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      await this.fetchSnapshot();
      return;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    const target = this.state.contacts.find((c) => c.id === contactId);
    if (!target) return;
    await this.updateContactWarmup(
      contactId,
      target.warmupStatus,
      target.warmupReason,
      !target.aiPaused,
    );
  }

  selectAntiRepeatMediaCandidate(contactId: string, categoryId?: string): MediaItem | null {
    const contact = this.state.contacts.find((c) => c.id === contactId);
    if (!contact) return null;
    const sent = new Set(contact.sentMediaHistory);

    const candidates = this.state.mediaItems.filter((item) => {
      if (!item.aiEnabled) return false;
      if (categoryId && item.categoryId !== categoryId) return false;
      if (item.antiRepeat && sent.has(item.id)) return false;
      return true;
    });

    return candidates[0] ?? null;
  }

  async sendContactReply(
    contactId: string,
    payload: { text?: string; mediaId?: string; draftId?: string }
  ): Promise<boolean> {
    try {
      await this.requestJson(`/api/contacts/${encodeURIComponent(contactId)}/reply`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      await this.fetchSnapshot();
      return true;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        if (err instanceof BackendHttpError && err.errorCode === 'MEDIA_ALREADY_SENT') {
          return false;
        }
        throw err;
      }
    }

    const contact = this.state.contacts.find((c) => c.id === contactId);
    if (!contact) return false;
    const media = payload.mediaId
      ? this.state.mediaItems.find((m) => m.id === payload.mediaId)
      : undefined;
    if (media && media.antiRepeat && contact.sentMediaHistory.includes(media.id)) {
      return false;
    }

    const ts = nowIso();
    this.state = {
      ...this.state,
      contacts: this.state.contacts.map((c) =>
        c.id === contactId
          ? {
              ...c,
              sentMediaHistory: media ? [...c.sentMediaHistory, media.id] : c.sentMediaHistory,
              aiDrafts: payload.draftId
                ? c.aiDrafts.filter((d) => d.id !== payload.draftId)
                : c.aiDrafts,
              lastContactMinutes: 0,
              lastMessagePreview: payload.text || `[${media?.type ?? 'media'}] ${media?.title ?? ''}`,
              updatedAt: ts,
            }
          : c
      ),
      distribution: {
        ...this.state.distribution,
        antiRepeatRotations:
          this.state.distribution.antiRepeatRotations + (media ? 1 : 0),
        lastSyncedAt: ts,
      },
      pulseEvents: [
        {
          id: `pls-${Date.now()}`,
          kind: (media ? 'media' : 'info') as 'media' | 'info',
          accountId: contact.linkedAccountId,
          platform: contact.platform,
          time: formatHm(),
          occurredAt: ts,
          title: media ? `Отправлено: ${media.title}` : `Ответ → ${contact.displayName}`,
          desc: payload.text || `${contact.displayName} получил ${media?.type === 'voice' ? 'ГС' : 'кружок'} (анти-повтор активен).`,
        },
        ...this.state.pulseEvents,
      ].slice(0, 40),
    };
    this.emit();
    return true;
  }

  async dispatchMediaToContact(contactId: string, mediaId: string): Promise<boolean> {
    return this.sendContactReply(contactId, { mediaId });
  }

  async updateAccountSettings(
    accountId: string,
    patch: {
      name?: string;
      handle?: string;
      proxy?: string;
      dailyLimit?: number;
      aiOperator?: Partial<AiOperatorConfig>;
    }
  ): Promise<void> {
    try {
      await this.requestJson(`/api/accounts/${encodeURIComponent(accountId)}/update`, {
        method: 'POST',
        body: JSON.stringify(patch),
      });
      await this.fetchSnapshot();
      return;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    const ts = nowIso();
    this.state = {
      ...this.state,
      accounts: this.state.accounts.map((a) =>
        a.id === accountId
          ? {
              ...a,
              ...(patch.name ? { name: patch.name } : {}),
              ...(patch.handle ? { handle: patch.handle } : {}),
              aiOperator: { ...a.aiOperator, ...(patch.aiOperator || {}) },
              antiBan: {
                ...a.antiBan,
                ...(patch.proxy !== undefined ? { proxy: patch.proxy || undefined } : {}),
                ...(patch.dailyLimit ? { dailyLimit: patch.dailyLimit } : {}),
              },
              updatedAt: ts,
            }
          : a
      ),
    };
    this.emit();
  }

  updateAccountProxy(accountId: string, proxy: string): void {
    void this.updateAccountSettings(accountId, { proxy });
  }

  async deleteAccount(accountId: string): Promise<void> {
    try {
      await this.requestJson(`/api/accounts/${encodeURIComponent(accountId)}/delete`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      await this.fetchSnapshot();
      return;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    this.state = {
      ...this.state,
      accounts: this.state.accounts.filter((a) => a.id !== accountId),
      contacts: this.state.contacts.filter((c) => c.linkedAccountId !== accountId),
    };
    this.emit();
  }

  async createContact(input: {
    linkedAccountId: string;
    displayName: string;
    handle: string;
    warmupStatus?: WarmupStatus;
    warmupReason?: string;
    lastMessagePreview?: string;
  }): Promise<void> {
    try {
      await this.requestJson('/api/contacts', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      await this.fetchSnapshot();
      return;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    const acc = this.state.accounts.find((a) => a.id === input.linkedAccountId);
    const ts = nowIso();
    const next: Contact = {
      id: `cnt-${Date.now()}`,
      linkedAccountId: input.linkedAccountId,
      platform: acc?.platform ?? 'telegram',
      externalUserId: `ext-${Date.now()}`,
      displayName: input.displayName,
      handle: input.handle,
      warmupStatus: input.warmupStatus ?? 'ok',
      warmupReason: input.warmupReason || 'Добавлен оператором',
      aiPaused: false,
      lastContactMinutes: 0,
      followUpSuggested: false,
      crossLinks: [],
      sentMediaHistory: [],
      aiDrafts: [],
      lastMessagePreview: input.lastMessagePreview || 'Новый диалог',
      aiBio: {
        summary: `Контакт ${input.displayName} добавлен. Нейросеть начнёт дополнять био, стиль общения и предпочтения после первых сообщений.`,
        communicationStyle: 'Определяется по мере переписки',
        preferences: input.lastMessagePreview ? extractBioPreferences(input.lastMessagePreview) : ['Сбор данных'],
        updatedByAiAt: ts,
      },
      updatedAt: ts,
    };
    this.state = {
      ...this.state,
      contacts: [next, ...this.state.contacts],
    };
    this.emit();
  }

  async analyzeContactBio(contactId: string, newDialogueText?: string): Promise<ContactAiBio> {
    const contact = this.state.contacts.find((c) => c.id === contactId);
    if (!contact) throw new Error('Контакт не найден');

    const textToAnalyze = (newDialogueText?.trim() || contact.lastMessagePreview || contact.warmupReason || '').trim();
    const ts = nowIso();
    let updatedBio = buildAiContactBioFromMessage(contact.aiBio, textToAnalyze, contact.displayName, ts);

    if (this.state.aiProvider.enabled && this.localAiApiKey && textToAnalyze) {
      try {
        const base = this.state.aiProvider.apiUrl.replace(/\/+$/, '');
        const res = await this.fetchImpl(`${base}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.localAiApiKey}`,
          },
          body: JSON.stringify({
            model: this.state.aiProvider.model || 'gpt-4o-mini',
            temperature: 0.4,
            messages: [
              {
                role: 'system',
                content:
                  'Ты анализируешь переписку с собеседником и составляешь его краткое досье на русском. Верни строго JSON: {"summary":"...","communicationStyle":"...","preferences":["..."]}.',
              },
              {
                role: 'user',
                content: `Собеседник: ${contact.displayName} (${PLATFORMS[contact.platform].name}). Текущее био: ${contact.aiBio?.summary || 'нет'}. Новая реплика/контекст: ${textToAnalyze}`,
              },
            ],
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
          const raw = data.choices?.[0]?.message?.content?.trim() || '';
          const jsonMatch = raw.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]) as Partial<ContactAiBio>;
            if (parsed.summary && parsed.communicationStyle) {
              updatedBio = {
                summary: String(parsed.summary).trim(),
                communicationStyle: String(parsed.communicationStyle).trim(),
                preferences: Array.isArray(parsed.preferences)
                  ? parsed.preferences.map((p) => String(p).trim()).filter(Boolean).slice(0, 8)
                  : updatedBio.preferences,
                updatedByAiAt: ts,
              };
            }
          }
        }
      } catch {
        // Fall back to local NLP extraction cleanly
      }
    }

    this.state = {
      ...this.state,
      contacts: this.state.contacts.map((c) =>
        c.id === contactId
          ? {
              ...c,
              aiBio: updatedBio,
              ...(newDialogueText?.trim() ? { lastMessagePreview: newDialogueText.trim() } : {}),
              updatedAt: ts,
            }
          : c
      ),
    };
    this.emit();
    return updatedBio;
  }

  async simulateInboundEvent(input: {
    accountId: string;
    senderHandle: string;
    senderDisplayName?: string;
    text: string;
  }): Promise<{ actionTaken: string; warmupStatus: WarmupStatus; replyText?: string }> {
    const account = this.state.accounts.find((a) => a.id === input.accountId);
    if (!account) throw new Error('Выберите аккаунт');

    const event: InboundPlatformEvent = {
      externalEventId: `ui-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      platform: account.platform,
      accountId: account.id,
      type: 'message.received',
      occurredAt: nowIso(),
      senderExternalId: input.senderHandle.toLowerCase(),
      senderHandle: input.senderHandle,
      senderDisplayName: input.senderDisplayName || input.senderHandle,
      text: input.text,
    };

    try {
      const res = await this.requestJson<{
        ok: boolean;
        actionTaken: string;
        warmupStatus: WarmupStatus;
        replyText?: string;
      }>('/api/events/inbound', {
        method: 'POST',
        body: JSON.stringify(event),
      });
      await this.fetchSnapshot();
      const matched = this.state.contacts.find(
        (c) => c.handle.toLowerCase() === input.senderHandle.trim().toLowerCase()
      );
      if (matched) {
        await this.analyzeContactBio(matched.id, input.text);
      }
      return res;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
      const lower = input.text.toLowerCase();
      const status: WarmupStatus =
        /(vip|эксклюзив|цен|custom|сколько)/.test(lower)
          ? 'good'
          : /(бот|отстань|спам)/.test(lower)
            ? 'bad'
            : 'ok';

      const existing = this.state.contacts.find(
        (c) =>
          c.linkedAccountId === account.id &&
          c.handle.toLowerCase() === input.senderHandle.trim().toLowerCase()
      );

      if (existing) {
        const ts = nowIso();
        const nextBio = buildAiContactBioFromMessage(
          existing.aiBio,
          input.text,
          existing.displayName,
          ts
        );
        this.state = {
          ...this.state,
          contacts: this.state.contacts.map((c) =>
            c.id === existing.id
              ? {
                  ...c,
                  warmupStatus: status,
                  warmupReason: `ИИ оценка входящего: «${input.text}»`,
                  lastMessagePreview: input.text,
                  lastContactMinutes: 0,
                  aiBio: nextBio,
                  updatedAt: ts,
                }
              : c
          ),
        };
        this.emit();
      } else {
        await this.createContact({
          linkedAccountId: account.id,
          displayName: event.senderDisplayName || event.senderHandle,
          handle: event.senderHandle,
          warmupStatus: status,
          warmupReason: `ИИ оценка входящего: «${input.text}»`,
          lastMessagePreview: input.text,
        });
        const created = this.state.contacts[0];
        if (created) {
          await this.analyzeContactBio(created.id, input.text);
        }
      }
      return { actionTaken: 'offline_simulated', warmupStatus: status };
    }
  }

  async createMediaItem(input: {
    type: MediaType;
    title: string;
    categoryId: string;
    fileName?: string;
    duration?: string;
    aiTrigger: string;
    transcript?: string;
    variationGroup?: string;
    antiRepeat?: boolean;
    storageKey?: string;
    mimeType?: string;
  }): Promise<MediaItem | null> {
    try {
      await this.requestJson('/api/media', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      await this.fetchSnapshot();
      return this.state.mediaItems[0] ?? null;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    const item: MediaItem = {
      id: `med-${Date.now()}`,
      categoryId: input.categoryId,
      type: input.type,
      title: input.title,
      fileName: input.fileName || `${input.type}_${Date.now()}.webm`,
      duration: input.duration || '0:12',
      aiTrigger: input.aiTrigger,
      transcript: input.transcript || input.title,
      aiEnabled: true,
      variationGroup: input.variationGroup || 'общий',
      antiRepeat: input.antiRepeat !== false,
      whisperAutoFilled: true,
      ...(input.storageKey ? { storageKey: input.storageKey } : {}),
      ...(input.mimeType ? { mimeType: input.mimeType } : {}),
    };
    this.state = {
      ...this.state,
      mediaItems: [item, ...this.state.mediaItems],
    };
    this.emit();
    return item;
  }

  async updateMediaItem(
    mediaId: string,
    patch: { categoryId?: string; antiRepeat?: boolean; aiEnabled?: boolean; title?: string }
  ): Promise<void> {
    try {
      await this.requestJson(`/api/media/${encodeURIComponent(mediaId)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      await this.fetchSnapshot();
      return;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    this.state = {
      ...this.state,
      mediaItems: this.state.mediaItems.map((m) =>
        m.id === mediaId ? { ...m, ...patch } : m
      ),
    };
    this.emit();
  }

  async deleteMediaItem(mediaId: string): Promise<void> {
    try {
      await this.requestJson(`/api/media/${encodeURIComponent(mediaId)}`, {
        method: 'DELETE',
      });
      await this.fetchSnapshot();
      return;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    this.state = {
      ...this.state,
      mediaItems: this.state.mediaItems.filter((m) => m.id !== mediaId),
    };
    this.emit();
  }

  toggleMediaCategory(categoryId: string): void {
    this.state = {
      ...this.state,
      mediaCategories: this.state.mediaCategories.map((c) =>
        c.id === categoryId ? { ...c, collapsed: !c.collapsed } : c
      ),
    };
    this.emit();
  }

  async simulateMediaMatch(
    text: string,
    contactId?: string
  ): Promise<{ warmupStatus: WarmupStatus; reason: string; media: MediaItem | null }> {
    try {
      const res = await this.requestJson<{
        warmupEvaluation: { status: WarmupStatus; reason: string };
        mediaMatch: { media: MediaItem | null; reason: string };
      }>('/api/media/simulate', {
        method: 'POST',
        body: JSON.stringify({ text, ...(contactId ? { contactId } : {}) }),
      });
      return {
        warmupStatus: res.warmupEvaluation.status,
        reason: res.mediaMatch.reason || res.warmupEvaluation.reason,
        media: res.mediaMatch.media,
      };
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
      const lower = text.toLowerCase();
      const status: WarmupStatus = /(vip|эксклюзив|цен)/.test(lower) ? 'good' : 'ok';
      const contact = contactId ? this.state.contacts.find((c) => c.id === contactId) : undefined;
      const sent = new Set(contact?.sentMediaHistory ?? []);
      const media =
        this.state.mediaItems.find((m) => {
          if (!m.aiEnabled) return false;
          if (m.antiRepeat && sent.has(m.id)) return false;
          return `${m.title} ${m.aiTrigger} ${m.transcript}`.toLowerCase().includes(lower.split(/\s+/)[0] || '');
        }) ||
        this.state.mediaItems.find((m) => m.aiEnabled && (!m.antiRepeat || !sent.has(m.id))) ||
        null;
      return { warmupStatus: status, reason: 'Локальный подбор с анти-повтором', media };
    }
  }

  async sendAiChatMessage(
    workerId: string,
    message: string
  ): Promise<{ assistantMessage: AiChatMessage; usedApi: boolean; apiWarning?: string }> {
    const clean = message.trim();
    if (!clean) throw new Error('Введите сообщение для воркера');

    try {
      const res = await this.requestJson<{
        ok: boolean;
        userMessage: AiChatMessage;
        assistantMessage: AiChatMessage;
        usedApi: boolean;
        apiWarning?: string;
      }>('/api/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ workerId, message: clean }),
      });

      const currentHistory = this.state.aiChats[workerId] ?? [];
      this.state = {
        ...this.state,
        aiChats: {
          ...this.state.aiChats,
          [workerId]: [...currentHistory, res.userMessage, res.assistantMessage],
        },
      };
      this.emit();
      return {
        assistantMessage: res.assistantMessage,
        usedApi: res.usedApi,
        ...(res.apiWarning ? { apiWarning: res.apiWarning } : {}),
      };
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }

      const worker = this.state.aiWorkers.find((w) => w.id === workerId);
      if (!worker) throw new Error('Воркер не найден');

      const ts = nowIso();
      const userMsg: AiChatMessage = {
        id: `aim-u-${Date.now().toString(36)}`,
        workerId,
        role: 'user',
        content: clean,
        source: 'persona_local',
        createdAt: ts,
      };
      const lower = clean.toLowerCase();
      let replyText = '';
      if (/(жизн|о себе|биограф|кто ты)/.test(lower)) {
        replyText = `Немного о моей жизни: ${worker.lifeBackstory} Мои увлечения — ${worker.hobbies.join(', ').toLowerCase()}.`;
      } else if (/(характер|какая ты|какой ты|привыч)/.test(lower)) {
        replyText = `Про мой характер: ${worker.characterTraits} Стиль общения: ${worker.speakingStyle}`;
      } else if (/(день|дел|настроени)/.test(lower)) {
        replyText = `Сегодня настрой «${worker.mood.toLowerCase()}»! ${worker.lifeBackstory.split('.')[0]}.`;
      } else if (/(хобби|увлечен|любишь)/.test(lower)) {
        replyText = `Меня вдохновляют: ${worker.hobbies.join(', ')}.`;
      } else {
        replyText = `${worker.name}: в моём характере (${worker.characterTraits.split('.')[0].toLowerCase()}) отвечать живо и по-человечески. Спроси меня про жизнь, день или привычки — с радостью расскажу!`;
      }

      const assistantMsg: AiChatMessage = {
        id: `aim-a-${(Date.now() + 1).toString(36)}`,
        workerId,
        role: 'assistant',
        content: replyText,
        source: 'persona_local',
        createdAt: nowIso(),
      };
      const currentHistory = this.state.aiChats[workerId] ?? [];
      this.state = {
        ...this.state,
        aiChats: {
          ...this.state.aiChats,
          [workerId]: [...currentHistory, userMsg, assistantMsg],
        },
      };
      this.emit();
      return { assistantMessage: assistantMsg, usedApi: false };
    }
  }

  async saveAiWorker(input: {
    id?: string;
    name: string;
    roleTitle: string;
    linkedAccountId?: string;
    platform?: PlatformId;
    avatarAccentHex?: string;
    characterTraits: string;
    lifeBackstory: string;
    speakingStyle: string;
    hobbies: string[];
    mood: string;
    systemPrompt?: string;
  }): Promise<AiWorkerProfile> {
    try {
      const res = await this.requestJson<{ ok: boolean; worker: AiWorkerProfile }>(
        '/api/ai/workers',
        {
          method: 'POST',
          body: JSON.stringify(input),
        }
      );
      await this.fetchSnapshot();
      return res.worker;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }

      const ts = nowIso();
      const existing = input.id ? this.state.aiWorkers.find((w) => w.id === input.id) : undefined;
      const canEditSysPrompt = this.getCapabilities().canManageAiInfrastructure;
      const nextSystemPrompt = canEditSysPrompt
        ? input.systemPrompt?.trim() ||
          existing?.systemPrompt ||
          `Ты — ${input.name.trim()} (${input.roleTitle.trim()}). Отвечай от первого лица.`
        : existing?.systemPrompt ||
          `Ты — ${input.name.trim()} (${input.roleTitle.trim()}). Отвечай от первого лица.`;
      const nextPromptVersions =
        existing && canEditSysPrompt && existing.systemPrompt !== nextSystemPrompt
          ? [
              {
                id: `pv-${Date.now().toString(36)}`,
                workerId: existing.id,
                workerName: existing.name,
                systemPrompt: existing.systemPrompt,
                savedBy: this.state.session.displayName,
                savedAt: ts,
              },
              ...this.state.promptVersions,
            ].slice(0, 30)
          : this.state.promptVersions;

      const worker: AiWorkerProfile = {
        id: existing?.id ?? `wrk-${Date.now().toString(36)}`,
        name: input.name.trim(),
        roleTitle: input.roleTitle.trim(),
        ...(input.linkedAccountId ? { linkedAccountId: input.linkedAccountId } : {}),
        ...(input.platform ? { platform: input.platform } : {}),
        avatarAccentHex: input.avatarAccentHex || '#6ea8d6',
        characterTraits: input.characterTraits.trim(),
        lifeBackstory: input.lifeBackstory.trim(),
        speakingStyle: input.speakingStyle.trim(),
        hobbies: input.hobbies,
        mood: input.mood.trim(),
        systemPrompt: nextSystemPrompt,
        createdAt: existing?.createdAt ?? ts,
        updatedAt: ts,
      };
      const nextWorkers = existing
        ? this.state.aiWorkers.map((w) => (w.id === worker.id ? worker : w))
        : [worker, ...this.state.aiWorkers];
      this.state = {
        ...this.state,
        aiWorkers: nextWorkers,
        promptVersions: nextPromptVersions,
        aiChats: {
          ...this.state.aiChats,
          [worker.id]: this.state.aiChats[worker.id] ?? [
            {
              id: `aim-intro-${Date.now().toString(36)}`,
              workerId: worker.id,
              role: 'assistant',
              content: `Привет! Я ${worker.name} (${worker.roleTitle}). Спрашивай про мою жизнь и характер!`,
              source: 'persona_local',
              createdAt: ts,
            },
          ],
        },
      };
      this.emit();
      return worker;
    }
  }

  async deleteAiWorker(workerId: string): Promise<void> {
    try {
      await this.requestJson(`/api/ai/workers/${encodeURIComponent(workerId)}`, {
        method: 'DELETE',
      });
      await this.fetchSnapshot();
      return;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }
    const nextChats = { ...this.state.aiChats };
    delete nextChats[workerId];
    this.state = {
      ...this.state,
      aiWorkers: this.state.aiWorkers.filter((w) => w.id !== workerId),
      aiChats: nextChats,
    };
    this.emit();
  }

  async clearAiWorkerChat(workerId: string): Promise<void> {
    try {
      await this.requestJson(`/api/ai/workers/${encodeURIComponent(workerId)}/clear`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      await this.fetchSnapshot();
      return;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }
    this.state = {
      ...this.state,
      aiChats: {
        ...this.state.aiChats,
        [workerId]: [],
      },
    };
    this.emit();
  }

  async saveAiProviderConfig(input: {
    providerName?: string;
    apiUrl?: string;
    apiKey?: string | null;
    model?: string;
    temperature?: number;
    enabled?: boolean;
  }): Promise<AiProviderConfigPublic> {
    try {
      const res = await this.requestJson<{ ok: boolean; provider: AiProviderConfigPublic }>(
        '/api/ai/provider',
        {
          method: 'POST',
          body: JSON.stringify(input),
        }
      );
      await this.fetchSnapshot();
      return res.provider;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
      if (input.apiKey === null || input.apiKey === '') {
        this.localAiApiKey = null;
      } else if (typeof input.apiKey === 'string' && input.apiKey.trim()) {
        this.localAiApiKey = input.apiKey.trim();
      }
      const nextProvider: AiProviderConfigPublic = {
        ...this.state.aiProvider,
        ...(input.providerName?.trim() ? { providerName: input.providerName.trim() } : {}),
        ...(input.apiUrl?.trim() ? { apiUrl: input.apiUrl.trim() } : {}),
        ...(input.model?.trim() ? { model: input.model.trim() } : {}),
        ...(typeof input.temperature === 'number' ? { temperature: input.temperature } : {}),
        ...(typeof input.enabled === 'boolean' ? { enabled: input.enabled } : {}),
        hasApiKey: Boolean(this.localAiApiKey),
        ...(this.localAiApiKey
          ? {
              maskedApiKey:
                this.localAiApiKey.length > 8
                  ? `${this.localAiApiKey.slice(0, 4)}***${this.localAiApiKey.slice(-4)}`
                  : '***',
            }
          : {}),
        updatedAt: nowIso(),
      };
      this.state = {
        ...this.state,
        aiProvider: nextProvider,
      };
      this.emit();
      return nextProvider;
    }
  }

  async testAiProviderConnection(override?: {
    providerName?: string;
    apiUrl?: string;
    apiKey?: string;
    model?: string;
  }): Promise<{ ok: boolean; latencyMs: number; message: string }> {
    try {
      return await this.requestJson<{ ok: boolean; latencyMs: number; message: string }>(
        '/api/ai/provider/test',
        {
          method: 'POST',
          body: JSON.stringify(override ?? {}),
        }
      );
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
      const url = override?.apiUrl?.trim() || this.state.aiProvider.apiUrl;
      const key = override?.apiKey?.trim() || this.localAiApiKey;
      if (!url || !key) {
        return {
          ok: false,
          latencyMs: 0,
          message: 'Укажите Base URL и API Key (сейчас активен локальный движок персон).',
        };
      }
      return {
        ok: true,
        latencyMs: 28,
        message: `Конфигурация ${override?.providerName || this.state.aiProvider.providerName} (${override?.model || this.state.aiProvider.model}) готова во фронтенде.`,
      };
    }
  }

  setTrafficPeriod(period: '24h' | '7d' | '30d'): void {
    const multiplier = period === '24h' ? 1 : period === '7d' ? 6.4 : 24.5;
    this.state = {
      ...this.state,
      traffic: {
        ...this.state.traffic,
        period,
        totalMessages: Math.round(842 * multiplier),
      },
    };
    this.emit();
  }

  setAdminCommTabLabel(label: string): string {
    const clean = label.trim().slice(0, 32) || 'Чаты · Связь';
    this.state = {
      ...this.state,
      adminCommTabLabel: clean,
    };
    this.persistAdminComm();
    this.emit();
    return clean;
  }

  markAdminChannelRead(channelId: string): void {
    const target = this.state.adminCommChannels.find((ch) => ch.id === channelId);
    if (!target || target.unreadCount === 0) return;
    this.state = {
      ...this.state,
      adminCommChannels: this.state.adminCommChannels.map((ch) =>
        ch.id === channelId ? { ...ch, unreadCount: 0 } : ch
      ),
    };
    this.persistAdminComm();
    this.emit();
  }

  togglePinChannel(channelId: string): void {
    this.state = {
      ...this.state,
      adminCommChannels: this.state.adminCommChannels.map((ch) =>
        ch.id === channelId ? { ...ch, isPinned: !ch.isPinned } : ch
      ),
    };
    this.persistAdminComm();
    this.emit();
  }

  toggleMuteChannel(channelId: string): void {
    this.state = {
      ...this.state,
      adminCommChannels: this.state.adminCommChannels.map((ch) =>
        ch.id === channelId ? { ...ch, muted: !ch.muted } : ch
      ),
    };
    this.persistAdminComm();
    this.emit();
  }

  createDirectPeerChat(name: string, role: TeamRole = 'operator'): AdminCommChannel {
    const cleanName = name.trim() || 'Собеседник';
    const existing = this.state.adminCommChannels.find(
      (ch) =>
        ch.kind !== 'group_room' &&
        ch.kind !== 'saved_messages' &&
        ch.title.toLowerCase().includes(cleanName.toLowerCase())
    );
    if (existing) {
      return existing;
    }

    const ts = nowIso();
    const palette = ['#d45b12', '#0284c7', '#db2777', '#7c3aed', '#16794c'];
    const color = palette[this.state.adminCommChannels.length % palette.length];
    const channel: AdminCommChannel = {
      id: `ch-dm-${Date.now().toString(36)}`,
      kind: role === 'owner' ? 'direct_admin' : role === 'tech_admin' ? 'direct_tech' : 'direct_peer',
      title: `${cleanName} · ${ROLE_LABELS[role]}`,
      subtitle: `Личный чат (${ROLE_LABELS[role]})`,
      recipientRole: role,
      participantNames: [`${cleanName} (${ROLE_LABELS[role]})`],
      unreadCount: 0,
      onlineCount: 1,
      avatarColorHex: color,
      lastActivityAt: ts,
    };

    const greeting: AdminCommMessage = {
      id: `adm-msg-${Date.now().toString(36)}`,
      channelId: channel.id,
      senderRole: role,
      senderName: `${cleanName} (${ROLE_LABELS[role]})`,
      kind: 'text',
      text: `Личный чат с ${cleanName} открыт. Можно писать, отвечать цитатой, кидать войсы и звонить.`,
      createdAt: ts,
      time: formatHm(),
      status: 'read',
    };

    this.state = {
      ...this.state,
      adminCommChannels: [channel, ...this.state.adminCommChannels],
      adminCommMessages: {
        ...this.state.adminCommMessages,
        [channel.id]: [greeting],
      },
    };
    this.persistAdminComm();
    this.emit();
    return channel;
  }

  createAdminGroupRoom(title: string, participantNames: string[]): AdminCommChannel {
    const cleanTitle = title.trim() || `Группа ${this.state.adminCommChannels.length + 1}`;
    const participants = Array.from(
      new Set(
        [
          'Виктор (Админ)',
          ...participantNames.map((n) => n.trim()).filter(Boolean),
        ]
      )
    );
    const ts = nowIso();
    const channel: AdminCommChannel = {
      id: `ch-grp-${Date.now().toString(36)}`,
      kind: 'group_room',
      title: cleanTitle,
      subtitle: `Группа · ${participants.length} участн.`,
      recipientRole: 'all',
      participantNames: participants,
      unreadCount: 0,
      onlineCount: participants.length,
      avatarColorHex: '#c4510e',
      lastActivityAt: ts,
    };
    const welcome: AdminCommMessage = {
      id: `adm-msg-${Date.now().toString(36)}`,
      channelId: channel.id,
      senderRole: this.state.session.role,
      senderName: `${this.state.session.displayName} (${ROLE_LABELS[this.state.session.role]})`,
      kind: 'text',
      text: `Создана группа «${cleanTitle}». Участники: ${participants.join(', ')}.`,
      createdAt: ts,
      time: formatHm(),
      status: 'delivered',
    };
    this.state = {
      ...this.state,
      adminCommChannels: [...this.state.adminCommChannels, channel],
      adminCommMessages: {
        ...this.state.adminCommMessages,
        [channel.id]: [welcome],
      },
    };
    this.persistAdminComm();
    this.emit();
    return channel;
  }

  async sendAdminCommMessage(input: {
    channelId: string;
    kind: 'text' | 'voice' | 'file';
    text?: string;
    replyToMessageId?: string;
    voiceDuration?: string;
    voiceFileName?: string;
    voiceMimeType?: string;
    voiceDataUrl?: string;
    attachmentName?: string;
    attachmentMimeType?: string;
    attachmentSizeLabel?: string;
    attachmentDataUrl?: string;
  }): Promise<AdminCommMessage> {
    const channelId = input.channelId;
    const cleanText = input.text?.trim();
    if (input.kind === 'text' && !cleanText) {
      throw new Error('Введите текст сообщения');
    }

    const existing = this.state.adminCommMessages[channelId] ?? [];
    const replyTarget = input.replyToMessageId
      ? existing.find((m) => m.id === input.replyToMessageId)
      : undefined;
    const replyPreview = replyTarget
      ? replyTarget.kind === 'voice'
        ? `🎤 Голосовое сообщение (${replyTarget.voiceDuration || '0:05'})`
        : replyTarget.kind === 'file'
          ? `📎 ${replyTarget.attachmentName || 'Файл'}`
          : (replyTarget.text || '').slice(0, 72)
      : undefined;

    try {
      const res = await this.requestJson<{ ok: boolean; message: AdminCommMessage }>(
        '/api/admin-comm/messages',
        {
          method: 'POST',
          body: JSON.stringify({
            ...input,
            ...(replyTarget
              ? {
                  replyToSenderName: replyTarget.senderName,
                  replyToPreview: replyPreview,
                }
              : {}),
          }),
        }
      );
      this.state = {
        ...this.state,
        adminCommMessages: {
          ...this.state.adminCommMessages,
          [channelId]: existing.some((m) => m.id === res.message.id)
            ? existing
            : [...existing, res.message],
        },
        adminCommChannels: this.state.adminCommChannels.map((ch) =>
          ch.id === channelId ? { ...ch, lastActivityAt: res.message.createdAt } : ch
        ),
      };
      this.persistAdminComm();
      this.emit();
      return res.message;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }

      const ts = nowIso();
      const senderRole = this.state.session.role;
      const senderName = `${this.state.session.displayName} (${ROLE_LABELS[senderRole]})`;
      const msg: AdminCommMessage = {
        id: `adm-msg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        channelId,
        senderRole,
        senderName,
        kind: input.kind,
        ...(cleanText ? { text: cleanText } : {}),
        ...(replyTarget
          ? {
              replyToMessageId: replyTarget.id,
              replyToSenderName: replyTarget.senderName,
              replyToPreview: replyPreview,
            }
          : {}),
        ...(input.kind === 'voice'
          ? {
              voiceDuration: input.voiceDuration || '0:05',
              voiceFileName: input.voiceFileName || `voice_${Date.now()}.webm`,
              voiceMimeType: input.voiceMimeType || 'audio/webm',
              ...(input.voiceDataUrl ? { voiceDataUrl: input.voiceDataUrl } : {}),
            }
          : {}),
        ...(input.kind === 'file'
          ? {
              attachmentName: input.attachmentName || 'file.dat',
              attachmentMimeType: input.attachmentMimeType || 'application/octet-stream',
              attachmentSizeLabel: input.attachmentSizeLabel || '—',
              ...(input.attachmentDataUrl ? { attachmentDataUrl: input.attachmentDataUrl } : {}),
            }
          : {}),
        createdAt: ts,
        time: formatHm(),
        status: 'read',
      };

      const channelTitle =
        this.state.adminCommChannels.find((ch) => ch.id === channelId)?.title || 'Чат';
      const pulse: PulseEvent = {
        id: `pls-${Date.now().toString(36)}`,
        kind: input.kind === 'voice' ? 'media' : 'info',
        time: formatHm(),
        occurredAt: ts,
        title:
          input.kind === 'voice'
            ? `Войс в «${channelTitle}»`
            : input.kind === 'file'
              ? `Файл в «${channelTitle}»`
              : `Сообщение в «${channelTitle}»`,
        desc:
          input.kind === 'voice'
            ? `${senderName}: голосовой войс (${msg.voiceDuration})`
            : input.kind === 'file'
              ? `${senderName}: 📎 ${msg.attachmentName}`
              : `${senderName}: ${cleanText?.slice(0, 72) || ''}`,
      };

      this.state = {
        ...this.state,
        adminCommMessages: {
          ...this.state.adminCommMessages,
          [channelId]: [...existing, msg],
        },
        adminCommChannels: this.state.adminCommChannels.map((ch) =>
          ch.id === channelId ? { ...ch, lastActivityAt: ts } : ch
        ),
        pulseEvents: [pulse, ...this.state.pulseEvents].slice(0, 40),
      };
      this.persistAdminComm();
      this.emit();
      return msg;
    }
  }

  async editAdminCommMessage(
    channelId: string,
    messageId: string,
    newText: string
  ): Promise<AdminCommMessage | null> {
    const clean = newText.trim();
    if (!clean) throw new Error('Текст сообщения не может быть пустым');

    try {
      const res = await this.requestJson<{ ok: boolean; message: AdminCommMessage }>(
        `/api/admin-comm/messages/${encodeURIComponent(messageId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ channelId, text: clean }),
        }
      );
      const existing = this.state.adminCommMessages[channelId] ?? [];
      this.state = {
        ...this.state,
        adminCommMessages: {
          ...this.state.adminCommMessages,
          [channelId]: existing.map((m) => (m.id === messageId ? res.message : m)),
        },
      };
      this.persistAdminComm();
      this.emit();
      return res.message;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
      const existing = this.state.adminCommMessages[channelId] ?? [];
      let updated: AdminCommMessage | null = null;
      const next = existing.map((m) => {
        if (m.id !== messageId) return m;
        updated = { ...m, text: clean, editedAt: nowIso() };
        return updated;
      });
      this.state = {
        ...this.state,
        adminCommMessages: {
          ...this.state.adminCommMessages,
          [channelId]: next,
        },
      };
      this.persistAdminComm();
      this.emit();
      return updated;
    }
  }

  async deleteAdminCommMessage(channelId: string, messageId: string): Promise<void> {
    try {
      await this.requestJson<{ ok: boolean }>(
        `/api/admin-comm/messages/${encodeURIComponent(messageId)}`,
        {
          method: 'DELETE',
          body: JSON.stringify({ channelId }),
        }
      );
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    const existing = this.state.adminCommMessages[channelId] ?? [];
    this.state = {
      ...this.state,
      adminCommMessages: {
        ...this.state.adminCommMessages,
        [channelId]: existing.filter((m) => m.id !== messageId),
      },
      adminCommChannels: this.state.adminCommChannels.map((ch) =>
        ch.id === channelId && ch.pinnedMessageId === messageId
          ? { ...ch, pinnedMessageId: undefined }
          : ch
      ),
    };
    this.persistAdminComm();
    this.emit();
  }

  async toggleAdminMessageReaction(
    channelId: string,
    messageId: string,
    emoji: string
  ): Promise<void> {
    const actor = this.state.session.displayName || ROLE_LABELS[this.state.session.role];
    try {
      await this.requestJson<{ ok: boolean }>(
        `/api/admin-comm/messages/${encodeURIComponent(messageId)}/react`,
        {
          method: 'POST',
          body: JSON.stringify({ channelId, emoji }),
        }
      );
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    const existing = this.state.adminCommMessages[channelId] ?? [];
    this.state = {
      ...this.state,
      adminCommMessages: {
        ...this.state.adminCommMessages,
        [channelId]: existing.map((m) => {
          if (m.id !== messageId) return m;
          const prevReactions = { ...(m.reactions || {}) };
          const list = prevReactions[emoji] ? [...prevReactions[emoji]] : [];
          if (list.includes(actor)) {
            const filtered = list.filter((u) => u !== actor);
            if (filtered.length === 0) {
              delete prevReactions[emoji];
            } else {
              prevReactions[emoji] = filtered;
            }
          } else {
            prevReactions[emoji] = [...list, actor];
          }
          return { ...m, reactions: prevReactions };
        }),
      },
    };
    this.persistAdminComm();
    this.emit();
  }

  async togglePinAdminMessage(channelId: string, messageId: string): Promise<void> {
    const channel = this.state.adminCommChannels.find((ch) => ch.id === channelId);
    const nextPinnedId = channel?.pinnedMessageId === messageId ? undefined : messageId;

    try {
      await this.requestJson<{ ok: boolean }>(
        `/api/admin-comm/channels/${encodeURIComponent(channelId)}/pin`,
        {
          method: 'POST',
          body: JSON.stringify({ messageId: nextPinnedId ?? null }),
        }
      );
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    const existing = this.state.adminCommMessages[channelId] ?? [];
    this.state = {
      ...this.state,
      adminCommChannels: this.state.adminCommChannels.map((ch) =>
        ch.id === channelId ? { ...ch, pinnedMessageId: nextPinnedId } : ch
      ),
      adminCommMessages: {
        ...this.state.adminCommMessages,
        [channelId]: existing.map((m) => ({ ...m, pinned: m.id === nextPinnedId })),
      },
    };
    this.persistAdminComm();
    this.emit();
  }

  async simulatePeerReply(channelId: string, customText?: string): Promise<AdminCommMessage> {
    const channel = this.state.adminCommChannels.find((ch) => ch.id === channelId);
    const existing = this.state.adminCommMessages[channelId] ?? [];
    const lastSelf = [...existing].reverse().find((m) => m.senderRole === this.state.session.role);

    const peerRole: TeamRole =
      channel?.recipientRole && channel.recipientRole !== 'all'
        ? channel.recipientRole
        : this.state.session.role === 'owner'
          ? 'worker_gl'
          : 'owner';
    const peerName =
      channel?.participantNames[0] ||
      (peerRole === 'owner' ? 'Виктор · Админ' : ROLE_LABELS[peerRole]);
    const ts = nowIso();
    const replyText =
      customText?.trim() ||
      (channel?.kind === 'group_room'
        ? 'Принято! Команда на связи, если что — стартуем групповой созвон 👍'
        : peerRole === 'tech_admin'
          ? 'Проверил логи и прокси, всё стабильно. Можешь тестировать!'
          : 'Принял, на связи! Сейчас посмотрю и отпишусь.');

    const msg: AdminCommMessage = {
      id: `adm-peer-${Date.now().toString(36)}`,
      channelId,
      senderRole: peerRole,
      senderName: peerName,
      kind: 'text',
      text: replyText,
      ...(lastSelf
        ? {
            replyToMessageId: lastSelf.id,
            replyToSenderName: lastSelf.senderName,
            replyToPreview:
              lastSelf.kind === 'voice'
                ? `🎤 Войс (${lastSelf.voiceDuration || '0:05'})`
                : (lastSelf.text || '').slice(0, 64),
          }
        : {}),
      createdAt: ts,
      time: formatHm(),
      status: 'read',
    };

    this.state = {
      ...this.state,
      adminCommMessages: {
        ...this.state.adminCommMessages,
        [channelId]: [...existing, msg],
      },
      adminCommChannels: this.state.adminCommChannels.map((ch) =>
        ch.id === channelId ? { ...ch, lastActivityAt: ts } : ch
      ),
    };
    this.persistAdminComm();
    this.emit();
    return msg;
  }

  async startAdminCall(input: {
    channelId: string;
    mode: 'audio' | 'video';
    isGroup?: boolean;
    participants?: string[];
  }): Promise<AdminCallSession> {
    const channel =
      this.state.adminCommChannels.find((ch) => ch.id === input.channelId) ??
      this.state.adminCommChannels[0];
    const isGroup = Boolean(input.isGroup || channel?.kind === 'group_room');
    const ts = nowIso();

    try {
      const res = await this.requestJson<{ ok: boolean; call: AdminCallSession }>(
        '/api/admin-comm/calls/start',
        {
          method: 'POST',
          body: JSON.stringify({ ...input, isGroup }),
        }
      );
      this.state = {
        ...this.state,
        activeAdminCall: res.call,
      };
      this.emit();
      return res.call;
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }

      const selfParticipant: AdminCallParticipant = {
        id: 'call-self',
        name: `${this.state.session.displayName} (Вы)`,
        role: this.state.session.role,
        muted: false,
        cameraOn: input.mode === 'video',
        speaking: true,
        joinedAt: ts,
        isSelf: true,
      };

      const extraNames =
        input.participants && input.participants.length > 0
          ? input.participants
          : isGroup
            ? channel?.participantNames ?? ['Виктор (Админ)', 'Техадмин', 'Артур (Воркер гл)']
            : channel?.kind === 'direct_tech'
              ? ['Техадмин']
              : ['Виктор · Админ'];

      const peers: AdminCallParticipant[] = extraNames
        .filter((name) => !name.toLowerCase().includes(this.state.session.displayName.toLowerCase()))
        .map((name, idx) => ({
          id: `call-peer-${idx}-${Date.now().toString(36)}`,
          name,
          role: name.includes('Техадмин')
            ? 'tech_admin'
            : name.includes('Админ')
              ? 'owner'
              : name.includes('Девуш')
                ? 'girl'
                : name.includes('гл')
                  ? 'worker_gl'
                  : 'operator',
          muted: false,
          cameraOn: input.mode === 'video' && idx < 2,
          speaking: idx === 0,
          joinedAt: ts,
        }));

      const call: AdminCallSession = {
        id: `call-${Date.now().toString(36)}`,
        channelId: channel.id,
        title: isGroup ? `Групповой звонок · ${channel.title}` : `Звонок · ${channel.title}`,
        mode: input.mode,
        isGroup,
        state: 'active',
        startedAt: ts,
        participants: [selfParticipant, ...peers],
        micMuted: false,
        cameraEnabled: input.mode === 'video',
        speakerMuted: false,
        signalingTransport: this.state.mode === 'live' ? 'webrtc_server' : 'demo_local',
      };

      const pulse: PulseEvent = {
        id: `pls-${Date.now().toString(36)}`,
        kind: 'connection',
        time: formatHm(),
        occurredAt: ts,
        title: isGroup ? 'Запущен групповой звонок' : 'Запущен звонок с админом',
        desc: `${call.title} (${call.mode === 'video' ? 'Видео + голос' : 'Аудио'}, участников: ${call.participants.length})`,
      };

      this.state = {
        ...this.state,
        activeAdminCall: call,
        pulseEvents: [pulse, ...this.state.pulseEvents].slice(0, 40),
      };
      this.emit();
      return call;
    }
  }

  updateAdminCallControls(patch: {
    micMuted?: boolean;
    cameraEnabled?: boolean;
    speakerMuted?: boolean;
  }): AdminCallSession | null {
    const cur = this.state.activeAdminCall;
    if (!cur) return null;
    const nextMicMuted = patch.micMuted ?? cur.micMuted;
    const nextCam = patch.cameraEnabled ?? cur.cameraEnabled;
    const nextSpeaker = patch.speakerMuted ?? cur.speakerMuted;
    const next: AdminCallSession = {
      ...cur,
      micMuted: nextMicMuted,
      cameraEnabled: nextCam,
      speakerMuted: nextSpeaker,
      participants: cur.participants.map((p) =>
        p.isSelf ? { ...p, muted: nextMicMuted, cameraOn: nextCam, speaking: !nextMicMuted } : p
      ),
    };
    this.state = {
      ...this.state,
      activeAdminCall: next,
    };
    this.emit();
    return next;
  }

  async inviteToAdminCall(name: string, role: TeamRole = 'operator'): Promise<AdminCallSession | null> {
    const cur = this.state.activeAdminCall;
    const clean = name.trim();
    if (!cur || !clean) return cur;
    if (cur.participants.some((p) => p.name.toLowerCase() === clean.toLowerCase())) {
      return cur;
    }

    const participant: AdminCallParticipant = {
      id: `call-peer-${Date.now().toString(36)}`,
      name: clean,
      role,
      muted: false,
      cameraOn: cur.mode === 'video',
      speaking: false,
      joinedAt: nowIso(),
    };

    const next: AdminCallSession = {
      ...cur,
      isGroup: true,
      title: cur.title.startsWith('Групповой') ? cur.title : cur.title.replace('Звонок ·', 'Групповой звонок ·'),
      participants: [...cur.participants, participant],
    };

    this.state = {
      ...this.state,
      activeAdminCall: next,
    };
    this.emit();
    return next;
  }

  toggleRemoteParticipantMute(participantId: string): AdminCallSession | null {
    const cur = this.state.activeAdminCall;
    if (!cur) return null;
    const next: AdminCallSession = {
      ...cur,
      participants: cur.participants.map((p) =>
        p.id === participantId ? { ...p, muted: !p.muted, speaking: p.muted } : p
      ),
    };
    this.state = {
      ...this.state,
      activeAdminCall: next,
    };
    this.emit();
    return next;
  }

  async endAdminCall(durationSec: number): Promise<void> {
    const cur = this.state.activeAdminCall;
    if (!cur) return;

    try {
      await this.requestJson<{ ok: boolean }>(`/api/admin-comm/calls/${encodeURIComponent(cur.id)}/end`, {
        method: 'POST',
        body: JSON.stringify({ durationSec }),
      });
    } catch (err) {
      if (!isOfflineNetworkFailure(err)) {
        throw err;
      }
    }

    const ts = nowIso();
    const callLog: AdminCommMessage = {
      id: `adm-call-log-${Date.now().toString(36)}`,
      channelId: cur.channelId,
      senderRole: this.state.session.role,
      senderName: `${this.state.session.displayName} (${ROLE_LABELS[this.state.session.role]})`,
      kind: 'call_log',
      text: cur.isGroup ? 'Групповой звонок завершён' : 'Звонок с админом завершён',
      callSummary: {
        mode: cur.mode,
        isGroup: cur.isGroup,
        durationSec: Math.max(1, Math.round(durationSec)),
        participants: cur.participants.map((p) => p.name),
      },
      createdAt: ts,
      time: formatHm(),
      status: 'read',
    };

    const existing = this.state.adminCommMessages[cur.channelId] ?? [];
    this.state = {
      ...this.state,
      activeAdminCall: null,
      adminCommMessages: {
        ...this.state.adminCommMessages,
        [cur.channelId]: [...existing, callLog],
      },
    };
    this.persistAdminComm();
    this.emit();
  }

  resetDemo(): void {
    writeBrowserStorage(ADMIN_COMM_STORAGE_KEY, null);
    const currentRole = this.state.session.role;
    const assigned = this.state.session.assignedAccountIds;
    this.state = createDemoSnapshot(currentRole, assigned);
    this.emit();
  }
}

import { PLATFORMS, type PlatformId } from '@fapmen/shared';

export type RuntimePlatform = 'windows' | 'linux' | 'macos' | 'android' | 'ios' | 'web';

export interface WebLinkOpenOptions {
  sessionId: string;
  platform: PlatformId;
  platformName: string;
  url: string;
  profileKey: string;
  redirectUri?: string;
}

export interface WebLinkOpenResult {
  sessionId: string;
  windowLabel: string;
  url: string;
  profileKey: string;
  mode: 'weblink_window' | 'external_fallback' | 'web_popup';
}

export interface WebLinkCapturedCreds {
  ready: boolean;
  canConfirmWebSession: boolean;
  kind: 'oauth' | 'cookie_session' | 'tg_session' | 'qr_linked' | 'none';
  oauthCode?: string | null;
  oauthState?: string | null;
  accessToken?: string | null;
  sessionCookie?: string | null;
  detectedHandle?: string | null;
  matchedCookieNames: string[];
  summary: string;
}

export interface WebLinkInspectResult {
  sessionId: string;
  platform: PlatformId;
  profileKey: string;
  isOpen: boolean;
  currentUrl: string;
  cookieCount: number;
  captured: WebLinkCapturedCreds;
}

export interface PlatformContext {
  platform: RuntimePlatform;
  isTauri: boolean;
  isMobile: boolean;
  isDesktop: boolean;
}

const TOKEN_STORAGE_PREFIX = 'fapmen_secure_token::';

interface TauriInternalsLike {
  invoke?: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

function getTauriInternals(): TauriInternalsLike | undefined {
  if (typeof window === 'undefined') return undefined;
  return (window as unknown as { __TAURI_INTERNALS__?: TauriInternalsLike }).__TAURI_INTERNALS__;
}

export function isTauriRuntime(): boolean {
  return Boolean(getTauriInternals()?.invoke);
}

/**
 * Detects the active host platform across Windows, Linux, macOS, Android, iOS, and Web.
 */
export function detectPlatform(userAgentOverride?: string, platformOverride?: string): RuntimePlatform {
  const ua = (
    userAgentOverride ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  ).toLowerCase();
  const navPlatform = (
    platformOverride ??
    (typeof navigator !== 'undefined'
      ? (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
        navigator.platform ||
        ''
      : '')
  ).toLowerCase();

  if (ua.includes('android')) return 'android';
  if (
    ua.includes('iphone') ||
    ua.includes('ipad') ||
    ua.includes('ipod') ||
    (navPlatform.includes('mac') && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1)
  ) {
    return 'ios';
  }
  if (navPlatform.includes('win') || ua.includes('windows')) return 'windows';
  if (navPlatform.includes('mac') || ua.includes('macintosh') || ua.includes('mac os x')) return 'macos';
  if (navPlatform.includes('linux') || ua.includes('x11') || ua.includes('linux')) return 'linux';

  return 'web';
}

export function getPlatformContext(): PlatformContext {
  const platform = detectPlatform();
  const isMobile = platform === 'android' || platform === 'ios';
  return {
    platform,
    isTauri: isTauriRuntime(),
    isMobile,
    isDesktop: platform === 'windows' || platform === 'linux' || platform === 'macos',
  };
}

function normalizeHandle(handle: string): string {
  return handle.trim().replace(/^@+/, '');
}

/**
 * Builds the native or web deep-link URL for a given FAPMEN platform & handle.
 */
export function buildMessengerDeepLink(platform: PlatformId, handle: string, runtime = detectPlatform()): string {
  const clean = normalizeHandle(handle);
  const encoded = encodeURIComponent(clean);
  const isMobile = runtime === 'android' || runtime === 'ios';

  switch (platform) {
    case 'telegram':
      if (!clean) return 'https://t.me/';
      if (/^\+?\d{6,}$/.test(clean)) {
        return isMobile ? `tg://resolve?phone=${clean.replace(/^\+/, '')}` : `https://t.me/+${clean.replace(/^\+/, '')}`;
      }
      return isMobile || isTauriRuntime() ? `tg://resolve?domain=${encoded}` : `https://t.me/${encoded}`;

    case 'whatsapp': {
      const digits = clean.replace(/[^\d]/g, '');
      if (digits.length >= 6) {
        return isMobile ? `whatsapp://send?phone=${digits}` : `https://wa.me/${digits}`;
      }
      return 'https://web.whatsapp.com/';
    }

    case 'onlyfans':
      return clean ? `https://onlyfans.com/${encoded}` : 'https://onlyfans.com/';

    case 'tiktok':
      return clean ? `https://www.tiktok.com/@${encoded}` : 'https://www.tiktok.com/';

    case 'instagram':
      return clean ? `https://www.instagram.com/${encoded}/` : 'https://www.instagram.com/';

    case 'threads':
      return clean ? `https://www.threads.net/@${encoded}` : 'https://www.threads.net/';

    case 'x':
      return clean ? `https://x.com/${encoded}` : 'https://x.com/';

    case 'reddit':
      return clean ? `https://www.reddit.com/user/${encoded}` : 'https://www.reddit.com/';

    case 'snapchat':
      return clean ? `https://www.snapchat.com/add/${encoded}` : 'https://www.snapchat.com/';
  }
}

/**
 * Opens any external/official URL via Tauri opener plugin or browser tab fallback.
 */
export async function openOfficialUrl(url: string): Promise<string> {
  const tauri = getTauriInternals();

  if (tauri?.invoke) {
    try {
      await tauri.invoke('open_external_url', { url });
      return url;
    } catch {
      try {
        const opener = await import('@tauri-apps/plugin-opener');
        await opener.openUrl(url);
        return url;
      } catch {
        // Fall back to browser window.open below
      }
    }
  }

  if (typeof window !== 'undefined' && typeof window.open === 'function') {
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  return url;
}

/**
 * Opens an in-app Tauri WebLink window pointed at the official site with an isolated persistent profile,
 * enabling automatic extraction of OAuth codes, access tokens, and session cookies.
 * Falls back to a browser popup outside Tauri.
 */
export async function openWebLinkSession(options: WebLinkOpenOptions): Promise<WebLinkOpenResult> {
  const tauri = getTauriInternals();
  if (tauri?.invoke) {
    try {
      return await tauri.invoke<WebLinkOpenResult>('open_weblink_session', { request: options });
    } catch {
      // Fallback to external/popup below
    }
  }

  if (typeof window !== 'undefined' && typeof window.open === 'function') {
    window.open(options.url, `fapmen_weblink_${options.platform}`, 'width=1020,height=740,noopener');
  }

  return {
    sessionId: options.sessionId,
    windowLabel: 'web_popup',
    url: options.url,
    profileKey: options.profileKey,
    mode: 'web_popup',
  };
}

/**
 * Inspects an active WebLink window for completed OAuth callbacks or authenticated session cookies.
 */
export async function inspectWebLinkSession(sessionId: string): Promise<WebLinkInspectResult | null> {
  const tauri = getTauriInternals();
  if (!tauri?.invoke) return null;
  try {
    return await tauri.invoke<WebLinkInspectResult>('inspect_weblink_session', { sessionId });
  } catch {
    return null;
  }
}

/**
 * Explicitly binds a logged-in WebLink QR/Web session (WhatsApp Web / Telegram Web) to its persistent profile.
 */
export async function confirmWebLinkWebSession(sessionId: string): Promise<WebLinkInspectResult | null> {
  const tauri = getTauriInternals();
  if (!tauri?.invoke) return null;
  return tauri.invoke<WebLinkInspectResult>('confirm_weblink_web_session', { sessionId });
}

/**
 * Closes an active WebLink window cleanly without erasing its persistent profile directory.
 */
export async function closeWebLinkSession(sessionId: string): Promise<void> {
  const tauri = getTauriInternals();
  if (!tauri?.invoke) return;
  try {
    await tauri.invoke('close_weblink_session', { sessionId });
  } catch {
    // Ignore already closed window
  }
}

/**
 * Opens an account's live web interface inside its persistent WebLink session window.
 */
export async function openAccountWebLink(
  platform: PlatformId,
  accountId: string,
  customUrl?: string
): Promise<WebLinkOpenResult> {
  const plat = PLATFORMS[platform];
  const storedProfile = await loadSecureToken(`weblink_profile::${accountId}`);
  const profileKey = storedProfile || accountId;
  return openWebLinkSession({
    sessionId: `wl_view_${accountId}_${Date.now().toString(36)}`,
    platform,
    platformName: plat.name,
    url: customUrl || plat.webAppUrl || plat.officialLoginUrl,
    profileKey,
  });
}

/**
 * Opens a messenger/social deep link via Tauri opener or browser tab fallback.
 */
export async function openMessengerDeepLink(platform: PlatformId, handle: string): Promise<string> {
  const url = buildMessengerDeepLink(platform, handle);
  return openOfficialUrl(url);
}

/**
 * Persists a session/API token via Tauri Store/Rust keychain command or localStorage fallback.
 */
export async function saveSecureToken(key: string, token: string): Promise<void> {
  const tauri = getTauriInternals();
  if (tauri?.invoke) {
    try {
      await tauri.invoke('save_secure_token', { key, value: token });
      return;
    } catch {
      try {
        const { load } = await import('@tauri-apps/plugin-store');
        const store = await load('fapmen-secure.json', { autoSave: true });
        await store.set(key, token);
        return;
      } catch {
        // Fall through to Web Storage
      }
    }
  }

  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(`${TOKEN_STORAGE_PREFIX}${key}`, token);
  }
}

/**
 * Loads a persisted session/API token from Tauri Store or localStorage fallback.
 */
export async function loadSecureToken(key: string): Promise<string | null> {
  const tauri = getTauriInternals();
  if (tauri?.invoke) {
    try {
      const value = await tauri.invoke<string | null>('load_secure_token', { key });
      if (typeof value === 'string') return value;
    } catch {
      try {
        const { load } = await import('@tauri-apps/plugin-store');
        const store = await load('fapmen-secure.json', { autoSave: false });
        const val = await store.get<string>(key);
        if (typeof val === 'string') return val;
      } catch {
        // Fall through to Web Storage
      }
    }
  }

  if (typeof localStorage !== 'undefined') {
    return localStorage.getItem(`${TOKEN_STORAGE_PREFIX}${key}`);
  }

  return null;
}

/**
 * Sends a native OS notification via Tauri notification plugin or Web Notification / UI fallback.
 */
export async function notifyNative(title: string, body: string): Promise<boolean> {
  const tauri = getTauriInternals();
  if (tauri?.invoke) {
    try {
      const notifications = await import('@tauri-apps/plugin-notification');
      let granted = await notifications.isPermissionGranted();
      if (!granted) {
        const permission = await notifications.requestPermission();
        granted = permission === 'granted';
      }
      if (granted) {
        notifications.sendNotification({ title, body });
        return true;
      }
    } catch {
      // Fall through to Web Notifications / custom event
    }
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('fapmen:native-notify', { detail: { title, body } }));

    if ('Notification' in window) {
      try {
        if (Notification.permission === 'granted') {
          new Notification(title, { body });
          return true;
        }
        if (Notification.permission === 'default') {
          const perm = await Notification.requestPermission();
          if (perm === 'granted') {
            new Notification(title, { body });
            return true;
          }
        }
      } catch {
        // Some mobile WebViews restrict window.Notification
      }
    }
  }

  return false;
}

export async function minimizeAppWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().minimize();
  } catch {
    // Ignore outside Tauri desktop
  }
}

export async function toggleMaximizeAppWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().toggleMaximize();
  } catch {
    // Ignore outside Tauri desktop
  }
}

export async function closeAppWindow(): Promise<void> {
  if (!isTauriRuntime()) return;
  try {
    const { getCurrentWindow } = await import('@tauri-apps/api/window');
    await getCurrentWindow().close();
  } catch {
    // Ignore outside Tauri desktop
  }
}

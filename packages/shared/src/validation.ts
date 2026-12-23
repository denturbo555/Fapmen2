import {
  AUTH_METHODS,
  MEDIA_TYPES,
  PLATFORM_IDS,
  WARMUP_STATUSES,
  type AccountCredentialsInput,
  type InboundEventType,
  type InboundPlatformEvent,
  type MediaItem,
  type PlatformId,
  type WarmupStatus,
} from './models.ts';

export interface ValidationErrorDetail {
  field: string;
  message: string;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: ValidationErrorDetail[] };

export interface WarmupUpdateInput {
  contactId: string;
  warmupStatus: WarmupStatus;
  warmupReason: string;
  aiPaused?: boolean;
}

const INBOUND_EVENT_TYPES: readonly InboundEventType[] = [
  'message.received',
  'reaction.received',
  'follow.received',
  'account.status_changed',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isOneOf<T extends string>(value: unknown, allowed: readonly T[]): value is T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value);
}

function isValidIsoTimestamp(value: unknown): value is string {
  if (!isNonEmptyString(value)) return false;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}

export function isPlatformId(value: unknown): value is PlatformId {
  return isOneOf(value, PLATFORM_IDS);
}

export function validateAccountInput(input: unknown): ValidationResult<AccountCredentialsInput> {
  if (!isRecord(input)) {
    return {
      ok: false,
      errors: [{ field: '$', message: 'Account input must be an object' }],
    };
  }

  const errors: ValidationErrorDetail[] = [];

  if (!isPlatformId(input.platform)) {
    errors.push({
      field: 'platform',
      message: `platform must be one of: ${PLATFORM_IDS.join(', ')}`,
    });
  }

  if (!isNonEmptyString(input.name)) {
    errors.push({ field: 'name', message: 'name must be a non-empty string' });
  }

  if (!isNonEmptyString(input.handle)) {
    errors.push({ field: 'handle', message: 'handle must be a non-empty string' });
  }

  if (input.authMethod !== undefined && !isOneOf(input.authMethod, AUTH_METHODS)) {
    errors.push({
      field: 'authMethod',
      message: `authMethod must be one of: ${AUTH_METHODS.join(', ')}`,
    });
  }

  if (input.apiId !== undefined && (typeof input.apiId !== 'number' || !Number.isInteger(input.apiId) || input.apiId <= 0)) {
    errors.push({ field: 'apiId', message: 'apiId must be a positive integer' });
  }

  const optionalStrings = [
    'botToken',
    'apiHash',
    'phoneNumber',
    'phoneNumberId',
    'accessToken',
    'refreshToken',
    'oauthCode',
    'oauthRedirectUri',
    'clientId',
    'clientSecret',
    'expiresAt',
    'scope',
    'externalUserId',
    'sessionCookie',
    'userAgent',
    'proxy',
    'weblinkProfileKey',
  ] as const;

  for (const field of optionalStrings) {
    const val = input[field];
    if (val !== undefined && !isNonEmptyString(val)) {
      errors.push({ field, message: `${field} must be a non-empty string when provided` });
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      ...(input as unknown as AccountCredentialsInput),
      name: (input.name as string).trim(),
      handle: (input.handle as string).trim(),
    },
  };
}

export function validateInboundEvent(input: unknown): ValidationResult<InboundPlatformEvent> {
  if (!isRecord(input)) {
    return {
      ok: false,
      errors: [{ field: '$', message: 'Inbound event must be an object' }],
    };
  }

  const errors: ValidationErrorDetail[] = [];

  if (!isNonEmptyString(input.externalEventId)) {
    errors.push({ field: 'externalEventId', message: 'externalEventId must be a non-empty string' });
  }

  if (!isPlatformId(input.platform)) {
    errors.push({
      field: 'platform',
      message: `platform must be one of: ${PLATFORM_IDS.join(', ')}`,
    });
  }

  if (!isNonEmptyString(input.accountId)) {
    errors.push({ field: 'accountId', message: 'accountId must be a non-empty string' });
  }

  if (!isOneOf(input.type, INBOUND_EVENT_TYPES)) {
    errors.push({
      field: 'type',
      message: `type must be one of: ${INBOUND_EVENT_TYPES.join(', ')}`,
    });
  }

  if (!isValidIsoTimestamp(input.occurredAt)) {
    errors.push({ field: 'occurredAt', message: 'occurredAt must be a valid ISO-8601 timestamp' });
  }

  if (!isNonEmptyString(input.senderExternalId)) {
    errors.push({ field: 'senderExternalId', message: 'senderExternalId must be a non-empty string' });
  }

  if (!isNonEmptyString(input.senderHandle)) {
    errors.push({ field: 'senderHandle', message: 'senderHandle must be a non-empty string' });
  }

  if (input.text !== undefined && typeof input.text !== 'string') {
    errors.push({ field: 'text', message: 'text must be a string when provided' });
  }

  if (input.attachments !== undefined) {
    if (!Array.isArray(input.attachments)) {
      errors.push({ field: 'attachments', message: 'attachments must be an array when provided' });
    } else {
      input.attachments.forEach((att, index) => {
        if (!isRecord(att) || !isOneOf(att.kind, ['voice', 'video', 'image', 'file'] as const)) {
          errors.push({
            field: `attachments[${index}].kind`,
            message: 'attachment kind must be voice, video, image, or file',
          });
        }
      });
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: input as unknown as InboundPlatformEvent,
  };
}

export function validateWarmupUpdate(input: unknown): ValidationResult<WarmupUpdateInput> {
  if (!isRecord(input)) {
    return {
      ok: false,
      errors: [{ field: '$', message: 'Warmup update must be an object' }],
    };
  }

  const errors: ValidationErrorDetail[] = [];

  if (!isNonEmptyString(input.contactId)) {
    errors.push({ field: 'contactId', message: 'contactId must be a non-empty string' });
  }

  if (!isOneOf(input.warmupStatus, WARMUP_STATUSES)) {
    errors.push({
      field: 'warmupStatus',
      message: `warmupStatus must be one of: ${WARMUP_STATUSES.join(', ')}`,
    });
  }

  if (!isNonEmptyString(input.warmupReason)) {
    errors.push({ field: 'warmupReason', message: 'warmupReason must be a non-empty string' });
  }

  if (input.aiPaused !== undefined && typeof input.aiPaused !== 'boolean') {
    errors.push({ field: 'aiPaused', message: 'aiPaused must be a boolean when provided' });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: {
      contactId: (input.contactId as string).trim(),
      warmupStatus: input.warmupStatus as WarmupStatus,
      warmupReason: (input.warmupReason as string).trim(),
      ...(input.aiPaused !== undefined ? { aiPaused: input.aiPaused as boolean } : {}),
    },
  };
}

export function validateMediaItem(input: unknown): ValidationResult<MediaItem> {
  if (!isRecord(input)) {
    return {
      ok: false,
      errors: [{ field: '$', message: 'MediaItem must be an object' }],
    };
  }

  const errors: ValidationErrorDetail[] = [];

  const requiredStrings = [
    'id',
    'categoryId',
    'title',
    'fileName',
    'duration',
    'aiTrigger',
    'transcript',
    'variationGroup',
  ] as const;

  for (const field of requiredStrings) {
    if (!isNonEmptyString(input[field])) {
      errors.push({ field, message: `${field} must be a non-empty string` });
    }
  }

  if (!isOneOf(input.type, MEDIA_TYPES)) {
    errors.push({
      field: 'type',
      message: `type must be one of: ${MEDIA_TYPES.join(', ')}`,
    });
  }

  if (typeof input.aiEnabled !== 'boolean') {
    errors.push({ field: 'aiEnabled', message: 'aiEnabled must be a boolean' });
  }

  if (typeof input.antiRepeat !== 'boolean') {
    errors.push({ field: 'antiRepeat', message: 'antiRepeat must be a boolean' });
  }

  if (input.whisperAutoFilled !== undefined && typeof input.whisperAutoFilled !== 'boolean') {
    errors.push({
      field: 'whisperAutoFilled',
      message: 'whisperAutoFilled must be a boolean when provided',
    });
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: input as unknown as MediaItem,
  };
}

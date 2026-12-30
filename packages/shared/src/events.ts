import type {
  AccountConnectionSnapshot,
  AdminCallSession,
  AdminCommMessage,
  Contact,
  PlatformId,
  PulseEvent,
  WarmupStatus,
} from './models.ts';

/**
 * Strongly-typed WebSocket server-to-client push event union.
 */
export interface BaseWsEvent<TType extends string, TPayload> {
  type: TType;
  eventId: string;
  timestamp: string;
  accountId?: string;
  payload: TPayload;
}

export type AccountConnectionUpdatedEvent = BaseWsEvent<
  'account.connection_updated',
  AccountConnectionSnapshot
>;

export type ContactUpsertedEvent = BaseWsEvent<
  'contact.upserted',
  {
    contact: Contact;
    isNew: boolean;
    stitchedFromPlatform?: PlatformId;
  }
>;

export type ContactWarmupUpdatedEvent = BaseWsEvent<
  'contact.warmup_updated',
  {
    contactId: string;
    accountId: string;
    platform: PlatformId;
    previousStatus: WarmupStatus;
    warmupStatus: WarmupStatus;
    warmupReason: string;
    aiPaused: boolean;
  }
>;

export type MediaDispatchedEvent = BaseWsEvent<
  'media.dispatched',
  {
    contactId: string;
    accountId: string;
    platform: PlatformId;
    mediaId: string;
    mediaType: 'voice' | 'circle';
    title: string;
    dispatchedBy: 'ai' | 'operator';
  }
>;

export type PulseEmittedEvent = BaseWsEvent<'pulse.emitted', PulseEvent>;

export type DistributionMetricsEvent = BaseWsEvent<
  'distribution.metrics',
  {
    period: '1h' | '24h' | '7d';
    totalMessages: number;
    activeDialogs: number;
    deduplicatedEvents: number;
    aiRepliesSent: number;
    draftsPending: number;
    byPlatform: Array<{
      platform: PlatformId;
      messages: number;
      readyCount: number;
    }>;
  }
>;

export type AdminCommMessageEvent = BaseWsEvent<
  'admin_comm.message',
  {
    channelId: string;
    message: AdminCommMessage;
  }
>;

export type AdminCommMessageUpdatedEvent = BaseWsEvent<
  'admin_comm.message_updated',
  {
    channelId: string;
    messageId: string;
    action: 'edited' | 'deleted' | 'reacted' | 'pinned';
    message?: AdminCommMessage;
    pinnedMessageId?: string | null;
  }
>;

export type AdminCallUpdatedEvent = BaseWsEvent<
  'admin_comm.call_updated',
  {
    call: AdminCallSession | null;
  }
>;

export type ServerWsEvent =
  | AccountConnectionUpdatedEvent
  | ContactUpsertedEvent
  | ContactWarmupUpdatedEvent
  | MediaDispatchedEvent
  | PulseEmittedEvent
  | DistributionMetricsEvent
  | AdminCommMessageEvent
  | AdminCommMessageUpdatedEvent
  | AdminCallUpdatedEvent;

export type ServerWsEventType = ServerWsEvent['type'];

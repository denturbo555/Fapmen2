import {
  AUTH_METHODS,
  MEDIA_TYPES,
  PLATFORM_IDS,
  WARMUP_STATUSES,
} from './models.ts';

/**
 * Standard envelope returned by every AI tool execution.
 */
export interface ToolResult<T = unknown> {
  ok: boolean;
  data?: T;
  errorCode?: string;
  hintForAi?: string;
}

export interface JsonSchemaProperty {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';
  description: string;
  enum?: readonly string[];
  items?: JsonSchemaProperty;
  minimum?: number;
  maximum?: number;
  default?: unknown;
}

export interface JsonSchemaObject {
  type: 'object';
  properties: Record<string, JsonSchemaProperty>;
  required?: readonly string[];
  additionalProperties?: boolean;
}

export interface AiToolDefinition {
  name: AiToolName;
  description: string;
  parameters: JsonSchemaObject;
  requiredRole: 'operator' | 'owner';
}

export type AiToolName =
  | 'get_app_context'
  | 'list_contacts'
  | 'connect_account'
  | 'set_contact_warmup'
  | 'search_media_library'
  | 'send_chat_reply';

export const AI_TOOLS: readonly AiToolDefinition[] = [
  {
    name: 'get_app_context',
    description:
      'Returns the active user session role, visible accounts (partitioned for operators), supported platforms, and current workspace summary.',
    requiredRole: 'operator',
    parameters: {
      type: 'object',
      properties: {
        includeAccounts: {
          type: 'boolean',
          description: 'Include visible account connection snapshots and AI operator settings.',
          default: true,
        },
        includePulseLimit: {
          type: 'integer',
          description: 'Maximum number of recent pulse events to include (0-25).',
          minimum: 0,
          maximum: 25,
          default: 5,
        },
      },
      required: [],
      additionalProperties: false,
    },
  },
  {
    name: 'list_contacts',
    description:
      'Lists contacts visible to the current session, optionally filtered by platform, accountId, warmupStatus, or search query.',
    requiredRole: 'operator',
    parameters: {
      type: 'object',
      properties: {
        platform: {
          type: 'string',
          description: 'Filter contacts by platform identifier.',
          enum: PLATFORM_IDS,
        },
        accountId: {
          type: 'string',
          description: 'Restrict results to a specific linked account ID.',
        },
        warmupStatus: {
          type: 'string',
          description: 'Filter contacts by AI warmup status.',
          enum: WARMUP_STATUSES,
        },
        onlyFollowUpSuggested: {
          type: 'boolean',
          description: 'When true, returns only contacts flagged for follow-up.',
          default: false,
        },
        query: {
          type: 'string',
          description: 'Case-insensitive substring match against displayName or handle.',
        },
        limit: {
          type: 'integer',
          description: 'Maximum number of contacts to return (1-100).',
          minimum: 1,
          maximum: 100,
          default: 25,
        },
      },
      required: [],
      additionalProperties: false,
    },
  },
  {
    name: 'connect_account',
    description:
      'Initiates or updates a platform account connection lifecycle (OAuth, QR/Cloud, MTProto/Bot, or cookie session). Owner role required.',
    requiredRole: 'owner',
    parameters: {
      type: 'object',
      properties: {
        platform: {
          type: 'string',
          description: 'Target platform identifier.',
          enum: PLATFORM_IDS,
        },
        name: {
          type: 'string',
          description: 'Human-friendly account label shown in the profile card.',
        },
        handle: {
          type: 'string',
          description: 'Platform handle or phone/username (e.g. @vinda_vice).',
        },
        authMethod: {
          type: 'string',
          description: 'Authentication mechanism used to establish the session.',
          enum: AUTH_METHODS,
        },
        proxy: {
          type: 'string',
          description: 'Optional dedicated proxy endpoint identifier for anti-ban isolation.',
        },
      },
      required: ['platform', 'name', 'handle'],
      additionalProperties: false,
    },
  },
  {
    name: 'set_contact_warmup',
    description:
      'Updates a contact warmup status (ok/good/bad), explanatory reason, and optionally pauses or resumes autonomous AI replies.',
    requiredRole: 'operator',
    parameters: {
      type: 'object',
      properties: {
        contactId: {
          type: 'string',
          description: 'Target contact identifier.',
        },
        warmupStatus: {
          type: 'string',
          description: 'New warmup status classification.',
          enum: WARMUP_STATUSES,
        },
        warmupReason: {
          type: 'string',
          description: 'Concise justification explaining why this status applies.',
        },
        aiPaused: {
          type: 'boolean',
          description: 'Optional flag to pause (true) or resume (false) AI auto-replies for this contact.',
        },
      },
      required: ['contactId', 'warmupStatus', 'warmupReason'],
      additionalProperties: false,
    },
  },
  {
    name: 'search_media_library',
    description:
      'Searches voice notes and video circles in the media library, respecting AI-enabled flags and excluding media already sent to a contact when excludeSentToContactId is provided.',
    requiredRole: 'operator',
    parameters: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          description: 'Filter by media asset type.',
          enum: MEDIA_TYPES,
        },
        categoryId: {
          type: 'string',
          description: 'Filter by scenario category ID (e.g. cat-how-are-you).',
        },
        query: {
          type: 'string',
          description: 'Semantic/keyword match against title, aiTrigger, or transcript.',
        },
        excludeSentToContactId: {
          type: 'string',
          description: 'Contact ID whose sentMediaHistory should be excluded for anti-repeat rotation.',
        },
        onlyAiEnabled: {
          type: 'boolean',
          description: 'Restrict results to items enabled for AI dispatch.',
          default: true,
        },
      },
      required: [],
      additionalProperties: false,
    },
  },
  {
    name: 'send_chat_reply',
    description:
      'Sends a text reply and/or non-repeated voice/circle media item to a contact, or saves it as an operator draft depending on account mode and safety checks.',
    requiredRole: 'operator',
    parameters: {
      type: 'object',
      properties: {
        contactId: {
          type: 'string',
          description: 'Target contact identifier.',
        },
        text: {
          type: 'string',
          description: 'Message text to send or attach alongside media.',
        },
        mediaId: {
          type: 'string',
          description: 'Optional voice/circle media item ID from search_media_library.',
        },
        asDraft: {
          type: 'boolean',
          description: 'If true, saves as an AI draft instead of dispatching immediately.',
          default: false,
        },
      },
      required: ['contactId'],
      additionalProperties: false,
    },
  },
] as const;

export function getAiToolDefinition(name: AiToolName): AiToolDefinition | undefined {
  return AI_TOOLS.find((tool) => tool.name === name);
}

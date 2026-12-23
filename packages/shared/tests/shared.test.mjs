import test from 'node:test';
import assert from 'node:assert/strict';

import {
  AI_TOOLS,
  CONNECTION_STATES,
  PLATFORM_IDS,
  PLATFORMS,
  TEAM_ROLES,
  WARMUP_STATUSES,
  getAiToolDefinition,
  getAllowedTabsForRole,
  getCapabilitiesForRole,
  isPlatformId,
  validateAccountInput,
  validateInboundEvent,
  validateMediaItem,
  validateWarmupUpdate,
} from '../src/index.ts';

test('PLATFORMS defines all 9 expected platforms with valid descriptors', () => {
  const expectedIds = [
    'telegram',
    'whatsapp',
    'onlyfans',
    'tiktok',
    'instagram',
    'threads',
    'x',
    'reddit',
    'snapchat',
  ];

  assert.deepEqual([...PLATFORM_IDS], expectedIds);
  assert.equal(Object.keys(PLATFORMS).length, 9);

  for (const id of expectedIds) {
    const desc = PLATFORMS[id];
    assert.equal(desc.id, id);
    assert.ok(desc.name.length > 0);
    assert.ok(desc.kind === 'messenger' || desc.kind === 'social');
    assert.match(desc.hex, /^#[0-9a-f]{6}$/i);
    assert.match(desc.rgb, /^\d{1,3},\s*\d{1,3},\s*\d{1,3}$/);
    assert.ok(['bot_or_mtproto', 'qr_or_cloud', 'oauth', 'cookie_session'].includes(desc.authMethod));
    assert.match(desc.officialLoginUrl, /^https:\/\//);
    assert.match(desc.webAppUrl, /^https:\/\//);
    assert.match(desc.developerPortalUrl, /^https:\/\//);
    assert.equal(isPlatformId(id), true);
  }

  assert.equal(isPlatformId('myspace'), false);
});

test('core lifecycle states, warmup statuses, and team roles match specification', () => {
  assert.deepEqual([...CONNECTION_STATES], [
    'disconnected',
    'authorizing',
    'challenge_required',
    'connected',
    'rate_limited',
    'error',
  ]);
  assert.deepEqual([...WARMUP_STATUSES], ['ok', 'good', 'bad']);
  assert.deepEqual([...TEAM_ROLES], ['tech_admin', 'owner', 'worker_gl', 'girl', 'operator']);
});

test('AI_TOOLS defines all 6 tools with valid JSON Schema parameters', () => {
  const expectedToolNames = [
    'get_app_context',
    'list_contacts',
    'connect_account',
    'set_contact_warmup',
    'search_media_library',
    'send_chat_reply',
  ];

  assert.deepEqual(
    AI_TOOLS.map((t) => t.name),
    expectedToolNames,
  );

  for (const name of expectedToolNames) {
    const tool = getAiToolDefinition(name);
    assert.ok(tool, `Expected tool ${name} to exist`);
    assert.ok(tool.description.length > 10);
    assert.equal(tool.parameters.type, 'object');
    assert.equal(tool.parameters.additionalProperties, false);
    assert.ok(Array.isArray(tool.parameters.required));
    for (const reqField of tool.parameters.required) {
      assert.ok(
        Object.prototype.hasOwnProperty.call(tool.parameters.properties, reqField),
        `${name} required field ${reqField} missing from properties`,
      );
    }
  }

  const connectTool = getAiToolDefinition('connect_account');
  assert.equal(connectTool?.requiredRole, 'owner');
  assert.deepEqual(connectTool?.parameters.properties.platform.enum, PLATFORM_IDS);
});

test('validateAccountInput accepts valid payload and rejects malformed inputs', () => {
  const valid = validateAccountInput({
    platform: 'telegram',
    name: '  Винда TG  ',
    handle: '  @vinda_vice  ',
    authMethod: 'bot_or_mtproto',
    apiId: 123456,
  });

  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.name, 'Винда TG');
    assert.equal(valid.value.handle, '@vinda_vice');
  }

  const invalid = validateAccountInput({
    platform: 'unknown_net',
    name: '',
    handle: '   ',
    apiId: -5,
    proxy: '',
  });

  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    const fields = invalid.errors.map((e) => e.field);
    assert.ok(fields.includes('platform'));
    assert.ok(fields.includes('name'));
    assert.ok(fields.includes('handle'));
    assert.ok(fields.includes('apiId'));
    assert.ok(fields.includes('proxy'));
  }
});

test('validateInboundEvent validates required fields, timestamp, and attachments', () => {
  const valid = validateInboundEvent({
    externalEventId: 'evt-9001',
    platform: 'instagram',
    accountId: 'acc-ig-main',
    type: 'message.received',
    occurredAt: '2026-12-19T09:00:00.000Z',
    senderExternalId: 'ig-user-42',
    senderHandle: '@chris_wave',
    text: 'Привет, как проходит день?',
    attachments: [{ kind: 'voice', mimeType: 'audio/ogg' }],
  });

  assert.equal(valid.ok, true);

  const invalid = validateInboundEvent({
    externalEventId: '',
    platform: 'tiktok',
    accountId: 'acc-tt-1',
    type: 'invalid.type',
    occurredAt: 'not-a-date',
    senderExternalId: '',
    senderHandle: '',
    attachments: [{ kind: 'executable' }],
  });

  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    const fields = invalid.errors.map((e) => e.field);
    assert.ok(fields.includes('externalEventId'));
    assert.ok(fields.includes('type'));
    assert.ok(fields.includes('occurredAt'));
    assert.ok(fields.includes('senderExternalId'));
    assert.ok(fields.includes('senderHandle'));
    assert.ok(fields.includes('attachments[0].kind'));
  }
});

test('validateWarmupUpdate validates status and trims strings', () => {
  const valid = validateWarmupUpdate({
    contactId: ' cnt-alex ',
    warmupStatus: 'good',
    warmupReason: ' Asked for exclusive access ',
    aiPaused: false,
  });

  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.contactId, 'cnt-alex');
    assert.equal(valid.value.warmupStatus, 'good');
    assert.equal(valid.value.warmupReason, 'Asked for exclusive access');
    assert.equal(valid.value.aiPaused, false);
  }

  const invalid = validateWarmupUpdate({
    contactId: '',
    warmupStatus: 'hot',
    warmupReason: '',
    aiPaused: 'yes',
  });

  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    assert.equal(invalid.errors.length, 4);
  }
});

test('validateMediaItem validates voice and circle assets', () => {
  const valid = validateMediaItem({
    id: 'med-1',
    categoryId: 'cat-how-are-you',
    type: 'circle',
    title: 'Кружок из машины на закате',
    fileName: 'sunset_drive_mood.mp4',
    duration: '0:09',
    aiTrigger: 'Если просит кружок',
    transcript: 'Показывает закат за окном',
    aiEnabled: true,
    variationGroup: 'как_дела',
    antiRepeat: true,
  });

  assert.equal(valid.ok, true);

  const invalid = validateMediaItem({
    id: 'med-bad',
    categoryId: '',
    type: 'pdf',
    title: 'Bad',
    fileName: '',
    duration: '0:05',
    aiTrigger: 'Trigger',
    transcript: 'Text',
    aiEnabled: 'true',
    variationGroup: 'group',
    antiRepeat: 'false',
  });

  assert.equal(invalid.ok, false);
  if (!invalid.ok) {
    const fields = invalid.errors.map((e) => e.field);
    assert.ok(fields.includes('categoryId'));
    assert.ok(fields.includes('type'));
    assert.ok(fields.includes('fileName'));
    assert.ok(fields.includes('aiEnabled'));
    assert.ok(fields.includes('antiRepeat'));
  }
});

test('getCapabilitiesForRole enforces identical permissions for worker_gl and girl and strict role boundaries', () => {
  const tech = getCapabilitiesForRole('tech_admin');
  const owner = getCapabilitiesForRole('owner');
  const wgl = getCapabilitiesForRole('worker_gl');
  const girl = getCapabilitiesForRole('girl');
  const op = getCapabilitiesForRole('operator');

  assert.deepEqual(wgl, girl);
  assert.deepEqual([...getAllowedTabsForRole('worker_gl')], [...getAllowedTabsForRole('girl')]);

  assert.equal(tech.canManageAdmins, true);
  assert.equal(tech.canManageAiInfrastructure, true);
  assert.equal(tech.canToggleKillSwitch, true);

  assert.equal(owner.canManageAdmins, false);
  assert.equal(owner.canManageAiInfrastructure, false);
  assert.equal(owner.canModeratePosts, true);
  assert.equal(owner.canViewTeamTraffic, true);

  assert.equal(wgl.canManageChatsAndMedia, true);
  assert.equal(wgl.canEditAiPersona, true);
  assert.equal(wgl.canViewWorkerRoster, true);
  assert.equal(wgl.canViewTeamTraffic, false);

  assert.equal(op.canManageOwnAccounts, true);
  assert.equal(op.canPublishPosts, true);
  assert.equal(op.canManageChatsAndMedia, false);
  assert.equal(op.canEditAiPersona, false);
});

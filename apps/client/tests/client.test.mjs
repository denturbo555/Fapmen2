import test from 'node:test';
import assert from 'node:assert/strict';

import {
  buildMessengerDeepLink,
  detectPlatform,
  loadSecureToken,
  saveSecureToken,
} from '../src/platform/bridge.ts';
import {
  getAllowedTabsForRole,
} from '@fapmen/shared';
import {
  FapmenSyncClient,
  BackendHttpError,
  applyRolePartition,
} from '../src/api/sync-client.ts';
import {
  buildRecorderFileName,
  buildStreamConstraints,
  chooseRecorderMimeType,
  describeMediaCaptureError,
  formatMediaDuration,
} from '../src/platform/media-studio.ts';

test('detectPlatform resolves Windows, macOS, Linux, Android, iOS, and Web', () => {
  assert.equal(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Win32'), 'windows');
  assert.equal(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5)', 'MacIntel'), 'macos');
  assert.equal(detectPlatform('Mozilla/5.0 (X11; Linux x86_64)', 'Linux x86_64'), 'linux');
  assert.equal(detectPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8)', 'Linux armv8l'), 'android');
  assert.equal(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)', 'iPhone'), 'ios');
  assert.equal(detectPlatform('UnknownAgent/1.0', ''), 'web');
});

test('buildMessengerDeepLink builds valid native and web URLs for platforms', () => {
  assert.equal(buildMessengerDeepLink('telegram', '@vinda_vice', 'android'), 'tg://resolve?domain=vinda_vice');
  assert.equal(buildMessengerDeepLink('telegram', '@vinda_vice', 'web'), 'https://t.me/vinda_vice');
  assert.equal(buildMessengerDeepLink('whatsapp', '+7 999 480-12-34', 'ios'), 'whatsapp://send?phone=79994801234');
  assert.equal(buildMessengerDeepLink('whatsapp', '+7 999 480-12-34', 'web'), 'https://wa.me/79994801234');
  assert.equal(buildMessengerDeepLink('onlyfans', '@vice_vip_of', 'windows'), 'https://onlyfans.com/vice_vip_of');
  assert.equal(buildMessengerDeepLink('tiktok', '@sunset.vibes', 'web'), 'https://www.tiktok.com/@sunset.vibes');
});

test('saveSecureToken and loadSecureToken safely no-op or store in memory/storage', async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  };

  await saveSecureToken('test_key', 'secret-123');
  const loaded = await loadSecureToken('test_key');
  assert.equal(loaded, 'secret-123');
});

test('FapmenSyncClient falls back cleanly to demo_offline mode and executes connect/challenge/health/disconnect', async () => {
  const client = new FapmenSyncClient({
    baseUrl: 'http://127.0.0.1:19999',
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });

  await client.fetchSnapshot();
  assert.equal(client.isOfflineDemoMode(), true);

  // Connect WhatsApp via QR/Cloud -> enters challenge_required
  const snap = await client.connect({
    platform: 'whatsapp',
    name: 'WA Support',
    handle: '+79991112233',
    authMethod: 'qr_or_cloud',
    proxy: 'DE-Mobile #9',
  });
  assert.equal(snap.state, 'challenge_required');
  assert.equal(snap.challengeKind, 'qr_scan');

  // Submit challenge -> transitions to connected
  const verified = await client.submitChallenge({
    accountId: snap.accountId,
    code: '482910',
  });
  assert.equal(verified.state, 'connected');

  // Health check -> verifies proxy & returns healthy
  const health = await client.healthCheck(snap.accountId);
  assert.equal(health.healthy, true);
  assert.equal(health.proxyReachable, true);

  // Disconnect -> transitions to disconnected
  const disconnected = await client.disconnect(snap.accountId);
  assert.equal(disconnected.state, 'disconnected');
});

test('applyRolePartition enforces strict Owner vs Operator scoping and WS event filtering', () => {
  const client = new FapmenSyncClient();
  client.updateRoleScope('operator', ['acc-tg-main']);

  const scoped = applyRolePartition(client.getState());
  assert.deepEqual(
    scoped.accounts.map((a) => a.id),
    ['acc-tg-main']
  );
  assert.ok(scoped.contacts.every((c) => c.linkedAccountId === 'acc-tg-main'));

  // WS event for unassigned account must be ignored by operator session
  const beforeCount = client.getState().contacts.length;
  client.handleWsEvent({
    type: 'contact.upserted',
    eventId: 'ev-unassigned',
    timestamp: new Date().toISOString(),
    accountId: 'acc-ig-main',
    payload: {
      isNew: true,
      contact: {
        id: 'cnt-ignored',
        linkedAccountId: 'acc-ig-main',
        platform: 'instagram',
        externalUserId: 'ig_999',
        displayName: 'Should Be Ignored',
        handle: '@ignored',
        warmupStatus: 'ok',
        warmupReason: 'test',
        aiPaused: false,
        lastContactMinutes: 5,
        followUpSuggested: false,
        crossLinks: [],
        sentMediaHistory: [],
        aiDrafts: [],
        updatedAt: new Date().toISOString(),
      },
    },
  });
  assert.equal(client.getState().contacts.length, beforeCount);
});

test('selectAntiRepeatMediaCandidate skips media already in contact.sentMediaHistory', async () => {
  const client = new FapmenSyncClient();
  // cnt-alex initially has ['med-1'] in sentMediaHistory
  const firstCandidate = client.selectAntiRepeatMediaCandidate('cnt-alex');
  assert.ok(firstCandidate);
  assert.notEqual(firstCandidate.id, 'med-1');

  const dispatched = await client.dispatchMediaToContact('cnt-alex', firstCandidate.id);
  assert.equal(dispatched, true);

  // Attempting to re-dispatch same antiRepeat media returns false
  const duplicateAttempt = await client.dispatchMediaToContact('cnt-alex', firstCandidate.id);
  assert.equal(duplicateAttempt, false);
});

test('FapmenSyncClient normalizes backend /api/state funnelFlows and surfaces live BackendHttpError without faking offline', async () => {
  const { createServer } = await import('node:http');
  const server = createServer((req, res) => {
    const url = req.url || '/';
    if (req.method === 'GET' && url === '/api/state') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          session: {
            userId: 'usr-owner',
            displayName: 'Owner',
            role: 'owner',
            assignedAccountIds: [],
            issuedAt: new Date().toISOString(),
            expiresAt: new Date().toISOString(),
          },
          accounts: [],
          contacts: [],
          mediaCategories: [],
          mediaItems: [],
          pulseEvents: [],
          connectionSnapshots: {},
          distribution: {
            deduplicatedEvents: 4,
            stitchedIdentities: 2,
            antiRepeatRotations: 3,
            aiRepliesSent: 5,
            draftsPending: 1,
            lastSyncedAt: new Date().toISOString(),
          },
          traffic: {
            period: '24ч',
            totalMessages: 99,
            activeDialogs: 2,
            avgReplyTime: '20с',
            conversionRate: '50.0%',
            hourly: [{ label: '12', value: 40 }],
            byPlatform: [{ platform: 'telegram', messages: 99, percent: 100 }],
            funnelFlows: [{ from: 'tiktok', to: 'telegram', visits: 10, readyCount: 5, conversion: '50.0%' }],
          },
        })
      );
      return;
    }

    if (req.method === 'POST' && url === '/api/accounts/connect') {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: false,
          errorCode: 'INVALID_PROXY',
          message: 'Malformed proxy URL',
        })
      );
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, message: 'Not found' }));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const client = new FapmenSyncClient({ baseUrl });
    const state = await client.fetchSnapshot();
    assert.equal(state.mode, 'live');
    assert.equal(state.traffic.funnelFlows[0].leads, 10);
    assert.equal(state.traffic.funnelFlows[0].converted, 5);
    assert.equal(state.traffic.funnelFlows[0].rate, '50.0%');

    await assert.rejects(
      () =>
        client.connect({
          platform: 'telegram',
          name: 'Bad Proxy TG',
          handle: '@bad_proxy',
          botToken: '7481920312:AAHxxxxxxxxxxxxxxxxxxxxxxxxx',
          proxy: 'invalid-proxy-label',
        }),
      (err) => err instanceof BackendHttpError && err.status === 400 && err.errorCode === 'INVALID_PROXY'
    );
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('FapmenSyncClient.startOfficialAuth returns official website URL and OAuth authorize URL offline', async () => {
  const client = new FapmenSyncClient({
    baseUrl: 'http://127.0.0.1:19998',
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });

  const portal = await client.startOfficialAuth({ platform: 'telegram' });
  assert.equal(portal.mode, 'official_portal');
  assert.equal(portal.authUrl, 'https://web.telegram.org/k/');
  assert.equal(portal.portalUrl, 'https://web.telegram.org/k/');

  const oauth = await client.startOfficialAuth({
    platform: 'reddit',
    clientId: 'client_abc_123',
  });
  assert.equal(oauth.mode, 'oauth_flow');
  assert.ok(oauth.authUrl.startsWith('https://www.reddit.com/api/v1/authorize?'));
  assert.ok(oauth.authUrl.includes('client_id=client_abc_123'));
});

test('FapmenSyncClient.completeWebLinkSession persists extracted session cookies and WebLink profile', async () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  };

  const client = new FapmenSyncClient({
    baseUrl: 'http://127.0.0.1:19997',
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });

  const snap = await client.completeWebLinkSession({
    platform: 'instagram',
    profileKey: 'wl_ig_persist_1',
    sessionCookie: 'sessionid=ig_real_session_1234567890; ds_user_id=991122',
  });

  assert.equal(snap.platform, 'instagram');
  assert.equal(snap.state, 'connected');
  assert.equal(await loadSecureToken(`weblink_profile::${snap.accountId}`), 'wl_ig_persist_1');
  assert.equal(
    await loadSecureToken(`weblink_session::${snap.accountId}`),
    'sessionid=ig_real_session_1234567890; ds_user_id=991122'
  );
});

test('FapmenSyncClient completes WebLink OAuth via /api/accounts/oauth/complete when live with oauthState', async () => {
  const { createServer } = await import('node:http');
  let oauthCompleteCalled = 0;

  const server = createServer((req, res) => {
    const url = req.url || '/';
    if (req.method === 'GET' && url === '/api/state') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          session: {
            userId: 'usr-owner',
            displayName: 'Owner',
            role: 'owner',
            assignedAccountIds: [],
          },
          accounts: [],
          contacts: [],
          mediaCategories: [],
          mediaItems: [],
          pulseEvents: [],
          connectionSnapshots: {},
          distribution: {
            deduplicatedEvents: 0,
            stitchedIdentities: 0,
            antiRepeatRotations: 0,
            aiRepliesSent: 0,
            draftsPending: 0,
            lastSyncedAt: new Date().toISOString(),
          },
          traffic: {
            period: '24h',
            totalMessages: 0,
            activeDialogs: 0,
            avgReplyTime: '—',
            conversionRate: '0%',
            hourly: [],
            byPlatform: [],
            funnelFlows: [],
          },
        }),
      );
      return;
    }

    if (req.method === 'POST' && url === '/api/accounts/oauth/complete') {
      oauthCompleteCalled += 1;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          ok: true,
          state: 'connected',
          account: {
            id: 'acc_x_live_1',
            platform: 'x',
            name: 'Official X',
            handle: '@official_x',
            connectionState: 'connected',
            authMethod: 'oauth',
            liveVerified: true,
            updatedAt: new Date().toISOString(),
          },
        }),
      );
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: false, message: 'Not found' }));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const client = new FapmenSyncClient({ baseUrl });
    await client.fetchSnapshot();

    const snap = await client.completeWebLinkSession({
      platform: 'x',
      profileKey: 'wl_x_live_1',
      oauthState: 'live_state_hex_1234',
      oauthCode: 'x_oauth_code_987654',
    });

    assert.equal(oauthCompleteCalled, 1);
    assert.equal(snap.accountId, 'acc_x_live_1');
    assert.equal(snap.state, 'connected');
    assert.equal(snap.liveVerified, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('FapmenSyncClient supports AI worker chat, worker creation, and role scoping offline', async () => {
  const client = new FapmenSyncClient({
    baseUrl: 'http://127.0.0.1:19996',
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });

  // Operator only sees global workers + workers linked to assigned accounts
  client.updateRoleScope('operator', ['acc-tg-main']);
  const scoped = applyRolePartition(client.getState());
  const scopedIds = scoped.aiWorkers.map((w) => w.id);
  assert.ok(scopedIds.includes('wrk-vinda'));
  assert.ok(scopedIds.includes('wrk-artur'));
  assert.equal(scopedIds.includes('wrk-eva-vip'), false);

  // Send message to worker asking about life & character
  const res = await client.sendAiChatMessage('wrk-vinda', 'Расскажи о своей жизни и характере');
  assert.equal(res.usedApi, false);
  assert.ok(res.assistantMessage.content.length > 20);

  // Create custom worker
  const created = await client.saveAiWorker({
    name: 'Ника',
    roleTitle: 'Тестовый воркер',
    characterTraits: 'Весёлая и открытая',
    lifeBackstory: 'Живу в горах и люблю сноуборд.',
    speakingStyle: 'Энергично и тепло',
    hobbies: ['Сноуборд', 'Кофе'],
    mood: 'Отличное',
  });
  assert.equal(created.name, 'Ника');
  assert.ok(client.getState().aiWorkers.some((w) => w.id === created.id));
});

test('media studio helpers format duration, select codecs, build constraints, and manage media items offline', async () => {
  assert.equal(formatMediaDuration(0), '0:00');
  assert.equal(formatMediaDuration(65_400), '1:05');

  const circleMime = chooseRecorderMimeType('circle', (m) => m === 'video/webm;codecs=vp8,opus');
  assert.equal(circleMime, 'video/webm;codecs=vp8,opus');
  assert.equal(buildRecorderFileName('circle', 'video/mp4', 12345), 'circle_12345.mp4');
  assert.equal(buildRecorderFileName('voice', 'audio/ogg;codecs=opus', 12345), 'voice_12345.ogg');

  const circleConstraints = buildStreamConstraints('circle', { videoDeviceId: 'cam-1' });
  assert.ok(circleConstraints.video && typeof circleConstraints.video === 'object');
  assert.equal(circleConstraints.audio !== false, true);

  const backCamConstraints = buildStreamConstraints('circle', { facingMode: 'environment' });
  assert.equal(backCamConstraints.video.facingMode, 'environment');
  assert.match(describeMediaCaptureError({ name: 'NotAllowedError' }, true), /запрещён/i);
  assert.match(describeMediaCaptureError(null, false), /HTTPS/i);

  const client = new FapmenSyncClient({
    baseUrl: 'http://127.0.0.1:19995',
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });

  const created = await client.createMediaItem({
    type: 'circle',
    title: 'Тестовый кружок',
    categoryId: 'cat-how-are-you',
    aiTrigger: 'Когда спрашивают как настроение',
    duration: '0:09',
  });
  assert.ok(created && created.id);
  await client.updateMediaItem(created.id, { antiRepeat: false, categoryId: 'cat-greeting' });
  const updated = client.getState().mediaItems.find((m) => m.id === created.id);
  assert.equal(updated?.antiRepeat, false);
  assert.equal(updated?.categoryId, 'cat-greeting');

  await client.deleteMediaItem(created.id);
  assert.equal(client.getState().mediaItems.some((m) => m.id === created.id), false);
});

test('AI updates contact bio, communication style, and preferences during dialogue', async () => {
  const client = new FapmenSyncClient({
    baseUrl: 'http://127.0.0.1:19994',
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });

  await client.simulateInboundEvent({
    accountId: 'acc-tg-main',
    senderHandle: '@max_vc',
    senderDisplayName: 'Макс Версетти',
    text: 'Запиши пожалуйста голосовое перед сном, люблю тёплые гс и кофе по утрам!',
  });

  const updated = client.getState().contacts.find((c) => c.handle === '@max_vc');
  assert.ok(updated?.aiBio);
  assert.ok(updated.aiBio.preferences.includes('Голосовые (ГС)'));
  assert.ok(updated.aiBio.preferences.includes('Повседневные темы'));
  assert.ok(updated.aiBio.communicationStyle.length > 5);

  const enriched = await client.analyzeContactBio(
    updated.id,
    'Хочу посмотреть твой vip эксклюзив 😊'
  );
  assert.ok(enriched.preferences.includes('Эксклюзив / VIP'));
});

test('role permissions enforce 5-tier hierarchy: Tech Admin -> Admin -> Worker GL / Girls -> Worker', () => {
  assert.deepEqual([...getAllowedTabsForRole('tech_admin')], [
    'tech-panel',
    'worker-gl',
    'girls',
    'admin-workers',
    'traffic',
    'contact-admin',
    'settings',
  ]);
  assert.deepEqual([...getAllowedTabsForRole('owner')], [
    'worker-gl',
    'girls',
    'admin-workers',
    'traffic',
    'contact-admin',
    'settings',
  ]);
  assert.deepEqual([...getAllowedTabsForRole('worker_gl')], [
    'profile',
    'chat',
    'ai-chat',
    'media',
    'admin-workers',
    'contact-admin',
    'settings',
  ]);
  assert.deepEqual([...getAllowedTabsForRole('girl')], [
    'profile',
    'chat',
    'ai-chat',
    'media',
    'admin-workers',
    'contact-admin',
    'settings',
  ]);
  assert.deepEqual([...getAllowedTabsForRole('operator')], ['profile', 'posts', 'contact-admin']);

  const client = new FapmenSyncClient();
  const state = client.getState();
  assert.equal(state.session.role, 'tech_admin');
  assert.ok(state.adminSeats.length >= 2);
  assert.ok(state.workerGlSeats.length >= 2);
  assert.ok(state.girlSeats.length >= 2);
  assert.ok(state.teamWorkers.length >= 3);
  assert.ok(state.postCampaigns.length >= 3);

  const createdPost = client.createPostCampaign({
    accountId: 'acc-tg-main',
    kind: 'ad',
    title: 'Тестовая реклама',
    text: 'Переходи в основной профиль',
  });
  assert.equal(createdPost.kind, 'ad');
  assert.ok(client.getState().postCampaigns.some((p) => p.id === createdPost.id));

  const view = client.getWorkerWorkspaceView(state.teamWorkers[0].id);
  assert.ok(view);
  assert.equal(view.accounts.length, state.teamWorkers[0].assignedAccountIds.length);
  assert.ok(view.contacts.every((c) => state.teamWorkers[0].assignedAccountIds.includes(c.linkedAccountId)));
  assert.ok(view.aiWorker && view.aiWorker.characterTraits.length > 0);

  const glView = client.getWorkerWorkspaceView(state.workerGlSeats[0].id);
  assert.ok(glView && glView.accounts.length > 0);
});

test('getAdminSupervisorViews, getAiStabilityReport, and updateRoleSettings work across roles', () => {
  const client = new FapmenSyncClient();
  const supervisors = client.getAdminSupervisorViews();
  assert.ok(supervisors.length >= 2);
  assert.ok(supervisors[0].supervisedWorkers.length >= 1);

  const aiReport = client.getAiStabilityReport();
  assert.ok(aiReport.clusterUptimePercent >= 90);
  assert.equal(aiReport.workers.length, client.getState().teamWorkers.length);
  assert.ok(aiReport.workers[0].aiWorker && aiReport.workers[0].aiWorker.systemPrompt.length > 5);

  const updated = client.updateRoleSettings({
    owner: { targetReplySlaSec: 18 },
    operator: { workerShiftStatus: 'break' },
    techAdmin: { strictStopWordsGuard: false },
  });
  assert.equal(updated.owner.targetReplySlaSec, 18);
  assert.equal(updated.operator.workerShiftStatus, 'break');
  assert.equal(updated.techAdmin.strictStopWordsGuard, false);
});

test('getTeamTrafficReport aggregates summary/averages across workers and per-worker breakdown', () => {
  const client = new FapmenSyncClient();
  const report = client.getTeamTrafficReport('24h');
  const state = client.getState();

  assert.equal(report.workers.length, state.teamWorkers.length);
  assert.equal(report.summary.workersCount, state.teamWorkers.length);
  assert.ok(report.summary.totalMessages > 0);
  assert.equal(
    report.summary.avgMessagesPerWorker,
    Math.round(report.summary.totalMessages / report.workers.length)
  );
  const first = report.workers[0];
  assert.ok(first.byPlatform.length > 0);
  assert.equal(first.hourly.length, 8);
  assert.ok(first.sharePercent > 0);

  const monthReport = client.getTeamTrafficReport('30d');
  assert.ok(monthReport.summary.totalMessages > report.summary.totalMessages);
});

test('tech_admin, owner, unified worker_gl/girl, and operator role enforcement & tooling work end-to-end', async () => {
  const client = new FapmenSyncClient();

  // 1. Tech Admin tools: proxy pool, access keys, kill-switch, prompt sandbox & rollback, backup
  const px = client.addProxyToPool('socks5://u:p@10.0.0.9:1080', 'Test-Proxy');
  assert.equal(px.label, 'Test-Proxy');
  const checked = client.checkProxyPool();
  assert.ok(checked.length >= 5);

  const key = client.createRoleAccessKey('girl', 'Ключ для новой модели');
  assert.equal(key.active, true);
  client.revokeRoleAccessKey(key.id);
  assert.equal(client.getState().roleAccessKeys.find((k) => k.id === key.id)?.active, false);

  const paused = client.toggleAutomationKillSwitch();
  assert.equal(paused, true);
  client.toggleAutomationKillSwitch();
  assert.equal(client.getState().roleSettings.techAdmin.automationPaused, false);

  const sandbox = client.runPromptSandboxTest('wrk-vinda', 'Привет, сколько стоит vip и бесплатно?');
  assert.ok(sandbox.stopWordsHit.includes('бесплатно'));
  assert.ok(sandbox.reply.includes('стоп-слов'));

  await client.saveAiWorker({
    id: 'wrk-vinda',
    name: 'Вика (Винда)',
    roleTitle: 'Ведущая Telegram-прогрева',
    characterTraits: 'Тёплая',
    lifeBackstory: 'Море',
    speakingStyle: 'Живо',
    hobbies: ['Кофе'],
    mood: 'Ок',
    systemPrompt: 'Новый системный промпт v2',
  });
  const latestPv = client.getState().promptVersions[0];
  assert.ok(latestPv && latestPv.workerId === 'wrk-vinda');
  client.rollbackPromptVersion(latestPv.id);
  assert.notEqual(
    client.getState().aiWorkers.find((w) => w.id === 'wrk-vinda')?.systemPrompt,
    'Новый системный промпт v2'
  );

  const backupJson = client.exportTechBackupJson();
  assert.ok(backupJson.includes('proxyPool'));
  client.importTechBackupJson(backupJson);

  // 2. Owner restrictions & moderation
  client.updateRoleScope('owner');
  assert.throws(() => client.toggleAutomationKillSwitch());
  assert.throws(() => client.addProxyToPool('socks5://1.2.3.4:1080'));
  assert.throws(() => client.updateRoleSettings({ techAdmin: { maxPromptTokens: 999 } }));

  // 3. Unified worker_gl and girl permissions + shared automatedWorker settings
  client.updateRoleScope('worker_gl');
  const wglCaps = client.getCapabilities();
  client.updateRoleSettings({ automatedWorker: { manualOverridePausedAi: true } });
  assert.equal(client.getState().roleSettings.automatedWorker.manualOverridePausedAi, true);

  client.updateRoleScope('girl');
  const girlCaps = client.getCapabilities();
  assert.deepEqual(wglCaps, girlCaps);
  assert.equal(client.getState().roleSettings.automatedWorker.manualOverridePausedAi, true);

  // 4. Operator isolation, stop-words filter, moderation queue, and free proxy pick
  client.updateRoleScope('operator');
  const freePx = client.assignFreeProxyToAccount();
  assert.ok(freePx && !freePx.assignedAccountId);

  const pendingPost = client.createPostCampaign({
    accountId: 'acc-tg-main',
    kind: 'ad',
    title: 'Вечерний анонс',
    text: 'Жду тебя в личке сегодня вечером!',
  });
  assert.equal(pendingPost.moderationStatus, 'pending');
  assert.equal(pendingPost.status, 'paused');

  const blockedPost = client.createPostCampaign({
    accountId: 'acc-tg-main',
    kind: 'ad',
    title: 'Стоп тест',
    text: 'Заходи бесплатно прямо сейчас',
  });
  assert.equal(blockedPost.moderationStatus, 'rejected');

  client.updateRoleScope('owner');
  client.moderatePostCampaign(pendingPost.id, 'approved');
  const approvedPost = client.getState().postCampaigns.find((p) => p.id === pendingPost.id);
  assert.equal(approvedPost?.moderationStatus, 'approved');
  assert.equal(approvedPost?.status, 'published');
});

test('admin communications support text, voices, 1-on-1 & group calls, custom tab label, and WS events', async () => {
  const client = new FapmenSyncClient({
    baseUrl: 'http://127.0.0.1:19991',
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });

  // 1. Customize bottom tab label
  const nextLabel = client.setAdminCommTabLabel('Написать Админу');
  assert.equal(nextLabel, 'Написать Админу');
  assert.equal(client.getState().adminCommTabLabel, 'Написать Админу');

  // 2. Send text and voice message to admin channel
  client.updateRoleScope('operator');
  const textMsg = await client.sendAdminCommMessage({
    channelId: 'ch-admin-direct',
    kind: 'text',
    text: 'Привет, нужен прокси для нового аккаунта',
  });
  assert.equal(textMsg.kind, 'text');

  const voiceMsg = await client.sendAdminCommMessage({
    channelId: 'ch-admin-direct',
    kind: 'voice',
    voiceDuration: '0:12',
    voiceFileName: 'operator_voice.webm',
  });
  assert.equal(voiceMsg.kind, 'voice');
  assert.equal(voiceMsg.voiceDuration, '0:12');

  // 3. Create group room & run group call with participant invite + mute + hangup log
  const room = client.createAdminGroupRoom('Вечерний созвон', ['Артур', 'Вика']);
  assert.equal(room.kind, 'group_room');

  const call = await client.startAdminCall({
    channelId: room.id,
    mode: 'video',
    isGroup: true,
  });
  assert.equal(call.isGroup, true);
  assert.equal(call.cameraEnabled, true);

  client.updateAdminCallControls({ micMuted: true });
  assert.equal(client.getState().activeAdminCall?.micMuted, true);

  await client.inviteToAdminCall('Денис (Воркер)', 'operator');
  assert.ok(client.getState().activeAdminCall?.participants.some((p) => p.name === 'Денис (Воркер)'));

  const peer = client.getState().activeAdminCall?.participants.find((p) => !p.isSelf);
  assert.ok(peer);
  client.toggleRemoteParticipantMute(peer.id);
  assert.equal(
    client.getState().activeAdminCall?.participants.find((p) => p.id === peer.id)?.muted,
    true
  );

  await client.endAdminCall(45);
  assert.equal(client.getState().activeAdminCall, null);
  const roomMsgs = client.getState().adminCommMessages[room.id];
  const lastLog = roomMsgs[roomMsgs.length - 1];
  assert.equal(lastLog.kind, 'call_log');
  assert.equal(lastLog.callSummary?.durationSec, 45);

  // 4. WebSocket admin_comm.message updates channel messages cleanly
  client.handleWsEvent({
    type: 'admin_comm.message',
    eventId: 'ev-adm-1',
    timestamp: new Date().toISOString(),
    payload: {
      channelId: 'ch-admin-direct',
      message: {
        id: 'adm-ws-1',
        channelId: 'ch-admin-direct',
        senderRole: 'owner',
        senderName: 'Виктор · Админ',
        kind: 'text',
        text: 'Выдал свободный прокси, проверяй.',
        createdAt: new Date().toISOString(),
        time: '12:30',
        status: 'delivered',
      },
    },
  });
  assert.ok(
    client.getState().adminCommMessages['ch-admin-direct'].some((m) => m.id === 'adm-ws-1')
  );
});

test('Telegram-style team messenger supports DMs, replies, reactions, edits, deletes, pins, files, and WS updates', async () => {
  const client = new FapmenSyncClient({
    baseUrl: 'http://127.0.0.1:19990',
    fetchImpl: async () => {
      throw new Error('ECONNREFUSED');
    },
  });

  // 1. Create a direct peer DM & toggle pin/mute
  const dm = client.createDirectPeerChat('Алина', 'girl');
  assert.equal(dm.kind, 'direct_peer');
  client.togglePinChannel(dm.id);
  client.toggleMuteChannel(dm.id);
  const updatedDm = client.getState().adminCommChannels.find((c) => c.id === dm.id);
  assert.equal(updatedDm?.isPinned, true);
  assert.equal(updatedDm?.muted, true);

  // 2. Send text, reply with quote, attach file, react, edit, pin, simulate reply, delete
  const first = await client.sendAdminCommMessage({
    channelId: dm.id,
    kind: 'text',
    text: 'Привет! Как дела с кружками?',
  });
  const reply = await client.sendAdminCommMessage({
    channelId: dm.id,
    kind: 'text',
    text: 'Вот новый файл к вечеру',
    replyToMessageId: first.id,
  });
  assert.equal(reply.replyToMessageId, first.id);
  assert.ok(reply.replyToPreview?.includes('кружками'));

  const fileMsg = await client.sendAdminCommMessage({
    channelId: dm.id,
    kind: 'file',
    attachmentName: 'script_evening.pdf',
    attachmentMimeType: 'application/pdf',
    attachmentSizeLabel: '120 КБ',
  });
  assert.equal(fileMsg.kind, 'file');
  assert.equal(fileMsg.attachmentName, 'script_evening.pdf');

  await client.toggleAdminMessageReaction(dm.id, first.id, '🔥');
  await client.editAdminCommMessage(dm.id, first.id, 'Привет! Как дела с вечерними кружками?');
  await client.togglePinAdminMessage(dm.id, first.id);

  const afterOps = client.getState().adminCommMessages[dm.id].find((m) => m.id === first.id);
  assert.ok(afterOps?.reactions?.['🔥']?.length === 1);
  assert.equal(afterOps?.text, 'Привет! Как дела с вечерними кружками?');
  assert.ok(afterOps?.editedAt);
  assert.equal(
    client.getState().adminCommChannels.find((c) => c.id === dm.id)?.pinnedMessageId,
    first.id
  );

  const peerSim = await client.simulatePeerReply(dm.id, 'Всё супер, уже загрузила!');
  assert.equal(peerSim.text, 'Всё супер, уже загрузила!');

  await client.deleteAdminCommMessage(dm.id, fileMsg.id);
  assert.equal(
    client.getState().adminCommMessages[dm.id].some((m) => m.id === fileMsg.id),
    false
  );

  // 3. WS admin_comm.message_updated propagates reactions/edits/deletes
  client.handleWsEvent({
    type: 'admin_comm.message_updated',
    eventId: 'ev-msg-upd-1',
    timestamp: new Date().toISOString(),
    payload: {
      channelId: dm.id,
      messageId: reply.id,
      action: 'deleted',
    },
  });
  assert.equal(
    client.getState().adminCommMessages[dm.id].some((m) => m.id === reply.id),
    false
  );
});



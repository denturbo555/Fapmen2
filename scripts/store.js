(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});
  const STORAGE_KEY = "fapmen_test_frontend_v2";

  const PLATFORMS = {
    telegram: { id: "telegram", name: "Телеграмм", rgb: "0, 229, 255", hex: "#00e5ff" },
    tiktok: { id: "tiktok", name: "ТикТок", rgb: "255, 46, 147", hex: "#ff2e93" },
    whatsapp: { id: "whatsapp", name: "Ватсап", rgb: "46, 242, 180", hex: "#2ef2b4" }
  };

  const WARMUP_STATES = {
    ok: { id: "ok", label: "прогрев", className: "is-warmup", hint: "В чате всё ок — идёт прогрев" },
    good: { id: "good", label: "готов", className: "is-ready", hint: "В чате хорошо — собеседник готов" },
    bad: { id: "bad", label: "плохо", className: "is-bad", hint: "В чате плохо — требуется внимание" }
  };

  function createCustomSettings(accentHex, slug) {
    return {
      visibilityMode: "Активен",
      autoReplySwitch: false,
      verifiedCheck: true,
      jsonConfig: '{"sync": true, "rateLimit": 60}',
      secretToken: "sk-vice-demo-882410fa",
      paragraphNote: "Рабочая заметка и сценарий поведения карточки.",
      accentHex,
      customSlug: slug || "fapmen.app/card"
    };
  }

  function createDefaultState() {
    return {
      activeTab: "profile", // "profile" | "chat" | "traffic" | "settings"
      sidebarCollapsed: false,
      messengersPanelOpen: false,
      messengerFilter: "all", // "all" | "telegram" | "tiktok" | "whatsapp"
      expandedProfileId: null,
      expandedContactId: null,
      accounts: [
        {
          id: "acc-tg-main",
          platform: "telegram",
          name: "Винда TG",
          handle: "@vinda_vice",
          status: "active",
          statusLabel: "онлайн",
          role: "Основной",
          secondaryTag: "Бот + ЛС",
          visibilityBadge: "ПОДКЛЮЧЁН",
          theme: "Vice City Neon",
          priority: "высокий",
          aboutShort: "Главный Telegram-аккаунт для приёма заявок и координации чатов.",
          aboutFull:
            "Синхронизирован с воронкой After Hours. Автоматически подтягивает новые диалоги во вкладку «Общение».",
          accentHex: "#00e5ff",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": true,
            "Статус онлайн": true,
            "Анти-спам": false,
            "Вебхук": true
          },
          customSettings: createCustomSettings("#00e5ff", "t.me/vinda_vice")
        },
        {
          id: "acc-tt-promo",
          platform: "tiktok",
          name: "After Hours TT",
          handle: "@afterhours.tt",
          status: "active",
          statusLabel: "онлайн",
          role: "Трафик",
          secondaryTag: "Direct",
          visibilityBadge: "ПОДКЛЮЧЁН",
          theme: "Leonida Sunset",
          priority: "средний",
          aboutShort: "Медиа-аккаунт TikTok для входящих откликов и личных сообщений.",
          aboutFull:
            "Принимает сообщения из комментариев и Direct, направляя тёплых собеседников на менеджеров.",
          accentHex: "#ff2e93",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": true,
            "Статус онлайн": false,
            "Анти-спам": true,
            "Вебхук": false
          },
          customSettings: createCustomSettings("#ff2e93", "tiktok.com/@afterhours.tt")
        },
        {
          id: "acc-wa-vip",
          platform: "whatsapp",
          name: "VIP Консьерж",
          handle: "+7 999 480-22-10",
          status: "busy",
          statusLabel: "в работе",
          role: "VIP Линия",
          secondaryTag: "Business",
          visibilityBadge: "ЧЕРНОВИК",
          theme: "Miami Midnight",
          priority: "по умолчанию",
          aboutShort: "Выделенный WhatsApp Business для закрытых партнёрств и ивентов.",
          aboutFull:
            "Используется для персонального общения с ключевыми клиентами и резерва столов.",
          accentHex: "#2ef2b4",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": false,
            "Статус онлайн": true,
            "Анти-спам": true,
            "Вебхук": true
          },
          customSettings: createCustomSettings("#2ef2b4", "wa.me/79994802210")
        }
      ],
      contacts: [
        {
          id: "cnt-alex",
          linkedAccountId: "acc-tg-main",
          name: "Макс Вега",
          handle: "@max_vega",
          status: "active",
          statusLabel: "в диалоге",
          warmupStatus: "good",
          role: "Партнёр",
          secondaryTag: "VIP",
          visibilityBadge: "АКТИВНЫЙ ЧАТ",
          theme: "Vice City Neon",
          priority: "высокий",
          aboutShort: "Обсуждаем интеграцию промо-кампании на выходные в Майами-стиле.",
          aboutFull:
            "Собеседник пришёл через основной Telegram-аккаунт. Ждёт финализации бюджета и медиаплана к пятнице.",
          accentHex: "#ff9e44",
          modules: {
            "Уведомления": true,
            "Авто-ответ": false,
            "Закрепить": true,
            "История": true,
            "Тег сделки": true
          },
          customSettings: createCustomSettings("#ff9e44", "crm/contacts/max_vega")
        },
        {
          id: "cnt-elena",
          linkedAccountId: "acc-tt-promo",
          name: "Алина Неон",
          handle: "@alina_neon",
          status: "active",
          statusLabel: "ждёт ответа",
          warmupStatus: "ok",
          role: "Креатор",
          secondaryTag: "Коллаб",
          visibilityBadge: "АКТИВНЫЙ ЧАТ",
          theme: "Leonida Sunset",
          priority: "средний",
          aboutShort: "Написала в TikTok Direct по поводу совместного ролика и обложки.",
          aboutFull:
            "Высокая вовлечённость, отправлен медиа-кит. Нужно согласовать слот съёмки на следующей неделе.",
          accentHex: "#ff2e93",
          modules: {
            "Уведомления": true,
            "Авто-ответ": true,
            "Закрепить": false,
            "История": true,
            "Тег сделки": false
          },
          customSettings: createCustomSettings("#ff2e93", "crm/contacts/alina_neon")
        },
        {
          id: "cnt-dmitry",
          linkedAccountId: "acc-wa-vip",
          name: "Денис Лофт",
          handle: "+7 916 552-19-04",
          status: "idle",
          statusLabel: "пауза",
          warmupStatus: "bad",
          role: "Клиент",
          secondaryTag: "Бронь",
          visibilityBadge: "АРХИВ",
          theme: "Miami Midnight",
          priority: "по умолчанию",
          aboutShort: "Запрос через WhatsApp Business по закрытой вечеринке After Hours.",
          aboutFull:
            "Ожидает подтверждения списка гостей и ссылки на оплату. Связь ведётся через VIP Консьерж.",
          accentHex: "#00e5ff",
          modules: {
            "Уведомления": false,
            "Авто-ответ": false,
            "Закрепить": false,
            "История": true,
            "Тег сделки": true
          },
          customSettings: createCustomSettings("#00e5ff", "crm/contacts/denis_loft")
        }
      ],
      traffic: {
        period: "24ч",
        totalMessages: 1482,
        activeDialogs: 38,
        avgReplyTime: "1м 42с",
        conversionRate: "28.4%",
        hourly: [
          { label: "00", value: 42 },
          { label: "03", value: 28 },
          { label: "06", value: 18 },
          { label: "09", value: 54 },
          { label: "12", value: 76 },
          { label: "15", value: 88 },
          { label: "18", value: 96 },
          { label: "21", value: 100 }
        ],
        byPlatform: [
          { platform: "telegram", messages: 740, percent: 50 },
          { platform: "tiktok", messages: 465, percent: 31 },
          { platform: "whatsapp", messages: 277, percent: 19 }
        ]
      },
      settings: {
        autoBindContacts: true,
        neonIntensity: "high", // "high" | "balanced"
        soundNotifications: false,
        webhookUrl: "https://api.fapmen.test/v1/vice-events",
        aiApiKey: "sk-vice-6-afterhours-9401f2b8"
      },
      mediaFilter: "all", // "all" | "voice" | "circle"
      mediaCategories: [
        {
          id: "cat-how-are-you",
          name: "Как дела / Настроение",
          aiRule: "Если собеседник спросил «как дела?», «как день?», «что делаешь?» — ИИ отправляет рассказ от лица персонажа.",
          accentHex: "#ff4d8d",
          collapsed: false
        },
        {
          id: "cat-greeting",
          name: "Знакомство / Приветствие",
          aiRule: "Первое голосовое или кружок при знакомстве, чтобы вызвать доверие и живой отклик.",
          accentHex: "#56ccf2",
          collapsed: false
        },
        {
          id: "cat-flirt",
          name: "Комплимент / Прогрев",
          aiRule: "Реакция на комплимент, флирт или тёплое сообщение для углубления контакта.",
          accentHex: "#ffbe55",
          collapsed: false
        },
        {
          id: "cat-busy",
          name: "Занята / Отвечу позже",
          aiRule: "Когда нужно естественно объяснить паузу в диалоге и перенести общение на вечер.",
          accentHex: "#4be8b8",
          collapsed: false
        }
      ],
      mediaItems: [
        {
          id: "med-1",
          categoryId: "cat-how-are-you",
          type: "voice",
          title: "Как проходит день (на позитиве)",
          fileName: "kak_dela_chill.ogg",
          duration: "0:14",
          aiTrigger: "Ответ на «как дела?» / «чем занята?»",
          transcript: "Привет, всё супер, только вышла из студии, пью кофе и разбираю дела...",
          aiEnabled: true
        },
        {
          id: "med-2",
          categoryId: "cat-how-are-you",
          type: "circle",
          title: "Кружок из машины на закате",
          fileName: "sunset_drive_mood.mp4",
          duration: "0:09",
          aiTrigger: "Если просит кружок или спрашивает про настроение",
          transcript: "Показывает закат за окном и говорит, что день прошёл отлично.",
          aiEnabled: true
        },
        {
          id: "med-3",
          categoryId: "cat-greeting",
          type: "voice",
          title: "Лёгкое приветствие голосом",
          fileName: "hi_first_touch.ogg",
          duration: "0:11",
          aiTrigger: "Старт диалога после первого текста",
          transcript: "Рада познакомиться! Решила записать голосовое, так удобнее...",
          aiEnabled: true
        },
        {
          id: "med-4",
          categoryId: "cat-flirt",
          type: "circle",
          title: "Улыбка + реакция на комплимент",
          fileName: "compliment_smile.mp4",
          duration: "0:07",
          aiTrigger: "Когда собеседник делает комплимент",
          transcript: "Ой, спасибо, очень приятно слышать такое с утра...",
          aiEnabled: true
        },
        {
          id: "med-5",
          categoryId: "cat-busy",
          type: "voice",
          title: "На встрече, напишу вечером",
          fileName: "busy_evening.ogg",
          duration: "0:12",
          aiTrigger: "Если задержка ответа дольше 30 минут",
          transcript: "Я сейчас на съёмках, освобожусь ближе к вечеру и сразу отвечу.",
          aiEnabled: false
        }
      ]
    };
  }

  function hexToRgb(hex) {
    const clean = String(hex || "").trim().replace("#", "");
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
      return "255, 46, 147";
    }
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return `${r}, ${g}, ${b}`;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function loadState() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const defaults = createDefaultState();
      const merged = {
        ...defaults,
        ...parsed,
        traffic: { ...defaults.traffic, ...(parsed.traffic || {}) },
        settings: { ...defaults.settings, ...(parsed.settings || {}) }
      };
      if (Array.isArray(merged.contacts)) {
        merged.contacts = merged.contacts.map((c, idx) => ({
          ...c,
          warmupStatus: c.warmupStatus || (idx === 0 ? "good" : idx === 2 ? "bad" : "ok")
        }));
      }
      if (!Array.isArray(merged.mediaCategories) || !merged.mediaCategories.length) {
        merged.mediaCategories = defaults.mediaCategories;
      }
      if (!Array.isArray(merged.mediaItems)) {
        merged.mediaItems = defaults.mediaItems;
      }
      return merged;
    } catch (_err) {
      return createDefaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Ignore private browsing quota errors
    }
  }

  function resetState() {
    state = createDefaultState();
    saveState();
    return state;
  }

  const mediaBlobs = new Map();

  Fapmen.store = {
    PLATFORMS,
    WARMUP_STATES,
    mediaBlobs,
    createCustomSettings,
    getState: () => state,
    save: saveState,
    reset: resetState,
    hexToRgb,
    escapeHtml,
    getAccountById(id) {
      return state.accounts.find((a) => a.id === id) || null;
    },
    getPlatformInfo(platformId) {
      return PLATFORMS[platformId] || PLATFORMS.telegram;
    },
    getWarmupInfo(warmupId) {
      return WARMUP_STATES[warmupId] || WARMUP_STATES.ok;
    }
  };
})(window);

(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});
  const STORAGE_KEY = "fapmen_test_frontend_v4";

  const PLATFORMS = {
    telegram: { id: "telegram", name: "Телеграмм", kind: "messenger", rgb: "86, 204, 242", hex: "#56ccf2" },
    whatsapp: { id: "whatsapp", name: "Ватсап", kind: "messenger", rgb: "75, 232, 184", hex: "#4be8b8" },
    onlyfans: { id: "onlyfans", name: "OnlyFans", kind: "social", rgb: "56, 189, 248", hex: "#38bdf8" },
    tiktok: { id: "tiktok", name: "ТикТок", kind: "social", rgb: "255, 77, 141", hex: "#ff4d8d" },
    instagram: { id: "instagram", name: "Instagram", kind: "social", rgb: "255, 117, 107", hex: "#ff756b" },
    threads: { id: "threads", name: "Threads", kind: "social", rgb: "212, 198, 235", hex: "#d4c6eb" },
    x: { id: "x", name: "X (Twitter)", kind: "social", rgb: "168, 100, 232", hex: "#a864e8" },
    reddit: { id: "reddit", name: "Reddit", kind: "social", rgb: "255, 132, 75", hex: "#ff844b" },
    snapchat: { id: "snapchat", name: "Snapchat", kind: "social", rgb: "255, 190, 85", hex: "#ffbe55" },
    youtube: { id: "youtube", name: "YouTube", kind: "social", rgb: "255, 92, 124", hex: "#ff5c7c" }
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

  function createAccountOperatorDefaults(platformId) {
    return {
      mode: platformId === "whatsapp" ? "drafts" : "autopilot", // "autopilot" | "drafts" | "manual"
      tone: "Лёгкий флирт и дружелюбие",
      language: platformId === "x" || platformId === "onlyfans" ? "EN / RU" : "RU",
      timezone: "UTC+3 (Москва)",
      stopWords: "бесплатно, спам, бот, политика",
      personaPrompt:
        "Общайся живо, короткими фразами, задавай встречные вопросы. При вопросах о настроении отправляй ГС или кружок.",
      delayRange: "15–45 сек",
      typingSim: true,
      recordingSim: true
    };
  }

  function createAntiBanDefaults(idx) {
    const used = 12 + ((idx * 7) % 24);
    const limit = 40;
    return {
      dailyUsed: used,
      dailyLimit: limit,
      health: used > 30 ? "risk" : "healthy", // "healthy" | "risk"
      proxy: `NL-Residential #${idx + 1}`
    };
  }

  function enrichAccount(acc, idx) {
    return {
      ...acc,
      aiOperator: {
        ...createAccountOperatorDefaults(acc.platform),
        ...(acc.aiOperator || {})
      },
      antiBan: {
        ...createAntiBanDefaults(idx),
        ...(acc.antiBan || {})
      }
    };
  }

  function enrichContact(cnt, idx) {
    const defaultReasons = {
      good: "Сам спросил про эксклюзив и готов к следующему шагу",
      ok: "Живой диалог, задаёт вопросы о дне и интересах",
      bad: "Не отвечает больше 48 часов, интерес снизился"
    };
    const defaultCross =
      cnt.id === "cnt-ig-sofia"
        ? [{ platform: "telegram", handle: "@chris_tg" }]
        : cnt.id === "cnt-alex"
          ? [{ platform: "onlyfans", handle: "@max_of_vip" }]
          : [];
    const defaultSent =
      cnt.id === "cnt-alex"
        ? ["med-3", "med-1"]
        : cnt.id === "cnt-elena"
          ? ["med-3"]
          : [];
    const defaultDrafts = [
      {
        id: `dr-${cnt.id}-1`,
        text: "Только освободилась, записала тебе короткий кружок с закатом 🌅",
        mediaId: "med-2"
      },
      {
        id: `dr-${cnt.id}-2`,
        text: "Всё супер! Сейчас пью кофе и разбираю дела, а у тебя как день?",
        mediaId: "med-1"
      }
    ];
    return {
      aiPaused: false,
      warmupReason: defaultReasons[cnt.warmupStatus || "ok"] || defaultReasons.ok,
      lastContactMinutes: cnt.warmupStatus === "bad" ? 2900 : idx % 2 === 0 ? 18 : 260,
      followUpSuggested: cnt.warmupStatus === "bad" || idx % 2 === 1,
      crossLinks: defaultCross,
      sentMediaHistory: defaultSent,
      aiDrafts: defaultDrafts,
      ...cnt
    };
  }

  function enrichMediaItem(item, idx) {
    return {
      variationGroup:
        item.categoryId === "cat-how-are-you"
          ? "как_дела"
          : item.categoryId === "cat-greeting"
            ? "приветствие"
            : item.categoryId === "cat-flirt"
              ? "комплимент"
              : "занята",
      antiRepeat: true,
      whisperAutoFilled: idx < 2,
      ...item
    };
  }

  function createDefaultState() {
    const rawState = {
      activeTab: "profile", // "profile" | "chat" | "traffic" | "media" | "settings"
      chatViewMode: "grid", // "grid" | "kanban"
      chatWarmupFilter: "all", // "all" | "ok" | "good" | "bad"
      sidebarCollapsed: false,
      messengersPanelOpen: false,
      pulsePanelOpen: false,
      messengerFilter: "telegram",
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
          accentHex: "#56ccf2",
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
          accentHex: "#ff4d8d",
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
          accentHex: "#4be8b8",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": false,
            "Статус онлайн": true,
            "Анти-спам": true,
            "Вебхук": true
          },
          customSettings: createCustomSettings("#4be8b8", "wa.me/79994802210")
        },
        {
          id: "acc-of-main",
          platform: "onlyfans",
          name: "Vinda Exclusive",
          handle: "@vinda_of",
          status: "active",
          statusLabel: "онлайн",
          role: "Монетизация",
          secondaryTag: "VIP PPV",
          visibilityBadge: "ПОДКЛЮЧЁН",
          theme: "Leonida Sunset",
          priority: "высокий",
          aboutShort: "Основная страница OnlyFans: рассылки, чат с подписчиками и кастом-заказы.",
          aboutFull:
            "Интегрирован с ИИ-прогревом для персональных ответов, отправки ГС и кружков.",
          accentHex: "#38bdf8",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": true,
            "Статус онлайн": true,
            "Анти-спам": false,
            "Вебхук": true
          },
          customSettings: createCustomSettings("#38bdf8", "onlyfans.com/vinda_of")
        },
        {
          id: "acc-ig-main",
          platform: "instagram",
          name: "Vinda Sunset",
          handle: "@vinda.sunset",
          status: "active",
          statusLabel: "онлайн",
          role: "Трафик",
          secondaryTag: "Reels + DM",
          visibilityBadge: "ПОДКЛЮЧЁН",
          theme: "Leonida Sunset",
          priority: "высокий",
          aboutShort: "Лайфстайл Instagram с автоответом на реакции к Stories и Reels.",
          aboutFull:
            "Прогревает входящий трафик в Direct и переводит тёплую аудиторию в Telegram или OnlyFans.",
          accentHex: "#ff756b",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": true,
            "Статус онлайн": true,
            "Анти-спам": true,
            "Вебхук": true
          },
          customSettings: createCustomSettings("#ff756b", "instagram.com/vinda.sunset")
        },
        {
          id: "acc-th-main",
          platform: "threads",
          name: "Vinda Threads",
          handle: "@vinda.threads",
          status: "active",
          statusLabel: "онлайн",
          role: "Органика",
          secondaryTag: "Посты",
          visibilityBadge: "ПОДКЛЮЧЁН",
          theme: "Miami Midnight",
          priority: "средний",
          aboutShort: "Текстовый трафик и вовлекающие ветки в Threads.",
          aboutFull:
            "Собирает комментарии и переписки для дальнейшего прогрева в Instagram DM.",
          accentHex: "#d4c6eb",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": true,
            "Статус онлайн": false,
            "Анти-спам": true,
            "Вебхук": false
          },
          customSettings: createCustomSettings("#d4c6eb", "threads.net/@vinda.threads")
        },
        {
          id: "acc-x-main",
          platform: "x",
          name: "Vinda X",
          handle: "@vinda_x",
          status: "active",
          statusLabel: "онлайн",
          role: "Трафик",
          secondaryTag: "DM + Feed",
          visibilityBadge: "ПОДКЛЮЧЁН",
          theme: "Vice City Neon",
          priority: "средний",
          aboutShort: "Публикации и входящие сообщения в X (Twitter) для зарубежной аудитории.",
          aboutFull:
            "Быстрые ответы на DM и перевод заинтересованных подписчиков в целевую воронку.",
          accentHex: "#a864e8",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": true,
            "Статус онлайн": true,
            "Анти-спам": true,
            "Вебхук": false
          },
          customSettings: createCustomSettings("#a864e8", "x.com/vinda_x")
        },
        {
          id: "acc-rd-main",
          platform: "reddit",
          name: "AfterHours_RD",
          handle: "u/afterhours_rd",
          status: "busy",
          statusLabel: "в работе",
          role: "Сообщества",
          secondaryTag: "Chat",
          visibilityBadge: "ПОДКЛЮЧЁН",
          theme: "Leonida Sunset",
          priority: "средний",
          aboutShort: "Постинг по сабреддитам и приём сообщений в Reddit Chat.",
          aboutFull:
            "Собирает органические отклики с нишевых веток и передаёт в диалоги.",
          accentHex: "#ff844b",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": true,
            "Статус онлайн": false,
            "Анти-спам": true,
            "Вебхук": false
          },
          customSettings: createCustomSettings("#ff844b", "reddit.com/u/afterhours_rd")
        },
        {
          id: "acc-sc-main",
          platform: "snapchat",
          name: "Vinda Snap",
          handle: "@vinda.snap",
          status: "active",
          statusLabel: "онлайн",
          role: "Ближний круг",
          secondaryTag: "Snaps",
          visibilityBadge: "ПОДКЛЮЧЁН",
          theme: "Leonida Sunset",
          priority: "средний",
          aboutShort: "Ежедневные снапы и короткие кружки для удержания внимания.",
          aboutFull:
            "Повышает доверие аудитории перед переходом к персональным предложениям.",
          accentHex: "#ffbe55",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": true,
            "Статус онлайн": true,
            "Анти-спам": false,
            "Вебхук": false
          },
          customSettings: createCustomSettings("#ffbe55", "snapchat.com/add/vinda.snap")
        },
        {
          id: "acc-yt-main",
          platform: "youtube",
          name: "After Hours Shorts",
          handle: "@AfterHoursShorts",
          status: "active",
          statusLabel: "онлайн",
          role: "Медиа",
          secondaryTag: "Shorts",
          visibilityBadge: "ПОДКЛЮЧЁН",
          theme: "Miami Midnight",
          priority: "по умолчанию",
          aboutShort: "YouTube Shorts и ответы на комментарии с переливом трафика.",
          aboutFull:
            "Привлекает верхний поток зрителей и направляет в закреплённые соцсети.",
          accentHex: "#ff5c7c",
          modules: {
            "Автосинхронизация": true,
            "Приём лидов": false,
            "Статус онлайн": false,
            "Анти-спам": true,
            "Вебхук": false
          },
          customSettings: createCustomSettings("#ff5c7c", "youtube.com/@AfterHoursShorts")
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
          accentHex: "#ff4d8d",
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
          accentHex: "#56ccf2",
          modules: {
            "Уведомления": false,
            "Авто-ответ": false,
            "Закрепить": false,
            "История": true,
            "Тег сделки": true
          },
          customSettings: createCustomSettings("#56ccf2", "crm/contacts/denis_loft")
        },
        {
          id: "cnt-of-mark",
          linkedAccountId: "acc-of-main",
          name: "Марк Стил",
          handle: "@mark_steel",
          status: "active",
          statusLabel: "в диалоге",
          warmupStatus: "good",
          role: "Топ-фан",
          secondaryTag: "PPV",
          visibilityBadge: "АКТИВНЫЙ ЧАТ",
          theme: "Leonida Sunset",
          priority: "высокий",
          aboutShort: "Постоянный подписчик на OnlyFans, интересуется новым эксклюзивом.",
          aboutFull:
            "Хорошо реагирует на голосовые сообщения и короткие кружки по вечерам.",
          accentHex: "#38bdf8",
          modules: {
            "Уведомления": true,
            "Авто-ответ": true,
            "Закрепить": true,
            "История": true,
            "Тег сделки": true
          },
          customSettings: createCustomSettings("#38bdf8", "onlyfans.com/mark_steel")
        },
        {
          id: "cnt-ig-sofia",
          linkedAccountId: "acc-ig-main",
          name: "Крис Вейв",
          handle: "@chris.wave",
          status: "active",
          statusLabel: "в диалоге",
          warmupStatus: "ok",
          role: "Подписчик",
          secondaryTag: "Reels DM",
          visibilityBadge: "АКТИВНЫЙ ЧАТ",
          theme: "Leonida Sunset",
          priority: "средний",
          aboutShort: "Ответил на сторис в Instagram, спрашивает как проходит день.",
          aboutFull:
            "Идёт плавный прогрев через Direct, можно отправить ГС из категории «Как дела».",
          accentHex: "#ff756b",
          modules: {
            "Уведомления": true,
            "Авто-ответ": true,
            "Закрепить": false,
            "История": true,
            "Тег сделки": false
          },
          customSettings: createCustomSettings("#ff756b", "instagram.com/chris.wave")
        },
        {
          id: "cnt-th-leo",
          linkedAccountId: "acc-th-main",
          name: "Лео Старк",
          handle: "@leo.stark",
          status: "active",
          statusLabel: "ждёт ответа",
          warmupStatus: "ok",
          role: "Читатель",
          secondaryTag: "Threads",
          visibilityBadge: "АКТИВНЫЙ ЧАТ",
          theme: "Miami Midnight",
          priority: "средний",
          aboutShort: "Пришёл из обсуждения в Threads и перешёл в личные сообщения.",
          aboutFull:
            "Поддерживает живой разговор, готовится к переводу в основной Telegram.",
          accentHex: "#d4c6eb",
          modules: {
            "Уведомления": true,
            "Авто-ответ": false,
            "Закрепить": false,
            "История": true,
            "Тег сделки": false
          },
          customSettings: createCustomSettings("#d4c6eb", "threads.net/@leo.stark")
        },
        {
          id: "cnt-x-sam",
          linkedAccountId: "acc-x-main",
          name: "Сэм Найт",
          handle: "@sam_knight_us",
          status: "active",
          statusLabel: "в диалоге",
          warmupStatus: "good",
          role: "Подписчик",
          secondaryTag: "X DM",
          visibilityBadge: "АКТИВНЫЙ ЧАТ",
          theme: "Vice City Neon",
          priority: "высокий",
          aboutShort: "Активно общается в X DM, готов к переходу на платную подписку.",
          aboutFull:
            "Англоязычный собеседник, высокий отклик на персональные кружки.",
          accentHex: "#a864e8",
          modules: {
            "Уведомления": true,
            "Авто-ответ": true,
            "Закрепить": true,
            "История": true,
            "Тег сделки": true
          },
          customSettings: createCustomSettings("#a864e8", "x.com/sam_knight_us")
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
          { platform: "telegram", messages: 740, percent: 28 },
          { platform: "onlyfans", messages: 610, percent: 23 },
          { platform: "instagram", messages: 520, percent: 20 },
          { platform: "tiktok", messages: 390, percent: 15 },
          { platform: "threads", messages: 210, percent: 8 },
          { platform: "whatsapp", messages: 165, percent: 6 }
        ],
        funnelFlows: [
          { from: "instagram", to: "onlyfans", visits: 184, readyCount: 52, conversion: "28.3%" },
          { from: "tiktok", to: "telegram", visits: 240, readyCount: 64, conversion: "26.7%" },
          { from: "threads", to: "instagram", visits: 112, readyCount: 25, conversion: "22.3%" },
          { from: "reddit", to: "telegram", visits: 86, readyCount: 19, conversion: "22.1%" }
        ]
      },
      settings: {
        autoBindContacts: true,
        neonIntensity: "high",
        soundNotifications: false,
        currentRole: "owner", // "owner" | "operator"
        assignedAccountIds: ["acc-tg-main", "acc-ig-main", "acc-of-main"],
        webhookUrl: "https://api.fapmen.test/v1/vice-events",
        aiApiKey: "sk-vice-6-afterhours-9401f2b8"
      },
      pulseEvents: [
        {
          id: "pls-1",
          kind: "ready",
          time: "2 мин назад",
          title: "Макс Вега перешёл в «готов»",
          desc: "Телеграмм (@vinda_vice) · Причина ИИ: Сам спросил про эксклюзив"
        },
        {
          id: "pls-2",
          kind: "media",
          time: "14 мин назад",
          title: "ИИ отправил кружок «Кружок из машины на закате»",
          desc: "Крис Вейв (Instagram) · Триггер: вопрос о том, как проходит день"
        },
        {
          id: "pls-3",
          kind: "bad",
          time: "38 мин назад",
          title: "Денис Лофт остывает — статус «плохо»",
          desc: "Ватсап (VIP Консьерж) · Не отвечает > 48 ч, предложен Follow-up"
        },
        {
          id: "pls-4",
          kind: "ai",
          time: "52 мин назад",
          title: "Подготовлены 2 черновика ответа для Алина Неон",
          desc: "ТикТок (After Hours TT) · Ожидает подтверждения оператора"
        }
      ],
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

    rawState.accounts = rawState.accounts.map(enrichAccount);
    rawState.contacts = rawState.contacts.map(enrichContact);
    rawState.mediaItems = rawState.mediaItems.map(enrichMediaItem);
    return rawState;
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
      if (!PLATFORMS[merged.messengerFilter]) {
        merged.messengerFilter = "telegram";
      }
      if (Array.isArray(merged.accounts)) {
        merged.accounts = merged.accounts.map(enrichAccount);
      }
      if (Array.isArray(merged.contacts)) {
        merged.contacts = merged.contacts.map((c, idx) =>
          enrichContact(
            {
              ...c,
              warmupStatus: c.warmupStatus || (idx === 0 ? "good" : idx === 2 ? "bad" : "ok")
            },
            idx
          )
        );
      }
      if (!Array.isArray(merged.mediaCategories) || !merged.mediaCategories.length) {
        merged.mediaCategories = defaults.mediaCategories;
      }
      if (!Array.isArray(merged.mediaItems)) {
        merged.mediaItems = defaults.mediaItems;
      } else {
        merged.mediaItems = merged.mediaItems.map(enrichMediaItem);
      }
      if (!Array.isArray(merged.pulseEvents)) {
        merged.pulseEvents = defaults.pulseEvents;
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

  function addPulseEvent(kind, title, desc) {
    state.pulseEvents.unshift({
      id: `pls-${Date.now()}`,
      kind,
      time: "Только что",
      title,
      desc
    });
    if (state.pulseEvents.length > 25) state.pulseEvents.length = 25;
  }

  function formatContactAge(minutes) {
    const m = Number(minutes) || 0;
    if (m < 60) return `${m} мин назад`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h} ч назад`;
    return `${Math.floor(h / 24)} д назад`;
  }

  function getVisibleAccounts() {
    if (state.settings.currentRole === "operator") {
      const allowed = new Set(state.settings.assignedAccountIds || []);
      return state.accounts.filter((a) => allowed.has(a.id));
    }
    return state.accounts;
  }

  function getVisibleContacts() {
    const allowedIds = new Set(getVisibleAccounts().map((a) => a.id));
    return state.contacts.filter((c) => allowedIds.has(c.linkedAccountId));
  }

  Fapmen.store = {
    PLATFORMS,
    WARMUP_STATES,
    mediaBlobs,
    createCustomSettings,
    enrichAccount,
    enrichContact,
    enrichMediaItem,
    addPulseEvent,
    formatContactAge,
    getVisibleAccounts,
    getVisibleContacts,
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

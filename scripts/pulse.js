(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  function renderPulseDrawer(onRefreshAll) {
    const state = Fapmen.store.getState();
    const { escapeHtml } = Fapmen.store;
    const drawer = document.getElementById("pulse-drawer");
    const backdrop = document.getElementById("pulse-backdrop");
    const badge = document.getElementById("pulse-count-badge");
    const list = document.getElementById("pulse-events-list");

    if (badge) badge.textContent = String(state.pulseEvents.length);
    if (!drawer || !list) return;

    drawer.classList.toggle("is-open", Boolean(state.pulsePanelOpen));
    if (backdrop) backdrop.classList.toggle("is-visible", Boolean(state.pulsePanelOpen));

    if (!state.pulseEvents.length) {
      list.innerHTML = `<div class="media-empty-cat">Событий пока нет. Активность ИИ и смены статусов появятся здесь.</div>`;
      return;
    }

    list.innerHTML = state.pulseEvents
      .map(
        (ev) => `
      <div class="pulse-item is-${escapeHtml(ev.kind)}">
        <div class="pulse-item-top">
          <span class="pulse-kind-dot"></span>
          <span class="pulse-item-title">${escapeHtml(ev.title)}</span>
          <span class="pulse-item-time">${escapeHtml(ev.time)}</span>
        </div>
        <div class="pulse-item-desc">${escapeHtml(ev.desc)}</div>
      </div>
    `
      )
      .join("");
  }

  function simulateWhisperTranscribe(fileName, type) {
    const lower = String(fileName || "").toLowerCase();
    if (lower.includes("kak") || lower.includes("dela") || lower.includes("chill") || lower.includes("mood")) {
      return {
        trigger: "Если спросил «как дела?», «чем занята?» или «как настроение?»",
        transcript: "Привет! Всё отлично, только освободилась, пью кофе и думаю, чем заняться вечером."
      };
    }
    if (lower.includes("hi") || lower.includes("priv") || lower.includes("greet")) {
      return {
        trigger: "Первое знакомство и старт диалога",
        transcript: "Привет! Решила сразу ответить голосом — так намного живее и теплее."
      };
    }
    if (lower.includes("vip") || lower.includes("excl") || lower.includes("smile")) {
      return {
        trigger: "Реакция на комплимент или интерес к эксклюзиву",
        transcript: "Спасибо, очень приятно! У меня как раз есть кое-что особенное на этот вечер."
      };
    }
    return {
      trigger:
        type === "circle"
          ? "Когда собеседник просит кружок или проявляет интерес"
          : "Ответ на живой вопрос в диалоге (подбор по контексту)",
      transcript:
        type === "circle"
          ? "Короткий живой видео-кружок с улыбкой и рассказом о том, как проходит вечер."
          : "Мягкий голосовой ответ от первого лица с вопросом для продолжения диалога."
    };
  }

  function simulateAiMatch(messageText, state) {
    const text = String(messageText || "").toLowerCase().trim();
    if (!text) return null;

    let warmup = "ok";
    let warmupReason = "Нейтральный или вовлекающий вопрос — продолжаем прогрев";
    let targetCatId = "cat-how-are-you";

    if (/эксклюз|подпис|куп|цен|vip|вип|встрет|onlyfans|оплат|скин/i.test(text)) {
      warmup = "good";
      warmupReason = "Прямой запрос на эксклюзив / оффер — собеседник готов";
      targetCatId = "cat-flirt";
    } else if (/отстан|скуч|не хочу|бот|фейк|удали|спам|потом/i.test(text)) {
      warmup = "bad";
      warmupReason = "Негативная реакция или недоверие — требуется внимание оператора";
      targetCatId = "cat-busy";
    } else if (/красив|мил|офиген|класс|секси|любл|нравиш/i.test(text)) {
      warmup = "good";
      warmupReason = "Комплимент и тёплая эмоция — высокий интерес";
      targetCatId = "cat-flirt";
    } else if (/дел|занят|настроен|вечер|что делаешь|как день/i.test(text)) {
      warmup = "ok";
      warmupReason = "Собеседник интересуется жизнью — берём ответ из категории «Как дела»";
      targetCatId = "cat-how-are-you";
    } else if (/привет|здаров|знаком|hi|hello|хай/i.test(text)) {
      warmup = "ok";
      warmupReason = "Начало диалога — нужно первое голосовое или кружок";
      targetCatId = "cat-greeting";
    }

    const enabledInCat = state.mediaItems.filter((m) => m.categoryId === targetCatId && m.aiEnabled);
    const fallbackEnabled = state.mediaItems.filter((m) => m.aiEnabled);
    const picked = enabledInCat[0] || fallbackEnabled[0] || null;
    const category = state.mediaCategories.find((c) => c.id === (picked?.categoryId || targetCatId));

    return {
      warmup,
      warmupInfo: Fapmen.store.getWarmupInfo(warmup),
      warmupReason,
      category,
      media: picked
    };
  }

  Fapmen.pulse = {
    renderPulseDrawer,
    simulateWhisperTranscribe,
    simulateAiMatch
  };
})(window);

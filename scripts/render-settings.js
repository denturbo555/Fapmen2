(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  function renderSettingsTab(container, state, callbacks) {
    const cfg = state.settings;
    const { escapeHtml } = Fapmen.store;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Настройки</h1>
          <p class="page-subtitle">Параметры автоматизации чатов, API-подключений и неонового интерфейса</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-danger-ghost" id="settings-reset-btn">Сбросить демо-данные</button>
        </div>
      </div>

      <div class="account-grid">
        <div class="account-card" style="--acc-rgb: 255, 46, 147;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${Fapmen.icons.tabSettings}</div>
              <div>
                <div class="account-title">Визуал и Поведение</div>
                <div class="account-sub">Настройки темы GTA 6 Vice City и уведомлений</div>
              </div>
            </div>
            <span class="badge-pill-green">активно</span>
          </div>

          <div>
            <span class="field-label">Интенсивность неонового фона</span>
            <div class="segmented-group">
              <button type="button" class="segmented-btn ${cfg.neonIntensity === "high" ? "is-active" : ""}" data-neon-mode="high" style="--card-rgb: 255, 46, 147;">Максимум Vice City</button>
              <button type="button" class="segmented-btn ${cfg.neonIntensity === "balanced" ? "is-active" : ""}" data-neon-mode="balanced" style="--card-rgb: 255, 46, 147;">Спокойный неон</button>
            </div>
          </div>

          <div class="account-footer">
            <label class="toggle-row" id="cfg-autobind-toggle" style="--card-rgb: 255, 46, 147;">
              <span class="switch-track ${cfg.autoBindContacts ? "is-on" : ""}">
                <span class="switch-thumb"></span>
              </span>
              <span class="toggle-state-text">Автопривязка новых собеседников</span>
            </label>

            <label class="toggle-row" id="cfg-sound-toggle" style="--card-rgb: 0, 229, 255;">
              <span class="switch-track ${cfg.soundNotifications ? "is-on" : ""}">
                <span class="switch-thumb"></span>
              </span>
              <span class="toggle-state-text">Звуковые уведомления</span>
            </label>
          </div>
        </div>

        <div class="account-card" style="--acc-rgb: 0, 229, 255;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${Fapmen.icons.key}</div>
              <div>
                <div class="account-title">API и Вебхуки</div>
                <div class="account-sub">Интеграция для «Профиля», «Общения» и «Трафика»</div>
              </div>
            </div>
          </div>

          <div class="account-fields">
            <div>
              <label class="field-label">Webhook URL событий</label>
              <input class="widget-input is-mono" id="cfg-webhook-input" value="${escapeHtml(cfg.webhookUrl)}" />
            </div>

            <div>
              <label class="field-label">AI / Router API Key</label>
              <div class="token-row">
                <input class="widget-input is-mono" type="password" id="cfg-aikey-input" value="${escapeHtml(cfg.aiApiKey)}" />
                <button class="token-reveal-btn" type="button" id="cfg-reveal-btn">ПОКАЗАТЬ</button>
              </div>
            </div>
          </div>

          <div class="account-footer">
            <span style="font-size: 11.5px; color: var(--text-muted);">Сохраняется локально в браузере</span>
            <button class="btn btn-cyan btn-sm" id="cfg-test-hook-btn">Проверить Webhook</button>
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll("[data-neon-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cfg.neonIntensity = btn.dataset.neonMode;
        Fapmen.store.save();
        callbacks.onHeaderSync();
        callbacks.rerender();
      });
    });

    container.querySelector("#cfg-autobind-toggle").addEventListener("click", () => {
      cfg.autoBindContacts = !cfg.autoBindContacts;
      Fapmen.store.save();
      callbacks.rerender();
    });

    container.querySelector("#cfg-sound-toggle").addEventListener("click", () => {
      cfg.soundNotifications = !cfg.soundNotifications;
      Fapmen.store.save();
      callbacks.rerender();
    });

    container.querySelector("#cfg-webhook-input").addEventListener("input", (e) => {
      cfg.webhookUrl = e.target.value;
      Fapmen.store.save();
    });

    container.querySelector("#cfg-aikey-input").addEventListener("input", (e) => {
      cfg.aiApiKey = e.target.value;
      Fapmen.store.save();
    });

    container.querySelector("#cfg-reveal-btn").addEventListener("click", (e) => {
      const inp = container.querySelector("#cfg-aikey-input");
      const hidden = inp.type === "password";
      inp.type = hidden ? "text" : "password";
      e.currentTarget.textContent = hidden ? "СКРЫТЬ" : "ПОКАЗАТЬ";
    });

    container.querySelector("#cfg-test-hook-btn").addEventListener("click", () => {
      callbacks.toast("Webhook отвечает · 34 мс");
    });

    container.querySelector("#settings-reset-btn").addEventListener("click", () => {
      Fapmen.store.reset();
      callbacks.onHeaderSync();
      callbacks.rerender();
      callbacks.toast("Демо-данные сброшены");
    });
  }

  Fapmen.renderSettings = { renderSettingsTab };
})(window);

(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  function renderSettingsTab(container, state, callbacks) {
    const cfg = state.settings;
    const { escapeHtml } = Fapmen.store;
    const isOperator = cfg.currentRole === "operator";
    const assigned = new Set(cfg.assignedAccountIds || []);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Настройки</h1>
          <p class="page-subtitle">Параметры автоматизации чатов, ролей команды, API-подключений и оформления</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-danger-ghost" id="settings-reset-btn">Сбросить демо-данные</button>
        </div>
      </div>

      <div class="account-grid">
        <div class="account-card" style="--acc-rgb: 255, 190, 85;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${Fapmen.icons.shield}</div>
              <div>
                <div class="account-title">Роли и Доступы команды</div>
                <div class="account-sub">Разделение интерфейса для Владельца и Оператора</div>
              </div>
            </div>
            <span class="badge-pill-accent" style="--card-rgb: 255, 190, 85;">${isOperator ? "ОПЕРАТОР" : "ВЛАДЕЛЕЦ"}</span>
          </div>

          <div>
            <span class="field-label">Активная роль (тест переключения)</span>
            <div class="segmented-group">
              <button type="button" class="segmented-btn ${!isOperator ? "is-active" : ""}" data-role-switch="owner" style="--card-rgb: 255, 190, 85;">Владелец (полный доступ)</button>
              <button type="button" class="segmented-btn ${isOperator ? "is-active" : ""}" data-role-switch="operator" style="--card-rgb: 86, 204, 242;">Оператор / Чаттер</button>
            </div>
          </div>

          <div>
            <span class="field-label">Назначенные аккаунты для Оператора</span>
            <div class="chips-list">
              ${state.accounts
                .map(
                  (acc) => `
                <button
                  type="button"
                  class="chip-toggle ${assigned.has(acc.id) ? "is-on" : ""}"
                  style="--card-rgb: 86, 204, 242;"
                  data-toggle-assigned="${acc.id}"
                >${escapeHtml(acc.name)}</button>
              `
                )
                .join("")}
            </div>
          </div>
        </div>

        <div class="account-card" style="--acc-rgb: 255, 77, 141;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${Fapmen.icons.tabSettings}</div>
              <div>
                <div class="account-title">Визуал и Поведение</div>
                <div class="account-sub">Настройки тёмного интерфейса и уведомлений</div>
              </div>
            </div>
            <span class="badge-pill-green">активно</span>
          </div>

          <div>
            <span class="field-label">Оттенок фона</span>
            <div class="segmented-group">
              <button type="button" class="segmented-btn ${cfg.neonIntensity === "high" ? "is-active" : ""}" data-neon-mode="high" style="--card-rgb: 255, 77, 141;">Тёплые сумерки</button>
              <button type="button" class="segmented-btn ${cfg.neonIntensity === "balanced" ? "is-active" : ""}" data-neon-mode="balanced" style="--card-rgb: 255, 77, 141;">Глубокий тёмный</button>
            </div>
          </div>

          <div class="account-footer">
            <label class="toggle-row" id="cfg-autobind-toggle" style="--card-rgb: 255, 77, 141;">
              <span class="switch-track ${cfg.autoBindContacts ? "is-on" : ""}">
                <span class="switch-thumb"></span>
              </span>
              <span class="toggle-state-text">Автопривязка новых собеседников</span>
            </label>

            <label class="toggle-row" id="cfg-sound-toggle" style="--card-rgb: 86, 204, 242;">
              <span class="switch-track ${cfg.soundNotifications ? "is-on" : ""}">
                <span class="switch-thumb"></span>
              </span>
              <span class="toggle-state-text">Звуковые уведомления</span>
            </label>
          </div>
        </div>

        <div class="account-card" style="--acc-rgb: 86, 204, 242;">
          <div class="account-card-head">
            <div class="account-card-id">
              <div class="account-icon-box">${Fapmen.icons.key}</div>
              <div>
                <div class="account-title">API и Вебхуки</div>
                <div class="account-sub">Интеграция для «Профиля», «Общения» и «Трафика»</div>
              </div>
            </div>
          </div>

          ${
            isOperator
              ? `<div class="media-empty-cat">API-ключи и настройки вебхуков доступны только для роли <strong>Владелец</strong>.</div>`
              : `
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
          `
          }
        </div>
      </div>
    `;

    container.querySelectorAll("[data-role-switch]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cfg.currentRole = btn.dataset.roleSwitch;
        Fapmen.store.save();
        callbacks.onHeaderSync();
        callbacks.toast(
          cfg.currentRole === "operator" ? "Включён режим: Оператор / Чаттер" : "Включён режим: Владелец"
        );
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-toggle-assigned]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const id = chip.dataset.toggleAssigned;
        const set = new Set(cfg.assignedAccountIds || []);
        if (set.has(id)) set.delete(id);
        else set.add(id);
        cfg.assignedAccountIds = Array.from(set);
        Fapmen.store.save();
        callbacks.onHeaderSync();
        callbacks.rerender();
      });
    });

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

    const whInput = container.querySelector("#cfg-webhook-input");
    if (whInput) {
      whInput.addEventListener("input", (e) => {
        cfg.webhookUrl = e.target.value;
        Fapmen.store.save();
      });
    }

    const aiInput = container.querySelector("#cfg-aikey-input");
    if (aiInput) {
      aiInput.addEventListener("input", (e) => {
        cfg.aiApiKey = e.target.value;
        Fapmen.store.save();
      });
    }

    const revBtn = container.querySelector("#cfg-reveal-btn");
    if (revBtn) {
      revBtn.addEventListener("click", (e) => {
        const inp = container.querySelector("#cfg-aikey-input");
        const hidden = inp.type === "password";
        inp.type = hidden ? "text" : "password";
        e.currentTarget.textContent = hidden ? "СКРЫТЬ" : "ПОКАЗАТЬ";
      });
    }

    const hookBtn = container.querySelector("#cfg-test-hook-btn");
    if (hookBtn) {
      hookBtn.addEventListener("click", () => {
        callbacks.toast("Webhook отвечает · 34 мс");
      });
    }

    container.querySelector("#settings-reset-btn").addEventListener("click", () => {
      Fapmen.store.reset();
      callbacks.onHeaderSync();
      callbacks.rerender();
      callbacks.toast("Демо-данные сброшены");
    });
  }

  Fapmen.renderSettings = { renderSettingsTab };
})(window);

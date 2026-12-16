(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  function statusClass(status) {
    if (status === "active") return "is-active";
    if (status === "busy") return "is-busy";
    return "";
  }

  function countFilledSettings(cs) {
    let filled = 0;
    if (cs.visibilityMode) filled += 1;
    if (cs.autoReplySwitch) filled += 1;
    if (cs.verifiedCheck) filled += 1;
    if (cs.jsonConfig && cs.jsonConfig.trim() && cs.jsonConfig.trim() !== "{}") filled += 1;
    if (cs.secretToken && cs.secretToken.trim()) filled += 1;
    if (cs.paragraphNote && cs.paragraphNote.trim()) filled += 1;
    if (cs.accentHex && cs.accentHex.trim()) filled += 1;
    if (cs.customSlug && cs.customSlug.trim()) filled += 1;
    return filled;
  }

  function renderPlatformPill(platformId) {
    const plat = Fapmen.store.getPlatformInfo(platformId);
    const icon = Fapmen.icons[plat.id] || Fapmen.icons.telegram;
    return `
      <span class="platform-badge" style="--plat-rgb: ${plat.rgb};">
        ${icon}
        <span>${Fapmen.store.escapeHtml(plat.name)}</span>
      </span>
    `;
  }

  function renderWarmupBadge(item) {
    const w = Fapmen.store.getWarmupInfo(item.warmupStatus);
    return `
      <button
        type="button"
        class="warmup-pill ${w.className}"
        data-cycle-warmup="${item.id}"
        title="${Fapmen.store.escapeHtml(w.hint)} (клик — сменить тест-статус)"
      >
        ${Fapmen.icons.aiSpark}
        <span class="dot"></span>
        <span>${Fapmen.store.escapeHtml(w.label)}</span>
      </button>
    `;
  }

  /**
   * Renders a compact card for either an Account (Профиль) or a Contact (Общение).
   */
  function renderCompactCard(item, options) {
    const { escapeHtml, hexToRgb, getAccountById } = Fapmen.store;
    const rgb = hexToRgb(item.accentHex);
    const previewText = item.aboutShort || "Описание не задано";
    const linkedAccount = options.isContact ? getAccountById(item.linkedAccountId) : null;
    const platformId = options.isContact ? linkedAccount?.platform || "telegram" : item.platform;
    const actionLabel = options.isContact ? "Перейти в чат" : "Перейти в мессенджер";

    return `
      <article
        class="bio-card"
        data-expand-entity="${item.id}"
        style="--card-rgb: ${rgb}; --card-hex: ${escapeHtml(item.accentHex)};"
      >
        <div class="bio-card-top">
          <div class="bio-card-head-row">
            ${
              options.isContact
                ? renderWarmupBadge(item)
                : `<span class="status-pill ${statusClass(item.status)}">
                    <span class="dot"></span>
                    <span>${escapeHtml(item.statusLabel)}</span>
                  </span>`
            }
            ${renderPlatformPill(platformId)}
          </div>

          <div class="bio-card-identity">
            <div class="bio-avatar">${Fapmen.icons.avatarSpark}</div>
            <div class="bio-card-names">
              <div class="bio-card-name">${escapeHtml(item.name || "Без имени")}</div>
              <div class="bio-card-handle">${escapeHtml(item.handle || "@username")}</div>
            </div>
          </div>

          <p class="bio-card-desc ${item.aboutShort ? "" : "is-empty"}">${escapeHtml(previewText)}</p>
        </div>

        <div class="bio-card-bottom">
          ${
            options.isContact
              ? `<div class="linked-account-chip">${Fapmen.icons.link}<span>${escapeHtml(
                  linkedAccount ? `${linkedAccount.name} (${linkedAccount.handle})` : "Аккаунт не привязан"
                )}</span></div>`
              : ""
          }

          <div class="bio-tags-row">
            <span class="bio-tag-primary">${escapeHtml(item.role || "Участник")}</span>
            ${item.secondaryTag ? `<span class="bio-tag-secondary">${escapeHtml(item.secondaryTag)}</span>` : ""}
          </div>

          <div class="bio-card-actions-row">
            <button class="bio-card-action-btn" type="button" data-open-target="${item.id}">
              <span>${actionLabel}</span>
              ${Fapmen.icons.externalArrow}
            </button>
            <button
              class="bio-card-expand-btn"
              type="button"
              data-expand-entity="${item.id}"
              title="${escapeHtml(options.expandLabel || "Раскрыть карточку")}"
              aria-label="Раскрыть карточку"
            >
              ${Fapmen.icons.expand}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  /**
   * Renders an expanded card in-place inside the grid with animated Vice City border.
   */
  function renderExpandedCard(item, options, state) {
    const { escapeHtml, hexToRgb, getAccountById, PLATFORMS } = Fapmen.store;
    const rgb = hexToRgb(item.accentHex);
    const cs = item.customSettings;
    const filledCount = countFilledSettings(cs);
    const moduleNames = Object.keys(item.modules || {});
    const linkedAccount = options.isContact ? getAccountById(item.linkedAccountId) : null;
    const platformId = options.isContact ? linkedAccount?.platform || "telegram" : item.platform;

    return `
      <article
        class="bio-card-expanded"
        id="expanded-entity-${item.id}"
        style="--card-rgb: ${rgb}; --card-hex: ${escapeHtml(item.accentHex)};"
      >
        <div class="expanded-top-status-bar" style="gap: 10px; flex-wrap: wrap;">
          <button
            class="status-pill status-pill-btn ${statusClass(item.status)}"
            type="button"
            data-cycle-status="${item.id}"
            title="Нажмите, чтобы сменить статус"
          >
            <span class="dot"></span>
            <span>${escapeHtml(item.statusLabel)}</span>
          </button>
          ${options.isContact ? renderWarmupBadge(item) : ""}
        </div>

        <div class="expanded-header">
          <div class="expanded-identity">
            <div class="expanded-avatar">${Fapmen.icons.avatarSpark}</div>
            <div>
              <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
                <div class="expanded-title" data-live-name="${item.id}">${escapeHtml(item.name || "Без имени")}</div>
                ${renderPlatformPill(platformId)}
              </div>
              <div class="expanded-handle">${escapeHtml(item.handle || "@username")}</div>
            </div>
          </div>

          <div class="expanded-header-actions">
            <button class="btn btn-primary btn-sm" type="button" data-open-target="${item.id}">
              <span>${options.isContact ? "Перейти в чат" : "Перейти в мессенджер"}</span>
              ${Fapmen.icons.externalArrow}
            </button>
            <button class="btn btn-outline btn-sm" type="button" data-collapse-entity="${item.id}">
              ${Fapmen.icons.collapse}
              <span>Свернуть</span>
            </button>
            <button class="icon-square-btn" type="button" data-delete-entity="${item.id}" title="Удалить карточку">
              ${Fapmen.icons.trash}
            </button>
          </div>
        </div>

        <div class="section-divider">
          <span class="section-divider-label">${escapeHtml(options.sectionTitle)}</span>
          <span class="section-divider-line"></span>
          <button class="badge-pill-accent" type="button" data-toggle-vis-badge="${item.id}">
            ${escapeHtml(item.visibilityBadge || "АКТИВЕН")}
          </button>
        </div>

        <div class="expanded-form-grid">
          <div class="form-col">
            <label class="underlined-field">
              <span class="underlined-label">Имя / Название</span>
              <input class="underlined-input" data-entity-field="name" data-entity-id="${item.id}" value="${escapeHtml(item.name)}" />
            </label>

            ${
              options.isContact
                ? `
              <label class="underlined-field">
                <span class="underlined-label">ИИ-статус прогрева</span>
                <select class="underlined-select" data-entity-field="warmupStatus" data-entity-id="${item.id}">
                  <option value="ok" ${item.warmupStatus === "ok" ? "selected" : ""}>прогрев (всё ок)</option>
                  <option value="good" ${item.warmupStatus === "good" ? "selected" : ""}>готов (всё хорошо)</option>
                  <option value="bad" ${item.warmupStatus === "bad" ? "selected" : ""}>плохо (риск)</option>
                </select>
              </label>

              <label class="underlined-field">
                <span class="underlined-label">Привязанный аккаунт</span>
                <select class="underlined-select" data-entity-field="linkedAccountId" data-entity-id="${item.id}">
                  ${state.accounts
                    .map(
                      (acc) =>
                        `<option value="${acc.id}" ${acc.id === item.linkedAccountId ? "selected" : ""}>${escapeHtml(
                          `${acc.name} (${acc.handle}) — ${Fapmen.store.getPlatformInfo(acc.platform).name}`
                        )}</option>`
                    )
                    .join("")}
                </select>
              </label>
            `
                : `
              <label class="underlined-field">
                <span class="underlined-label">Мессенджер</span>
                <select class="underlined-select" data-entity-field="platform" data-entity-id="${item.id}">
                  ${Object.values(PLATFORMS)
                    .map(
                      (p) =>
                        `<option value="${p.id}" ${p.id === item.platform ? "selected" : ""}>${escapeHtml(p.name)}</option>`
                    )
                    .join("")}
                </select>
              </label>
            `
            }

            <label class="underlined-field">
              <span class="underlined-label">Роль / Тег</span>
              <input class="underlined-input" data-entity-field="role" data-entity-id="${item.id}" value="${escapeHtml(item.role)}" />
            </label>

            <label class="underlined-field">
              <span class="underlined-label">Тема оформления</span>
              <select class="underlined-select" data-entity-field="theme" data-entity-id="${item.id}">
                <option value="Vice City Neon" ${item.theme === "Vice City Neon" ? "selected" : ""}>Vice City Neon</option>
                <option value="Leonida Sunset" ${item.theme === "Leonida Sunset" ? "selected" : ""}>Leonida Sunset</option>
                <option value="Miami Midnight" ${item.theme === "Miami Midnight" ? "selected" : ""}>Miami Midnight</option>
              </select>
            </label>
          </div>

          <div class="form-col">
            <label class="underlined-field">
              <span class="underlined-label">Коротко: описание / статус</span>
              <textarea class="underlined-textarea" data-entity-field="aboutShort" data-entity-id="${item.id}" placeholder="Краткая сводка">${escapeHtml(item.aboutShort)}</textarea>
            </label>

            <label class="underlined-field">
              <span class="underlined-label">Подробные заметки / сценарий</span>
              <textarea class="underlined-textarea" style="min-height: 82px;" data-entity-field="aboutFull" data-entity-id="${item.id}" placeholder="Детали общения, воронка или заметки">${escapeHtml(item.aboutFull)}</textarea>
            </label>
          </div>
        </div>

        <div class="chips-block">
          <div class="chips-header">
            <span>Модули и права</span>
            <span class="badge-pill-green">активно</span>
          </div>
          <div class="chips-list">
            ${moduleNames
              .map(
                (mod) => `
              <button
                type="button"
                class="chip-toggle ${item.modules[mod] ? "is-on" : ""}"
                data-toggle-module="${escapeHtml(mod)}"
                data-entity-id="${item.id}"
              >${escapeHtml(mod)}</button>
            `
              )
              .join("")}
          </div>
        </div>

        <div class="section-divider">
          <span class="section-divider-label">
            <span>СВОИ НАСТРОЙКИ</span>
            <span class="section-divider-count" data-filled-count="${item.id}">${filledCount}/8</span>
          </span>
          <span class="section-divider-line"></span>
          <span class="badge-pill-green">автосохранение</span>
        </div>

        <div class="widgets-subgroup-label">ПАРАМЕТРЫ КАРТОЧКИ 8</div>

        <div class="widgets-grid">
          <div class="widget-box">
            <div class="widget-box-head">
              <div class="widget-box-titles">
                <span class="widget-title">Режим</span>
                <span class="widget-desc">переключение кликом</span>
              </div>
              <span class="widget-type-tag">ВЫБОР</span>
            </div>
            <div class="segmented-group">
              ${["Активен", "По запросу", "Скрыт"]
                .map(
                  (opt) => `
                <button
                  type="button"
                  class="segmented-btn ${cs.visibilityMode === opt ? "is-active" : ""}"
                  data-seg-opt="${opt}"
                  data-entity-id="${item.id}"
                >${opt}</button>
              `
                )
                .join("")}
            </div>
          </div>

          <div class="widget-box">
            <div class="widget-box-head">
              <div class="widget-box-titles">
                <span class="widget-title">Авто-ответ</span>
                <span class="widget-desc">вкл или выкл одним кликом</span>
              </div>
              <span class="widget-type-tag">ДА/НЕТ</span>
            </div>
            <label class="toggle-row" data-toggle-cs="autoReplySwitch" data-entity-id="${item.id}">
              <span class="switch-track ${cs.autoReplySwitch ? "is-on" : ""}">
                <span class="switch-thumb"></span>
              </span>
              <span class="toggle-state-text">${cs.autoReplySwitch ? "вкл" : "выкл"}</span>
            </label>
          </div>

          <div class="widget-box">
            <div class="widget-box-head">
              <div class="widget-box-titles">
                <span class="widget-title">Верификация</span>
                <span class="widget-desc">флажок подтверждения</span>
              </div>
              <span class="widget-type-tag">ФЛАЖОК</span>
            </div>
            <label class="checkbox-row" data-toggle-cs="verifiedCheck" data-entity-id="${item.id}">
              <span class="custom-checkbox ${cs.verifiedCheck ? "is-checked" : ""}">
                ${Fapmen.icons.check}
              </span>
              <span class="toggle-state-text">${cs.verifiedCheck ? "да" : "нет"}</span>
            </label>
          </div>

          <div class="widget-box">
            <div class="widget-box-head">
              <div class="widget-box-titles">
                <span class="widget-title">JSON</span>
                <span class="widget-desc">маршруты и лимиты</span>
              </div>
              <span class="widget-type-tag">JSON</span>
            </div>
            <input class="widget-input is-mono" data-cs-input="jsonConfig" data-entity-id="${item.id}" value="${escapeHtml(cs.jsonConfig)}" />
          </div>

          <div class="widget-box">
            <div class="widget-box-head">
              <div class="widget-box-titles">
                <span class="widget-title">Секрет</span>
                <span class="widget-desc">токен или ключ сессии</span>
              </div>
              <span class="widget-type-tag">ТОКЕН</span>
            </div>
            <div class="token-row">
              <input class="widget-input is-mono" type="password" id="entity-secret-${item.id}" data-cs-input="secretToken" data-entity-id="${item.id}" value="${escapeHtml(cs.secretToken)}" />
              <button class="token-reveal-btn" type="button" data-reveal-secret="entity-secret-${item.id}">ПОКАЗАТЬ</button>
            </div>
          </div>

          <div class="widget-box">
            <div class="widget-box-head">
              <div class="widget-box-titles">
                <span class="widget-title">Заметка</span>
                <span class="widget-desc">многострочный комментарий</span>
              </div>
              <span class="widget-type-tag">АБЗАЦ</span>
            </div>
            <textarea class="widget-textarea" data-cs-input="paragraphNote" data-entity-id="${item.id}">${escapeHtml(cs.paragraphNote)}</textarea>
          </div>

          <div class="widget-box">
            <div class="widget-box-head">
              <div class="widget-box-titles">
                <span class="widget-title">Неоновый цвет</span>
                <span class="widget-desc">оттенок свечения карточки</span>
              </div>
              <span class="widget-type-tag">HEX</span>
            </div>
            <div class="hex-row">
              <div class="hex-swatch-wrap" style="background: ${escapeHtml(item.accentHex)};">
                <input class="hex-swatch-input" type="color" data-hex-picker="${item.id}" value="${escapeHtml(item.accentHex)}" />
              </div>
              <input class="widget-input is-mono" data-hex-text="${item.id}" value="${escapeHtml(item.accentHex)}" maxlength="7" placeholder="#ff2e93" />
            </div>
          </div>

          <div class="widget-box">
            <div class="widget-box-head">
              <div class="widget-box-titles">
                <span class="widget-title">Ссылка / Идентификатор</span>
                <span class="widget-desc">одна строка</span>
              </div>
              <span class="widget-type-tag">ТЕКСТ</span>
            </div>
            <input class="widget-input" data-cs-input="customSlug" data-entity-id="${item.id}" value="${escapeHtml(cs.customSlug)}" />
          </div>
        </div>
      </article>
    `;
  }

  /**
   * Binds interactive events for any collection of expandable cards (accounts or contacts).
   */
  function bindEntityCardEvents(container, items, options, callbacks) {
    const findItem = (id) => items.find((i) => i.id === id);

    container.querySelectorAll("[data-open-target]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = findItem(btn.dataset.openTarget);
        if (!item) return;
        const linked = options.isContact ? Fapmen.store.getAccountById(item.linkedAccountId) : null;
        const platId = options.isContact ? linked?.platform || "telegram" : item.platform;
        const platName = Fapmen.store.getPlatformInfo(platId).name;
        const msg = options.isContact
          ? `Переход в чат с «${item.name}» (${platName})`
          : `Переход в мессенджер ${platName} («${item.name}»)`;
        callbacks.toast(msg);
      });
    });

    container.querySelectorAll("[data-cycle-warmup]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const item = findItem(btn.dataset.cycleWarmup);
        if (!item) return;
        const order = ["ok", "good", "bad"];
        const idx = order.indexOf(item.warmupStatus || "ok");
        item.warmupStatus = order[(idx + 1) % order.length];
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-expand-entity]").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        options.setExpandedId(el.dataset.expandEntity);
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-collapse-entity]").forEach((btn) => {
      btn.addEventListener("click", () => {
        options.setExpandedId(null);
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-cycle-status]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = findItem(btn.dataset.cycleStatus);
        if (!item) return;
        const cycle = options.statusCycle;
        const idx = cycle.findIndex((s) => s.status === item.status);
        const next = cycle[(idx + 1) % cycle.length];
        item.status = next.status;
        item.statusLabel = next.label;
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-toggle-vis-badge]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = findItem(btn.dataset.toggleVisBadge);
        if (!item) return;
        item.visibilityBadge = item.visibilityBadge === options.badgePair[0] ? options.badgePair[1] : options.badgePair[0];
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-delete-entity]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.deleteEntity;
        options.onDelete(id);
        Fapmen.store.save();
        callbacks.onSidebarSync();
        callbacks.toast(options.deleteToast);
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-entity-field]").forEach((input) => {
      const eventName = input.tagName === "SELECT" ? "change" : "input";
      input.addEventListener(eventName, (e) => {
        const item = findItem(input.dataset.entityId);
        if (!item) return;
        const field = input.dataset.entityField;
        item[field] = e.target.value;
        if (field === "name") {
          const live = container.querySelector(`[data-live-name="${item.id}"]`);
          if (live) live.textContent = e.target.value || "Без имени";
        }
        Fapmen.store.save();
        if (field === "platform" || field === "linkedAccountId" || field === "warmupStatus") {
          callbacks.rerender();
        }
      });
    });

    container.querySelectorAll("[data-toggle-module]").forEach((chip) => {
      chip.addEventListener("click", () => {
        const item = findItem(chip.dataset.entityId);
        if (!item) return;
        const mod = chip.dataset.toggleModule;
        item.modules[mod] = !item.modules[mod];
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-seg-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = findItem(btn.dataset.entityId);
        if (!item) return;
        item.customSettings.visibilityMode = btn.dataset.segOpt;
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-toggle-cs]").forEach((el) => {
      el.addEventListener("click", () => {
        const item = findItem(el.dataset.entityId);
        if (!item) return;
        const key = el.dataset.toggleCs;
        item.customSettings[key] = !item.customSettings[key];
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-cs-input]").forEach((input) => {
      input.addEventListener("input", (e) => {
        const item = findItem(input.dataset.entityId);
        if (!item) return;
        const key = input.dataset.csInput;
        item.customSettings[key] = e.target.value;
        if (key === "jsonConfig") {
          try {
            JSON.parse(e.target.value || "{}");
            input.classList.remove("is-invalid");
          } catch (_err) {
            input.classList.add("is-invalid");
          }
        }
        const countEl = container.querySelector(`[data-filled-count="${item.id}"]`);
        if (countEl) countEl.textContent = `${countFilledSettings(item.customSettings)}/8`;
        Fapmen.store.save();
      });
    });

    container.querySelectorAll("[data-reveal-secret]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const input = container.querySelector(`#${btn.dataset.revealSecret}`);
        if (!input) return;
        const isHidden = input.type === "password";
        input.type = isHidden ? "text" : "password";
        btn.textContent = isHidden ? "СКРЫТЬ" : "ПОКАЗАТЬ";
      });
    });

    function applyHexColor(entityId, hexValue) {
      const item = findItem(entityId);
      if (!item || !/^#[0-9a-fA-F]{6}$/.test(hexValue)) return;
      item.accentHex = hexValue;
      item.customSettings.accentHex = hexValue;
      const expandedEl = container.querySelector(`#expanded-entity-${entityId}`);
      if (expandedEl) {
        expandedEl.style.setProperty("--card-rgb", Fapmen.store.hexToRgb(hexValue));
        expandedEl.style.setProperty("--card-hex", hexValue);
      }
      const swatch = container.querySelector(`[data-hex-picker="${entityId}"]`)?.parentElement;
      if (swatch) swatch.style.background = hexValue;
      Fapmen.store.save();
    }

    container.querySelectorAll("[data-hex-picker]").forEach((picker) => {
      picker.addEventListener("input", (e) => {
        const id = picker.dataset.hexPicker;
        const text = container.querySelector(`[data-hex-text="${id}"]`);
        if (text) text.value = e.target.value;
        applyHexColor(id, e.target.value);
      });
    });

    container.querySelectorAll("[data-hex-text]").forEach((textInput) => {
      textInput.addEventListener("input", (e) => {
        const id = textInput.dataset.hexText;
        const val = e.target.value.trim();
        const picker = container.querySelector(`[data-hex-picker="${id}"]`);
        if (/^#[0-9a-fA-F]{6}$/.test(val)) {
          if (picker) picker.value = val;
          applyHexColor(id, val);
        }
      });
    });
  }

  Fapmen.cardRenderer = {
    renderCompactCard,
    renderExpandedCard,
    bindEntityCardEvents
  };
})(window);

(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  function renderChatTab(container, state, callbacks) {
    const plat = Fapmen.store.getPlatformInfo(state.messengerFilter);
    const visibleContacts = Fapmen.store.getVisibleContacts();
    const byPlatform = visibleContacts.filter((cnt) => {
      const linked = Fapmen.store.getAccountById(cnt.linkedAccountId);
      return (linked?.platform || "telegram") === plat.id;
    });

    const viewMode = state.chatViewMode || "grid";
    const warmupFilter = state.chatWarmupFilter || "all";
    const filteredContacts =
      warmupFilter === "all"
        ? byPlatform
        : byPlatform.filter((c) => (c.warmupStatus || "ok") === warmupFilter);

    const options = {
      isContact: true,
      sectionTitle: "КАРТОЧКА СОБЕСЕДНИКА",
      expandLabel: "Раскрыть профиль",
      badgePair: ["АКТИВНЫЙ ЧАТ", "АРХИВ"],
      deleteToast: "Карточка собеседника удалена",
      statusCycle: [
        { status: "active", label: "в диалоге" },
        { status: "busy", label: "ждёт ответа" },
        { status: "idle", label: "пауза" }
      ],
      setExpandedId(id) {
        state.expandedContactId = id;
      },
      onDelete(id) {
        state.contacts = state.contacts.filter((c) => c.id !== id);
        if (state.expandedContactId === id) state.expandedContactId = null;
      }
    };

    const expandedItem = filteredContacts.find((c) => c.id === state.expandedContactId) || null;

    const kanbanColumns = [
      { key: "ok", title: "Прогрев", pillClass: "is-warmup" },
      { key: "good", title: "Готов", pillClass: "is-ready" },
      { key: "bad", title: "Плохо", pillClass: "is-bad" }
    ];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Общение</h1>
          <p class="page-subtitle">
            Площадка: ${Fapmen.store.escapeHtml(plat.name)} · Собеседников: ${filteredContacts.length}
          </p>
        </div>
        <div class="page-actions">
          <div class="segmented-group">
            <button type="button" class="segmented-btn ${viewMode === "grid" ? "is-active" : ""}" data-chat-view="grid" style="--card-rgb: 86, 204, 242;">
              Сетка
            </button>
            <button type="button" class="segmented-btn ${viewMode === "kanban" ? "is-active" : ""}" data-chat-view="kanban" style="--card-rgb: 255, 77, 141;">
              Воронка
            </button>
          </div>

          <button class="btn btn-primary" id="chat-add-contact-btn">
            ${Fapmen.icons.plus}
            <span>Добавить собеседника</span>
          </button>
        </div>
      </div>

      ${
        viewMode === "grid"
          ? `
        <div style="margin-bottom: 16px;">
          <div class="segmented-group">
            ${[
              { id: "all", label: `Все (${byPlatform.length})` },
              { id: "ok", label: `Прогрев (${byPlatform.filter((c) => c.warmupStatus === "ok").length})` },
              { id: "good", label: `Готов (${byPlatform.filter((c) => c.warmupStatus === "good").length})` },
              { id: "bad", label: `Плохо (${byPlatform.filter((c) => c.warmupStatus === "bad").length})` }
            ]
              .map(
                (f) => `
              <button type="button" class="segmented-btn ${warmupFilter === f.id ? "is-active" : ""}" data-warmup-filter="${f.id}" style="--card-rgb: 255, 190, 85;">
                ${f.label}
              </button>
            `
              )
              .join("")}
          </div>
        </div>

        <section class="cards-section-panel">
          <div class="cards-grid-3">
            ${filteredContacts
              .map((cnt) =>
                state.expandedContactId === cnt.id
                  ? Fapmen.cardRenderer.renderExpandedCard(cnt, options, state)
                  : Fapmen.cardRenderer.renderCompactCard(cnt, options)
              )
              .join("")}

            <button class="bio-add-placeholder" type="button" id="chat-placeholder-add">
              ${Fapmen.icons.plus}
              <span>Добавить собеседника (${Fapmen.store.escapeHtml(plat.name)})</span>
            </button>
          </div>
        </section>
      `
          : `
        ${
          expandedItem
            ? `<div style="margin-bottom: 18px;">${Fapmen.cardRenderer.renderExpandedCard(expandedItem, options, state)}</div>`
            : ""
        }
        <div class="kanban-board">
          ${kanbanColumns
            .map((col) => {
              const colItems = byPlatform.filter((c) => (c.warmupStatus || "ok") === col.key);
              return `
              <section class="kanban-col">
                <div class="kanban-col-head">
                  <span class="warmup-pill ${col.pillClass}" style="cursor: default;">
                    <span class="dot"></span>
                    <span>${col.title}</span>
                  </span>
                  <span class="nav-count-pill">${colItems.length}</span>
                </div>
                <div class="kanban-col-body">
                  ${
                    colItems.length
                      ? colItems.map((cnt) => Fapmen.cardRenderer.renderCompactCard(cnt, options)).join("")
                      : `<div class="media-empty-cat">Нет собеседников в этом статусе</div>`
                  }
                </div>
              </section>
            `;
            })
            .join("")}
        </div>
      `
      }
    `;

    Fapmen.cardRenderer.bindEntityCardEvents(container, state.contacts, options, callbacks);

    container.querySelectorAll("[data-chat-view]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.chatViewMode = btn.dataset.chatView;
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-warmup-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.chatWarmupFilter = btn.dataset.warmupFilter;
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelector("#chat-add-contact-btn").addEventListener("click", () => {
      callbacks.openAddContactModal();
    });

    const ph = container.querySelector("#chat-placeholder-add");
    if (ph) {
      ph.addEventListener("click", () => {
        callbacks.openAddContactModal();
      });
    }
  }

  Fapmen.renderChat = { renderChatTab };
})(window);

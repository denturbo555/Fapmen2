(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  function renderChatTab(container, state, callbacks) {
    const filter = state.messengerFilter;
    const filteredContacts =
      filter === "all"
        ? state.contacts
        : state.contacts.filter((cnt) => {
            const linked = Fapmen.store.getAccountById(cnt.linkedAccountId);
            return (linked?.platform || "telegram") === filter;
          });

    const filterLabel =
      filter === "all" ? "Все мессенджеры" : Fapmen.store.getPlatformInfo(filter).name;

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

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Общение</h1>
          <p class="page-subtitle">
            Собеседники с привязкой к аккаунтам: ${filteredContacts.length} · Фильтр: ${Fapmen.store.escapeHtml(filterLabel)}
          </p>
        </div>
        <div class="page-actions">
          ${
            filter !== "all"
              ? `<button class="btn btn-outline" id="chat-clear-filter-btn">Показать все</button>`
              : ""
          }
          <button class="btn btn-primary" id="chat-add-contact-btn">
            ${Fapmen.icons.plus}
            <span>Добавить собеседника</span>
          </button>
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
            <span>Добавить собеседника</span>
          </button>
        </div>
      </section>
    `;

    Fapmen.cardRenderer.bindEntityCardEvents(container, state.contacts, options, callbacks);

    container.querySelector("#chat-add-contact-btn").addEventListener("click", () => {
      callbacks.openAddContactModal();
    });

    container.querySelector("#chat-placeholder-add").addEventListener("click", () => {
      callbacks.openAddContactModal();
    });

    const clearBtn = container.querySelector("#chat-clear-filter-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        state.messengerFilter = "all";
        Fapmen.store.save();
        callbacks.onHeaderSync();
        callbacks.rerender();
      });
    }
  }

  Fapmen.renderChat = { renderChatTab };
})(window);

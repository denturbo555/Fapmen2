(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  function renderProfileTab(container, state, callbacks) {
    const filter = state.messengerFilter;
    const filteredAccounts =
      filter === "all" ? state.accounts : state.accounts.filter((acc) => acc.platform === filter);

    const filterLabel =
      filter === "all" ? "Все мессенджеры" : Fapmen.store.getPlatformInfo(filter).name;

    const options = {
      isContact: false,
      sectionTitle: "НАСТРОЙКИ АККАУНТА",
      expandLabel: "Открыть аккаунт",
      badgePair: ["ПОДКЛЮЧЁН", "ЧЕРНОВИК"],
      deleteToast: "Аккаунт и его карточка удалены",
      statusCycle: [
        { status: "active", label: "онлайн" },
        { status: "busy", label: "в работе" },
        { status: "idle", label: "офлайн" }
      ],
      setExpandedId(id) {
        state.expandedProfileId = id;
      },
      onDelete(id) {
        state.accounts = state.accounts.filter((a) => a.id !== id);
        if (state.expandedProfileId === id) state.expandedProfileId = null;
      }
    };

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Профиль</h1>
          <p class="page-subtitle">
            Аккаунты пользователя: ${filteredAccounts.length} · Фильтр: ${Fapmen.store.escapeHtml(filterLabel)}
          </p>
        </div>
        <div class="page-actions">
          ${
            filter !== "all"
              ? `<button class="btn btn-outline" id="profile-clear-filter-btn">Показать все</button>`
              : ""
          }
          <button class="btn btn-primary" id="profile-add-account-btn">
            ${Fapmen.icons.plus}
            <span>Добавить аккаунт</span>
          </button>
        </div>
      </div>

      <section class="cards-section-panel">
        <div class="cards-grid-3">
          ${filteredAccounts
            .map((acc) =>
              state.expandedProfileId === acc.id
                ? Fapmen.cardRenderer.renderExpandedCard(acc, options, state)
                : Fapmen.cardRenderer.renderCompactCard(acc, options)
            )
            .join("")}

          <button class="bio-add-placeholder" type="button" id="profile-placeholder-add">
            ${Fapmen.icons.plus}
            <span>Добавить аккаунт</span>
          </button>
        </div>
      </section>
    `;

    Fapmen.cardRenderer.bindEntityCardEvents(container, state.accounts, options, callbacks);

    container.querySelector("#profile-add-account-btn").addEventListener("click", () => {
      callbacks.openAddAccountModal();
    });

    container.querySelector("#profile-placeholder-add").addEventListener("click", () => {
      callbacks.openAddAccountModal();
    });

    const clearBtn = container.querySelector("#profile-clear-filter-btn");
    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        state.messengerFilter = "all";
        Fapmen.store.save();
        callbacks.onHeaderSync();
        callbacks.rerender();
      });
    }
  }

  Fapmen.renderProfile = { renderProfileTab };
})(window);

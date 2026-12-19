(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  function renderProfileTab(container, state, callbacks) {
    const plat = Fapmen.store.getPlatformInfo(state.messengerFilter);
    const visibleAccounts = Fapmen.store.getVisibleAccounts();
    const filteredAccounts = visibleAccounts.filter((acc) => acc.platform === plat.id);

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
            Площадка: ${Fapmen.store.escapeHtml(plat.name)} · Аккаунтов: ${filteredAccounts.length}
          </p>
        </div>
        <div class="page-actions">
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
            <span>Добавить аккаунт (${Fapmen.store.escapeHtml(plat.name)})</span>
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
  }

  Fapmen.renderProfile = { renderProfileTab };
})(window);

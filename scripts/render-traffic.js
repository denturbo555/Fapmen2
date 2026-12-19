(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  function renderTrafficTab(container, state, callbacks) {
    const tr = state.traffic;
    const { escapeHtml } = Fapmen.store;
    const isOperator = state.settings.currentRole === "operator";
    const visibleAccounts = Fapmen.store.getVisibleAccounts();

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Трафик</h1>
          <p class="page-subtitle">Сводка активности общения по чатам, связкам «Откуда → Куда» и лимитам</p>
        </div>
        <div class="page-actions">
          <div class="segmented-group">
            ${["24ч", "7д", "30д"]
              .map(
                (p) => `
              <button
                type="button"
                class="segmented-btn ${tr.period === p ? "is-active" : ""}"
                data-traffic-period="${p}"
                style="--card-rgb: 86, 204, 242;"
              >${p}</button>
            `
              )
              .join("")}
          </div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card" style="--kpi-rgb: 255, 77, 141;">
          <span class="kpi-label">Сообщений в чатах</span>
          <span class="kpi-value">${tr.totalMessages}</span>
          <span class="kpi-trend">+18.4% к прошлому периоду</span>
        </div>

        <div class="kpi-card" style="--kpi-rgb: 86, 204, 242;">
          <span class="kpi-label">Активных диалогов</span>
          <span class="kpi-value">${Fapmen.store.getVisibleContacts().length} / ${tr.activeDialogs}</span>
          <span class="kpi-trend">${visibleAccounts.length} доступных аккаунтов</span>
        </div>

        <div class="kpi-card" style="--kpi-rgb: 255, 190, 85;">
          <span class="kpi-label">Среднее время ответа</span>
          <span class="kpi-value">${escapeHtml(tr.avgReplyTime)}</span>
          <span class="kpi-trend" style="color: var(--accent-gold);">Имитация живой паузы активна</span>
        </div>

        <div class="kpi-card" style="--kpi-rgb: 75, 232, 184;">
          <span class="kpi-label">Доля статуса «Готов»</span>
          <span class="kpi-value">${isOperator ? "Скрыто" : escapeHtml(tr.conversionRate)}</span>
          <span class="kpi-trend">${isOperator ? "Только для роли «Владелец»" : "Стабильный поток"}</span>
        </div>
      </div>

      <div class="traffic-split-grid">
        <section class="traffic-panel">
          <div class="traffic-panel-head">
            <h2 class="traffic-panel-title">Пульс общения по часам (${escapeHtml(tr.period)})</h2>
            <span class="badge-pill-green">в разработке</span>
          </div>
          <div class="hourly-chart">
            ${tr.hourly
              .map(
                (bar) => `
              <div class="chart-bar-col">
                <div class="chart-bar" style="height: ${bar.value}%;" title="${bar.label}:00 — ${bar.value}% нагрузки"></div>
                <span class="chart-bar-label">${escapeHtml(bar.label)}:00</span>
              </div>
            `
              )
              .join("")}
          </div>
        </section>

        <section class="traffic-panel">
          <div class="traffic-panel-head">
            <h2 class="traffic-panel-title">Трафик по площадкам</h2>
            <span class="badge-pill-accent" style="--card-rgb: 255, 77, 141;">Соцсети + Чаты</span>
          </div>
          <div class="platform-share-list">
            ${tr.byPlatform
              .map((row) => {
                const plat = Fapmen.store.getPlatformInfo(row.platform);
                return `
                <div class="platform-share-item">
                  <div class="platform-share-top">
                    <span style="display: inline-flex; align-items: center; gap: 7px; color: rgb(${plat.rgb});">
                      ${Fapmen.icons[plat.id]}
                      <span>${escapeHtml(plat.name)}</span>
                    </span>
                    <span>${row.messages} сообщ. (${row.percent}%)</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width: ${row.percent}%; background: rgb(${plat.rgb});"></div>
                  </div>
                </div>
              `;
              })
              .join("")}
          </div>
        </section>
      </div>

      <section class="traffic-panel" style="margin-bottom: 18px;">
        <div class="traffic-panel-head">
          <h2 class="traffic-panel-title">Конверсия по связкам «Откуда → Куда»</h2>
          <span class="badge-pill-accent" style="--card-rgb: 86, 204, 242;">Воронка перелива</span>
        </div>
        ${
          isOperator
            ? `<div class="media-empty-cat">Сводка конверсии и финансов скрыта для роли <strong>Оператор / Чаттер</strong>. Переключите роль на «Владелец» во вкладке «Настройки».</div>`
            : `<div class="funnel-flows-grid">
                ${(tr.funnelFlows || [])
                  .map((flow) => {
                    const fromP = Fapmen.store.getPlatformInfo(flow.from);
                    const toP = Fapmen.store.getPlatformInfo(flow.to);
                    return `
                    <div class="funnel-flow-card">
                      <div class="funnel-flow-route">
                        <span style="color: rgb(${fromP.rgb}); display: inline-flex; align-items: center; gap: 5px;">
                          ${Fapmen.icons[fromP.id]}
                          <span>${escapeHtml(fromP.name)}</span>
                        </span>
                        <span style="color: var(--text-muted);">${Fapmen.icons.arrowRight}</span>
                        <span style="color: rgb(${toP.rgb}); display: inline-flex; align-items: center; gap: 5px;">
                          ${Fapmen.icons[toP.id]}
                          <span>${escapeHtml(toP.name)}</span>
                        </span>
                      </div>
                      <div class="funnel-flow-stats">
                        <span>Переходов: <strong>${flow.visits}</strong></span>
                        <span>Статус «Готов»: <strong style="color: var(--accent-mint);">${flow.readyCount} (${escapeHtml(flow.conversion)})</strong></span>
                      </div>
                    </div>
                  `;
                  })
                  .join("")}
              </div>`
        }
      </section>

      <section class="traffic-panel">
        <div class="traffic-panel-head">
          <h2 class="traffic-panel-title">Здоровье аккаунтов и дневные лимиты</h2>
          <span style="font-size: 12px; color: var(--text-muted);">Анти-бан защита по сессиям</span>
        </div>
        <div class="account-summary-list">
          ${visibleAccounts
            .map((acc) => {
              const plat = Fapmen.store.getPlatformInfo(acc.platform);
              const ab = acc.antiBan || { dailyUsed: 14, dailyLimit: 40, health: "healthy" };
              const linkedCount = state.contacts.filter((c) => c.linkedAccountId === acc.id).length;
              return `
              <div class="account-summary-row">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <span style="color: rgb(${plat.rgb}); display: inline-flex;">${Fapmen.icons[plat.id]}</span>
                  <div>
                    <div style="font-weight: 600; font-size: 13.5px;">${escapeHtml(acc.name)} <span style="color: var(--text-muted); font-weight: 400;">(${escapeHtml(acc.handle)})</span></div>
                    <div style="font-size: 11.5px; color: var(--text-muted);">${escapeHtml(plat.name)} · Собеседников: ${linkedCount} · Прокси: ${escapeHtml(ab.proxy || "Авто")}</div>
                  </div>
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span class="health-chip ${ab.health === "risk" ? "is-risk" : ""}">${Fapmen.icons.shield}<span>${ab.dailyUsed}/${ab.dailyLimit} в день</span></span>
                  <span class="status-pill ${ab.health === "risk" ? "is-busy" : "is-active"}">
                    <span class="dot"></span>
                    <span>${ab.health === "risk" ? "риск" : "здоров"}</span>
                  </span>
                </div>
              </div>
            `;
            })
            .join("")}
        </div>
      </section>
    `;

    container.querySelectorAll("[data-traffic-period]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.dataset.trafficPeriod;
        tr.period = p;
        tr.totalMessages = p === "24ч" ? 1482 : p === "7д" ? 9420 : 38640;
        Fapmen.store.save();
        callbacks.rerender();
      });
    });
  }

  Fapmen.renderTraffic = { renderTrafficTab };
})(window);

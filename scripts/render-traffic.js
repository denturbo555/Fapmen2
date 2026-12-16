(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  function renderTrafficTab(container, state, callbacks) {
    const tr = state.traffic;
    const { escapeHtml } = Fapmen.store;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Трафик</h1>
          <p class="page-subtitle">Сводка активности общения по чатам и мессенджерам (превью-прототип)</p>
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
                style="--card-rgb: 0, 229, 255;"
              >${p}</button>
            `
              )
              .join("")}
          </div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi-card" style="--kpi-rgb: 255, 46, 147;">
          <span class="kpi-label">Сообщений в чатах</span>
          <span class="kpi-value">${tr.totalMessages}</span>
          <span class="kpi-trend">+18.4% к прошлому периоду</span>
        </div>

        <div class="kpi-card" style="--kpi-rgb: 0, 229, 255;">
          <span class="kpi-label">Активных диалогов</span>
          <span class="kpi-value">${state.contacts.length} / ${tr.activeDialogs}</span>
          <span class="kpi-trend">${state.accounts.length} привязанных аккаунтов</span>
        </div>

        <div class="kpi-card" style="--kpi-rgb: 255, 158, 68;">
          <span class="kpi-label">Среднее время ответа</span>
          <span class="kpi-value">${escapeHtml(tr.avgReplyTime)}</span>
          <span class="kpi-trend" style="color: var(--accent-gold);">В пределах цели</span>
        </div>

        <div class="kpi-card" style="--kpi-rgb: 46, 242, 180;">
          <span class="kpi-label">Вовлечённость чатов</span>
          <span class="kpi-value">${escapeHtml(tr.conversionRate)}</span>
          <span class="kpi-trend">Стабильный поток</span>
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
            <h2 class="traffic-panel-title">Трафик по мессенджерам</h2>
            <span class="badge-pill-accent" style="--card-rgb: 255, 46, 147;">TVK</span>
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
                    <div class="progress-fill" style="width: ${row.percent}%; background: rgb(${plat.rgb}); box-shadow: 0 0 12px rgba(${plat.rgb}, 0.6);"></div>
                  </div>
                </div>
              `;
              })
              .join("")}
          </div>
        </section>
      </div>

      <section class="traffic-panel">
        <div class="traffic-panel-head">
          <h2 class="traffic-panel-title">Распределение по аккаунтам из «Профиля»</h2>
          <span style="font-size: 12px; color: var(--text-muted);">Детальная аналитика диалогов будет подключена позже</span>
        </div>
        <div class="account-summary-list">
          ${state.accounts
            .map((acc) => {
              const plat = Fapmen.store.getPlatformInfo(acc.platform);
              const linkedCount = state.contacts.filter((c) => c.linkedAccountId === acc.id).length;
              return `
              <div class="account-summary-row">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <span style="color: rgb(${plat.rgb}); display: inline-flex;">${Fapmen.icons[plat.id]}</span>
                  <div>
                    <div style="font-weight: 600; font-size: 13.5px;">${escapeHtml(acc.name)} <span style="color: var(--text-muted); font-weight: 400;">(${escapeHtml(acc.handle)})</span></div>
                    <div style="font-size: 11.5px; color: var(--text-muted);">${escapeHtml(plat.name)} · Привязано собеседников: ${linkedCount}</div>
                  </div>
                </div>
                <span class="status-pill ${acc.status === "active" ? "is-active" : "is-busy"}">
                  <span class="dot"></span>
                  <span>${linkedCount * 140 + 180} сообщ.</span>
                </span>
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

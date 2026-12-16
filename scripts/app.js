(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  const TAB_TITLES = {
    profile: "Профиль",
    chat: "Общение",
    traffic: "Трафик",
    media: "База ГС и кружков",
    settings: "Настройки"
  };

  function showToast(message) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<span class="toast-dot"></span><span>${Fapmen.store.escapeHtml(message)}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(6px)";
      toast.style.transition = "all 180ms ease";
      setTimeout(() => toast.remove(), 200);
    }, 2400);
  }

  function renderMessengersBar() {
    const state = Fapmen.store.getState();
    const bar = document.getElementById("messengers-bar");
    const drawer = document.getElementById("messengers-drawer");
    const trigger = document.getElementById("messengers-toggle-btn");
    const activeTag = document.getElementById("messengers-active-tag");
    if (!bar || !drawer || !trigger) return;

    drawer.classList.toggle("is-open", Boolean(state.messengersPanelOpen));
    trigger.classList.toggle("is-open", Boolean(state.messengersPanelOpen));
    trigger.setAttribute("aria-expanded", String(Boolean(state.messengersPanelOpen)));

    const activeFilterName =
      state.messengerFilter === "all" ? "Все" : Fapmen.store.getPlatformInfo(state.messengerFilter).name;
    if (activeTag) activeTag.textContent = activeFilterName;

    const platforms = [
      Fapmen.store.PLATFORMS.telegram,
      Fapmen.store.PLATFORMS.tiktok,
      Fapmen.store.PLATFORMS.whatsapp
    ];

    bar.innerHTML = `
      <button
        type="button"
        class="messenger-chip-all ${state.messengerFilter === "all" ? "is-selected" : ""}"
        data-select-messenger="all"
      >
        ${Fapmen.icons.appsGrid}
        <span>Все (${state.accounts.length})</span>
      </button>

      ${platforms
        .map((plat) => {
          const accCount = state.accounts.filter((a) => a.platform === plat.id).length;
          const isSelected = state.messengerFilter === plat.id;
          return `
          <button
            type="button"
            class="messenger-app-card ${isSelected ? "is-selected" : ""}"
            data-select-messenger="${plat.id}"
            style="--msg-rgb: ${plat.rgb};"
          >
            <span class="messenger-app-logo">${Fapmen.icons[plat.id]}</span>
            <span class="messenger-app-info">
              <span class="messenger-app-name">${plat.name}</span>
              <span class="messenger-app-meta">${accCount} акк. · подключён</span>
            </span>
          </button>
        `;
        })
        .join("")}
    `;

    bar.querySelectorAll("[data-select-messenger]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.messengerFilter = btn.dataset.selectMessenger;
        Fapmen.store.save();
        syncShell();
        renderWorkspace();
      });
    });
  }

  function syncShell() {
    const state = Fapmen.store.getState();
    const sidebar = document.getElementById("sidebar");
    const appShell = document.getElementById("app-shell");

    sidebar.classList.toggle("is-collapsed", Boolean(state.sidebarCollapsed));
    if (appShell) {
      appShell.classList.toggle("is-low-glow", state.settings.neonIntensity === "balanced");
    }

    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.activeTab);
    });

    const profPill = document.getElementById("nav-count-profile");
    const chatPill = document.getElementById("nav-count-chat");
    const mediaPill = document.getElementById("nav-count-media");
    const summaryEl = document.getElementById("sidebar-summary-counts");
    if (profPill) profPill.textContent = String(state.accounts.length);
    if (chatPill) chatPill.textContent = String(state.contacts.length);
    if (mediaPill) mediaPill.textContent = String(state.mediaItems.length);
    if (summaryEl) summaryEl.textContent = `${state.accounts.length} / ${state.contacts.length}`;

    const bcCurrent = document.getElementById("breadcrumb-current");
    if (bcCurrent) bcCurrent.textContent = TAB_TITLES[state.activeTab] || "Профиль";

    renderMessengersBar();
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.add("is-open");
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) modal.classList.remove("is-open");
  }

  function closeAllModals() {
    document.querySelectorAll(".modal-backdrop.is-open").forEach((m) => m.classList.remove("is-open"));
  }

  function openAddAccountModal() {
    const state = Fapmen.store.getState();
    const platSelect = document.getElementById("new-acc-platform");
    if (state.messengerFilter !== "all") {
      platSelect.value = state.messengerFilter;
    }
    const defaultPlat = Fapmen.store.getPlatformInfo(platSelect.value);
    document.getElementById("new-acc-name").value = "";
    document.getElementById("new-acc-handle").value = "";
    document.getElementById("new-acc-role").value = "Основной";
    document.getElementById("new-acc-color").value = defaultPlat.hex;
    openModal("modal-add-account");
    setTimeout(() => document.getElementById("new-acc-name").focus(), 40);
  }

  function openAddContactModal() {
    const state = Fapmen.store.getState();
    if (!state.accounts.length) {
      showToast("Сначала добавьте хотя бы один аккаунт во вкладке «Профиль»");
      state.activeTab = "profile";
      Fapmen.store.save();
      syncShell();
      renderWorkspace();
      openAddAccountModal();
      return;
    }

    const select = document.getElementById("new-cnt-account");
    select.innerHTML = state.accounts
      .map(
        (acc) =>
          `<option value="${acc.id}">${Fapmen.store.escapeHtml(
            `${acc.name} (${acc.handle}) — ${Fapmen.store.getPlatformInfo(acc.platform).name}`
          )}</option>`
      )
      .join("");
    document.getElementById("new-cnt-name").value = "";
    document.getElementById("new-cnt-handle").value = "";
    document.getElementById("new-cnt-role").value = "Новый чат";
    document.getElementById("new-cnt-warmup").value = "ok";
    document.getElementById("new-cnt-color").value = "#ff2e93";
    openModal("modal-add-contact");
    setTimeout(() => document.getElementById("new-cnt-name").focus(), 40);
  }

  let pendingUploadedFile = null;

  function applyMediaFileToForm(file) {
    pendingUploadedFile = file || null;
    if (!file) return;
    const isVideo = file.type.startsWith("video/") || /\.(mp4|mov|webm|mkv)$/i.test(file.name);
    document.getElementById("new-media-type").value = isVideo ? "circle" : "voice";
    const baseName = file.name.replace(/\.[^.]+$/, "");
    const titleInput = document.getElementById("new-media-title");
    if (!titleInput.value.trim()) {
      titleInput.value = baseName;
    }
  }

  function openAddMediaModal(defaultCatId, prefilledFile) {
    const state = Fapmen.store.getState();
    const catSelect = document.getElementById("new-media-category");
    catSelect.innerHTML = state.mediaCategories
      .map(
        (c) =>
          `<option value="${c.id}" ${c.id === defaultCatId ? "selected" : ""}>${Fapmen.store.escapeHtml(c.name)}</option>`
      )
      .join("");
    document.getElementById("new-media-file").value = "";
    document.getElementById("new-media-type").value = "voice";
    document.getElementById("new-media-title").value = "";
    document.getElementById("new-media-trigger").value = "";
    document.getElementById("new-media-transcript").value = "";
    pendingUploadedFile = null;
    if (prefilledFile) {
      applyMediaFileToForm(prefilledFile);
    }
    openModal("modal-add-media");
    setTimeout(() => document.getElementById("new-media-title").focus(), 40);
  }

  function openAddCategoryModal() {
    document.getElementById("new-cat-name").value = "";
    document.getElementById("new-cat-rule").value = "";
    document.getElementById("new-cat-color").value = "#ff756b";
    openModal("modal-add-category");
    setTimeout(() => document.getElementById("new-cat-name").focus(), 40);
  }

  function renderWorkspace() {
    const state = Fapmen.store.getState();
    const container = document.getElementById("workspace-content");
    const callbacks = {
      rerender: renderWorkspace,
      onSidebarSync: syncShell,
      onHeaderSync: syncShell,
      toast: showToast,
      openAddAccountModal,
      openAddContactModal,
      openAddMediaModal,
      openAddCategoryModal
    };

    if (state.activeTab === "chat") {
      Fapmen.renderChat.renderChatTab(container, state, callbacks);
    } else if (state.activeTab === "traffic") {
      Fapmen.renderTraffic.renderTrafficTab(container, state, callbacks);
    } else if (state.activeTab === "media") {
      Fapmen.renderMedia.renderMediaTab(container, state, callbacks);
    } else if (state.activeTab === "settings") {
      Fapmen.renderSettings.renderSettingsTab(container, state, callbacks);
    } else {
      Fapmen.renderProfile.renderProfileTab(container, state, callbacks);
    }
  }

  function init() {
    const state = Fapmen.store.getState();
    const params = new URLSearchParams(global.location.search);
    if (params.has("tab") && TAB_TITLES[params.get("tab")]) {
      state.activeTab = params.get("tab");
    }
    if (params.has("messengers")) {
      state.messengersPanelOpen = params.get("messengers") === "1";
    }
    if (params.has("collapsed")) {
      state.sidebarCollapsed = params.get("collapsed") === "1";
    }
    if (params.has("expandProfile")) {
      state.expandedProfileId = params.get("expandProfile") || null;
    }
    if (params.has("expandChat")) {
      state.expandedContactId = params.get("expandChat") || null;
    }

    const sidebar = document.getElementById("sidebar");
    const backdrop = document.getElementById("sidebar-backdrop");

    // Inject SVG icons
    document.getElementById("sidebar-toggle-btn").innerHTML = Fapmen.icons.chevronLeft;
    document.getElementById("mobile-menu-btn").innerHTML = Fapmen.icons.menu;
    document.getElementById("icon-tab-profile").innerHTML = Fapmen.icons.tabProfile;
    document.getElementById("icon-tab-chat").innerHTML = Fapmen.icons.tabChat;
    document.getElementById("icon-tab-traffic").innerHTML = Fapmen.icons.tabTraffic;
    document.getElementById("icon-tab-media").innerHTML = Fapmen.icons.tabMedia;
    document.getElementById("icon-tab-settings").innerHTML = Fapmen.icons.tabSettings;
    document.getElementById("icon-reset-demo").innerHTML = Fapmen.icons.reset;
    document.getElementById("icon-messengers-btn").innerHTML = Fapmen.icons.appsGrid;
    document.getElementById("icon-messengers-chevron").innerHTML = Fapmen.icons.chevronDown;

    // Sidebar collapse/expand
    document.getElementById("sidebar-toggle-btn").addEventListener("click", () => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      Fapmen.store.save();
      syncShell();
    });

    // Mobile drawer
    document.getElementById("mobile-menu-btn").addEventListener("click", () => {
      sidebar.classList.add("is-mobile-open");
      backdrop.classList.add("is-visible");
    });

    backdrop.addEventListener("click", () => {
      sidebar.classList.remove("is-mobile-open");
      backdrop.classList.remove("is-visible");
    });

    // Topbar collapsible "Мессенджеры" toggle
    document.getElementById("messengers-toggle-btn").addEventListener("click", () => {
      state.messengersPanelOpen = !state.messengersPanelOpen;
      Fapmen.store.save();
      renderMessengersBar();
    });

    // Sidebar tab switch
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        Fapmen.store.save();
        sidebar.classList.remove("is-mobile-open");
        backdrop.classList.remove("is-visible");
        syncShell();
        renderWorkspace();
      });
    });

    // Reset demo button
    document.getElementById("reset-demo-btn").addEventListener("click", () => {
      Fapmen.store.reset();
      syncShell();
      renderWorkspace();
      showToast("Демо-данные сброшены");
    });

    // Sync color picker when messenger changes in Add Account modal
    document.getElementById("new-acc-platform").addEventListener("change", (e) => {
      const plat = Fapmen.store.getPlatformInfo(e.target.value);
      document.getElementById("new-acc-color").value = plat.hex;
    });

    // Modal close buttons
    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
    });

    document.querySelectorAll(".modal-backdrop").forEach((modal) => {
      modal.addEventListener("click", (e) => {
        if (e.target === modal) modal.classList.remove("is-open");
      });
    });

    // Create Account + Card
    document.getElementById("form-add-account").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("new-acc-name").value.trim() || "Новый аккаунт";
      const platform = document.getElementById("new-acc-platform").value;
      const rawHandle = document.getElementById("new-acc-handle").value.trim();
      const handle = rawHandle || (platform === "whatsapp" ? "+7 999 123-45-67" : "@new_account");
      const role = document.getElementById("new-acc-role").value.trim() || "Основной";
      const accentHex = document.getElementById("new-acc-color").value || "#00e5ff";

      const newId = `acc-${Date.now()}`;
      state.accounts.push({
        id: newId,
        platform,
        name,
        handle,
        status: "active",
        statusLabel: "онлайн",
        role,
        secondaryTag: Fapmen.store.getPlatformInfo(platform).name,
        visibilityBadge: "ПОДКЛЮЧЁН",
        theme: "Vice City Neon",
        priority: "по умолчанию",
        aboutShort: "",
        aboutFull: "",
        accentHex,
        modules: {
          "Автосинхронизация": true,
          "Приём лидов": true,
          "Статус онлайн": true,
          "Анти-спам": false,
          "Вебхук": false
        },
        customSettings: Fapmen.store.createCustomSettings(accentHex, handle)
      });

      state.expandedProfileId = newId;
      Fapmen.store.save();
      closeModal("modal-add-account");
      syncShell();
      renderWorkspace();
      showToast(`Аккаунт «${name}» и карточка созданы`);
    });

    // Create Contact + Card linked to Account
    document.getElementById("form-add-contact").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("new-cnt-name").value.trim() || "Новый собеседник";
      const linkedAccountId = document.getElementById("new-cnt-account").value;
      const handle = document.getElementById("new-cnt-handle").value.trim() || "@new_chat";
      const role = document.getElementById("new-cnt-role").value.trim() || "Новый чат";
      const warmupStatus = document.getElementById("new-cnt-warmup").value || "ok";
      const accentHex = document.getElementById("new-cnt-color").value || "#ff2e93";

      const newId = `cnt-${Date.now()}`;
      state.contacts.push({
        id: newId,
        linkedAccountId,
        name,
        handle,
        status: "active",
        statusLabel: "в диалоге",
        warmupStatus,
        role,
        secondaryTag: "Чат",
        visibilityBadge: "АКТИВНЫЙ ЧАТ",
        theme: "Vice City Neon",
        priority: "по умолчанию",
        aboutShort: "",
        aboutFull: "",
        accentHex,
        modules: {
          "Уведомления": true,
          "Авто-ответ": false,
          "Закрепить": false,
          "История": true,
          "Тег сделки": false
        },
        customSettings: Fapmen.store.createCustomSettings(accentHex, `crm/contacts/${handle}`)
      });

      state.expandedContactId = newId;
      Fapmen.store.save();
      closeModal("modal-add-contact");
      syncShell();
      renderWorkspace();
      showToast(`Собеседник «${name}» добавлен и привязан`);
    });

    // Detect file selection in Add Media modal
    document.getElementById("new-media-file").addEventListener("change", (e) => {
      applyMediaFileToForm(e.target.files?.[0]);
    });

    // Add Voice / Video Circle to Media Library
    document.getElementById("form-add-media").addEventListener("submit", (e) => {
      e.preventDefault();
      const fileInput = document.getElementById("new-media-file");
      const file = fileInput.files?.[0] || pendingUploadedFile;
      const type = document.getElementById("new-media-type").value;
      const categoryId = document.getElementById("new-media-category").value;
      const title = document.getElementById("new-media-title").value.trim() || "Новый файл";
      const aiTrigger = document.getElementById("new-media-trigger").value.trim() || "Подходит по контексту диалога";
      const transcript = document.getElementById("new-media-transcript").value.trim();

      const newId = `med-${Date.now()}`;
      const newItem = {
        id: newId,
        categoryId,
        type,
        title,
        fileName: file ? file.name : type === "voice" ? "voice_note.ogg" : "video_circle.mp4",
        duration: "0:10",
        aiTrigger,
        transcript,
        aiEnabled: true
      };

      state.mediaItems.push(newItem);
      if (file) {
        const blobUrl = URL.createObjectURL(file);
        Fapmen.store.mediaBlobs.set(newId, blobUrl);
        const probe = document.createElement(type === "voice" ? "audio" : "video");
        probe.preload = "metadata";
        probe.src = blobUrl;
        probe.onloadedmetadata = () => {
          if (Number.isFinite(probe.duration) && probe.duration > 0) {
            const mins = Math.floor(probe.duration / 60);
            const secs = Math.round(probe.duration % 60).toString().padStart(2, "0");
            newItem.duration = `${mins}:${secs}`;
            Fapmen.store.save();
            if (state.activeTab === "media") renderWorkspace();
          }
        };
      }

      pendingUploadedFile = null;
      Fapmen.store.save();
      closeModal("modal-add-media");
      syncShell();
      renderWorkspace();
      showToast(`${type === "voice" ? "ГС" : "Кружок"} «${title}» добавлен в категорию`);
    });

    // Add Media Category
    document.getElementById("form-add-category").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("new-cat-name").value.trim();
      const aiRule = document.getElementById("new-cat-rule").value.trim();
      const accentHex = document.getElementById("new-cat-color").value || "#ff756b";
      if (!name) return;
      state.mediaCategories.push({
        id: `cat-${Date.now()}`,
        name,
        aiRule,
        accentHex,
        collapsed: false
      });
      Fapmen.store.save();
      closeModal("modal-add-category");
      renderWorkspace();
      showToast(`Категория «${name}» создана`);
    });

    // Esc shortcut
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (document.querySelector(".modal-backdrop.is-open")) {
        closeAllModals();
        return;
      }
      if (state.activeTab === "profile" && state.expandedProfileId) {
        state.expandedProfileId = null;
        Fapmen.store.save();
        renderWorkspace();
      } else if (state.activeTab === "chat" && state.expandedContactId) {
        state.expandedContactId = null;
        Fapmen.store.save();
        renderWorkspace();
      }
    });

    syncShell();
    renderWorkspace();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);

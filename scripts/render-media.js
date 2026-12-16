(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});
  let activePreviewId = null;
  let activeMediaEl = null;

  function stopActivePlayback() {
    if (activeMediaEl) {
      activeMediaEl.pause();
      activeMediaEl = null;
    }
    activePreviewId = null;
  }

  function renderWaveform(isVoice, isPlaying) {
    const heights = [38, 68, 52, 92, 74, 46, 86, 62, 96, 54, 78, 42, 66, 84, 50, 72];
    return `
      <div class="voice-wave ${isPlaying ? "is-playing" : ""}">
        ${heights
          .map(
            (h, i) =>
              `<span class="voice-wave-bar" style="height: ${h}%; animation-delay: ${i * 60}ms;"></span>`
          )
          .join("")}
      </div>
    `;
  }

  function renderMediaCard(item, categories, state) {
    const { escapeHtml, mediaBlobs } = Fapmen.store;
    const isVoice = item.type === "voice";
    const blobUrl = mediaBlobs.get(item.id);
    const isPlaying = activePreviewId === item.id;

    return `
      <article class="media-item-card ${isVoice ? "is-voice" : "is-circle"}">
        <div class="media-item-top">
          <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span class="media-type-badge ${isVoice ? "is-voice" : "is-circle"}">
              ${isVoice ? Fapmen.icons.mic : Fapmen.icons.videoCircle}
              <span>${isVoice ? "ГС" : "Кружок"}</span>
            </span>
            <span class="media-duration-pill">${escapeHtml(item.duration || "0:10")}</span>
          </div>

          <button
            class="icon-square-btn"
            style="width: 28px; height: 28px;"
            type="button"
            data-delete-media="${item.id}"
            title="Удалить файл"
          >
            ${Fapmen.icons.trash}
          </button>
        </div>

        <div class="media-preview-row">
          ${
            isVoice
              ? `
            <button type="button" class="media-play-btn ${isPlaying ? "is-playing" : ""}" data-toggle-play="${item.id}" title="Прослушать">
              ${isPlaying ? Fapmen.icons.pause : Fapmen.icons.play}
            </button>
            ${renderWaveform(true, isPlaying)}
          `
              : `
            <div class="circle-preview-ring ${isPlaying ? "is-playing" : ""}" data-toggle-play="${item.id}" title="Предпросмотр кружка">
              ${
                blobUrl
                  ? `<video class="circle-video-el" id="media-el-${item.id}" src="${blobUrl}" loop playsinline></video>`
                  : `<div class="circle-placeholder-inner">${isPlaying ? Fapmen.icons.pause : Fapmen.icons.play}</div>`
              }
            </div>
            <div class="circle-meta-box">
              <div class="media-item-title">${escapeHtml(item.title)}</div>
              <div class="media-file-name">${escapeHtml(item.fileName)}</div>
            </div>
          `
          }
        </div>

        ${
          isVoice
            ? `
          <div>
            <div class="media-item-title">${escapeHtml(item.title)}</div>
            <div class="media-file-name">${escapeHtml(item.fileName)}</div>
          </div>
        `
            : ""
        }

        ${blobUrl && isVoice ? `<audio id="media-el-${item.id}" src="${blobUrl}"></audio>` : ""}

        <div class="media-ai-box">
          <div class="media-ai-label">${Fapmen.icons.aiSpark}<span>Под что берёт ИИ:</span></div>
          <div class="media-ai-trigger">${escapeHtml(item.aiTrigger || "Любой подходящий контекст")}</div>
          ${
            item.transcript
              ? `<div class="media-ai-transcript">«${escapeHtml(item.transcript)}»</div>`
              : ""
          }
        </div>

        <div class="media-item-footer">
          <select class="media-move-select" data-move-media="${item.id}" title="Категория (подгруппа)">
            ${categories
              .map(
                (cat) =>
                  `<option value="${cat.id}" ${cat.id === item.categoryId ? "selected" : ""}>${escapeHtml(cat.name)}</option>`
              )
              .join("")}
          </select>

          <label class="toggle-row" data-toggle-media-ai="${item.id}" style="--card-rgb: 75, 232, 184;">
            <span class="switch-track ${item.aiEnabled ? "is-on" : ""}">
              <span class="switch-thumb"></span>
            </span>
            <span class="toggle-state-text">ИИ</span>
          </label>
        </div>
      </article>
    `;
  }

  function renderMediaTab(container, state, callbacks) {
    const { escapeHtml, hexToRgb } = Fapmen.store;
    const voiceCount = state.mediaItems.filter((m) => m.type === "voice").length;
    const circleCount = state.mediaItems.filter((m) => m.type === "circle").length;
    const filter = state.mediaFilter || "all";

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">База ГС и кружков</h1>
          <p class="page-subtitle">
            ${state.mediaCategories.length} категорий · ${voiceCount} ГС · ${circleCount} кружков — ИИ подбирает ответы по ситуации в чате
          </p>
        </div>
        <div class="page-actions">
          <button class="btn btn-outline" id="media-add-cat-btn">
            ${Fapmen.icons.folder}
            <span>Новая категория</span>
          </button>
          <button class="btn btn-primary" id="media-upload-btn">
            ${Fapmen.icons.upload}
            <span>Загрузить ГС / кружок</span>
          </button>
        </div>
      </div>

      <div class="media-toolbar">
        <div class="segmented-group">
          <button type="button" class="segmented-btn ${filter === "all" ? "is-active" : ""}" data-media-filter="all" style="--card-rgb: 255, 77, 141;">
            Все (${state.mediaItems.length})
          </button>
          <button type="button" class="segmented-btn ${filter === "voice" ? "is-active" : ""}" data-media-filter="voice" style="--card-rgb: 86, 204, 242;">
            Голосовые ГС (${voiceCount})
          </button>
          <button type="button" class="segmented-btn ${filter === "circle" ? "is-active" : ""}" data-media-filter="circle" style="--card-rgb: 255, 190, 85;">
            Кружки (${circleCount})
          </button>
        </div>

        <label class="media-dropzone" id="media-dropzone" for="media-quick-file-input">
          <input type="file" id="media-quick-file-input" accept="audio/*,video/*" hidden />
          <span class="media-dropzone-icon">${Fapmen.icons.upload}</span>
          <span>Перетащите сюда аудио/видео файл или <strong>нажмите для загрузки</strong> и распределения по категориям</span>
        </label>
      </div>

      <div class="media-categories-list">
        ${state.mediaCategories
          .map((cat) => {
            const catItems = state.mediaItems.filter((m) => {
              if (m.categoryId !== cat.id) return false;
              if (filter !== "all" && m.type !== filter) return false;
              return true;
            });
            const catVoice = state.mediaItems.filter((m) => m.categoryId === cat.id && m.type === "voice").length;
            const catCircle = state.mediaItems.filter((m) => m.categoryId === cat.id && m.type === "circle").length;
            const rgb = hexToRgb(cat.accentHex);

            return `
            <section
              class="media-category ${cat.collapsed ? "is-collapsed" : ""}"
              style="--cat-rgb: ${rgb}; --cat-hex: ${escapeHtml(cat.accentHex)};"
            >
              <div class="media-category-header" data-toggle-cat="${cat.id}">
                <div class="media-category-left">
                  <span class="bio-group-chevron">${Fapmen.icons.chevronDown}</span>
                  <span class="media-cat-dot"></span>
                  <div>
                    <div class="media-cat-title-row">
                      <span class="media-cat-name">${escapeHtml(cat.name)}</span>
                      <span class="media-cat-count">${catVoice} ГС · ${catCircle} кружков</span>
                    </div>
                    <div class="media-cat-rule">${Fapmen.icons.aiSpark} ${escapeHtml(cat.aiRule)}</div>
                  </div>
                </div>

                <div class="media-category-actions">
                  <button
                    class="btn btn-outline btn-sm"
                    type="button"
                    data-upload-to-cat="${cat.id}"
                  >
                    ${Fapmen.icons.plus}
                    <span>Загрузить сюда</span>
                  </button>
                </div>
              </div>

              <div class="media-category-body">
                ${
                  catItems.length
                    ? `<div class="media-items-grid">${catItems
                        .map((item) => renderMediaCard(item, state.mediaCategories, state))
                        .join("")}</div>`
                    : `<div class="media-empty-cat">В этой категории пока нет файлов под выбранный фильтр. Нажмите «Загрузить сюда», чтобы добавить ГС или кружок.</div>`
                }
              </div>
            </section>
          `;
          })
          .join("")}
      </div>
    `;

    bindMediaEvents(container, state, callbacks);
  }

  function bindMediaEvents(container, state, callbacks) {
    container.querySelectorAll("[data-media-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        stopActivePlayback();
        state.mediaFilter = btn.dataset.mediaFilter;
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelectorAll("[data-toggle-cat]").forEach((header) => {
      header.addEventListener("click", (e) => {
        if (e.target.closest("[data-upload-to-cat]")) return;
        const cat = state.mediaCategories.find((c) => c.id === header.dataset.toggleCat);
        if (!cat) return;
        cat.collapsed = !cat.collapsed;
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    container.querySelector("#media-add-cat-btn").addEventListener("click", () => {
      callbacks.openAddCategoryModal();
    });

    container.querySelector("#media-upload-btn").addEventListener("click", () => {
      callbacks.openAddMediaModal(state.mediaCategories[0]?.id);
    });

    container.querySelectorAll("[data-upload-to-cat]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        callbacks.openAddMediaModal(btn.dataset.uploadToCat);
      });
    });

    // Quick dropzone file selection & drag-n-drop
    const quickInput = container.querySelector("#media-quick-file-input");
    const dropzone = container.querySelector("#media-dropzone");
    if (quickInput) {
      quickInput.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (file) callbacks.openAddMediaModal(state.mediaCategories[0]?.id, file);
      });
    }
    if (dropzone) {
      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("is-dragover");
      });
      dropzone.addEventListener("dragleave", () => {
        dropzone.classList.remove("is-dragover");
      });
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("is-dragover");
        const file = e.dataTransfer?.files?.[0];
        if (file) callbacks.openAddMediaModal(state.mediaCategories[0]?.id, file);
      });
    }

    // Play / Pause preview (real blob or demo simulation)
    container.querySelectorAll("[data-toggle-play]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.togglePlay;
        if (activePreviewId === id) {
          stopActivePlayback();
          callbacks.rerender();
          return;
        }
        stopActivePlayback();
        activePreviewId = id;
        const item = state.mediaItems.find((m) => m.id === id);
        callbacks.rerender();

        const mediaEl = container.querySelector(`#media-el-${id}`);
        if (mediaEl) {
          activeMediaEl = mediaEl;
          mediaEl.play().catch(() => {});
          mediaEl.onended = () => {
            stopActivePlayback();
            callbacks.rerender();
          };
        } else if (item) {
          callbacks.toast(`Демо-воспроизведение: «${item.title}»`);
        }
      });
    });

    // Move item between categories
    container.querySelectorAll("[data-move-media]").forEach((select) => {
      select.addEventListener("change", (e) => {
        const item = state.mediaItems.find((m) => m.id === select.dataset.moveMedia);
        if (!item) return;
        item.categoryId = e.target.value;
        const targetCat = state.mediaCategories.find((c) => c.id === item.categoryId);
        Fapmen.store.save();
        callbacks.toast(`Перемещено в «${targetCat?.name || "категорию"}»`);
        callbacks.rerender();
      });
    });

    // Toggle AI enabled
    container.querySelectorAll("[data-toggle-media-ai]").forEach((el) => {
      el.addEventListener("click", () => {
        const item = state.mediaItems.find((m) => m.id === el.dataset.toggleMediaAi);
        if (!item) return;
        item.aiEnabled = !item.aiEnabled;
        Fapmen.store.save();
        callbacks.rerender();
      });
    });

    // Delete media item
    container.querySelectorAll("[data-delete-media]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.deleteMedia;
        if (activePreviewId === id) stopActivePlayback();
        state.mediaItems = state.mediaItems.filter((m) => m.id !== id);
        Fapmen.store.mediaBlobs.delete(id);
        Fapmen.store.save();
        callbacks.onSidebarSync();
        callbacks.toast("Файл удалён из базы");
        callbacks.rerender();
      });
    });
  }

  Fapmen.renderMedia = { renderMediaTab };
})(window);

(function (global) {
  const Fapmen = (global.Fapmen = global.Fapmen || {});

  let mode = "file"; // "file" | "record"
  let stream = null;
  let recorder = null;
  let chunks = [];
  let recordedBlob = null;
  let recordedUrl = null;
  let recordedDuration = "0:05";
  let timerId = null;
  let startTime = 0;

  function formatSec(totalSec) {
    const m = Math.floor(totalSec / 60);
    const s = Math.floor(totalSec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  function stopTracks() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
  }

  function clearRecordedPreview() {
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      recordedUrl = null;
    }
    recordedBlob = null;
    recordedDuration = "0:05";
  }

  function setStatus(text, isError) {
    const el = document.getElementById("rec-status-text");
    if (!el) return;
    el.textContent = text;
    el.classList.toggle("is-error", Boolean(isError));
  }

  function updateUIState(stateName) {
    // stateName: "idle" | "recording" | "recorded"
    const type = document.getElementById("new-media-type")?.value || "voice";
    const startBtn = document.getElementById("rec-start-btn");
    const stopBtn = document.getElementById("rec-stop-btn");
    const retryBtn = document.getElementById("rec-retry-btn");
    const circleWrap = document.getElementById("rec-circle-wrap");
    const liveVideo = document.getElementById("rec-live-video");
    const playVideo = document.getElementById("rec-play-video");
    const playAudio = document.getElementById("rec-play-audio");
    const waveEl = document.getElementById("rec-voice-wave");

    if (circleWrap) circleWrap.style.display = type === "circle" ? "flex" : "none";
    if (waveEl) waveEl.style.display = type === "voice" ? "flex" : "none";

    if (startBtn) startBtn.style.display = stateName === "idle" ? "inline-flex" : "none";
    if (stopBtn) stopBtn.style.display = stateName === "recording" ? "inline-flex" : "none";
    if (retryBtn) retryBtn.style.display = stateName === "recorded" ? "inline-flex" : "none";

    if (waveEl) waveEl.classList.toggle("is-playing", stateName === "recording");

    if (liveVideo) liveVideo.style.display = stateName !== "recorded" && type === "circle" ? "block" : "none";
    if (playVideo) playVideo.style.display = stateName === "recorded" && type === "circle" ? "block" : "none";
    if (playAudio) playAudio.style.display = stateName === "recorded" && type === "voice" ? "block" : "none";
  }

  function setMode(nextMode) {
    mode = nextMode === "record" ? "record" : "file";
    const filePane = document.getElementById("media-mode-file");
    const recPane = document.getElementById("media-mode-record");
    if (filePane) filePane.style.display = mode === "file" ? "block" : "none";
    if (recPane) recPane.style.display = mode === "record" ? "flex" : "none";

    document.querySelectorAll("[data-media-source-mode]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.mediaSourceMode === mode);
    });

    if (mode === "file") {
      stopTracks();
    } else {
      updateUIState(recordedBlob ? "recorded" : "idle");
    }
  }

  async function startRecording() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined") {
      setStatus("Браузер или устройство не поддерживает запись с микрофона/камеры.", true);
      return;
    }

    const type = document.getElementById("new-media-type")?.value || "voice";
    clearRecordedPreview();
    stopTracks();
    chunks = [];

    try {
      const constraints =
        type === "circle"
          ? { audio: true, video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 480 } } }
          : { audio: true };

      stream = await navigator.mediaDevices.getUserMedia(constraints);

      const liveVideo = document.getElementById("rec-live-video");
      if (type === "circle" && liveVideo) {
        liveVideo.srcObject = stream;
        liveVideo.play().catch(() => {});
      }

      const preferredMime =
        type === "circle"
          ? ["video/webm;codecs=vp8,opus", "video/webm", "video/mp4"].find((m) => MediaRecorder.isTypeSupported(m))
          : ["audio/webm;codecs=opus", "audio/ogg;codecs=opus", "audio/webm"].find((m) => MediaRecorder.isTypeSupported(m));

      recorder = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const mime = recorder.mimeType || (type === "circle" ? "video/webm" : "audio/webm");
        recordedBlob = new Blob(chunks, { type: mime });
        recordedUrl = URL.createObjectURL(recordedBlob);

        const elapsed = Math.max(1, Math.round((Date.now() - startTime) / 1000));
        recordedDuration = formatSec(elapsed);
        stopTracks();

        const playAudio = document.getElementById("rec-play-audio");
        const playVideo = document.getElementById("rec-play-video");
        if (type === "circle" && playVideo) {
          playVideo.src = recordedUrl;
        } else if (playAudio) {
          playAudio.src = recordedUrl;
        }

        const titleInput = document.getElementById("new-media-title");
        if (titleInput && !titleInput.value.trim()) {
          titleInput.value = type === "circle" ? "Новый кружок" : "Новое голосовое";
        }

        setStatus(`Записано (${recordedDuration}) — можно прослушать и добавить`, false);
        updateUIState("recorded");
      };

      startTime = Date.now();
      const timerEl = document.getElementById("rec-timer");
      if (timerEl) timerEl.textContent = "0:00";
      timerId = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        if (timerEl) timerEl.textContent = formatSec(elapsed);
      }, 250);

      recorder.start(200);
      setStatus(type === "circle" ? "Идёт запись кружка…" : "Идёт запись голосового…", false);
      updateUIState("recording");
    } catch (_err) {
      stopTracks();
      setStatus("Нет доступа к микрофону/камере или устройство не подключено.", true);
      updateUIState("idle");
    }
  }

  function stopRecording() {
    if (recorder && recorder.state !== "inactive") {
      recorder.stop();
    } else {
      stopTracks();
      updateUIState("idle");
    }
  }

  function resetAll(initialMode) {
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch (_e) {}
    }
    stopTracks();
    clearRecordedPreview();
    const timerEl = document.getElementById("rec-timer");
    if (timerEl) timerEl.textContent = "0:00";
    setStatus("Нажмите «Начать запись», чтобы записать прямо сейчас", false);
    setMode(initialMode || "file");
  }

  function getRecordedPayload(type) {
    if (mode !== "record" || !recordedBlob) return null;
    const ext = type === "circle" ? "webm" : recordedBlob.type.includes("ogg") ? "ogg" : "webm";
    return {
      blob: recordedBlob,
      duration: recordedDuration,
      fileName: `recorded_${type}_${Date.now()}.${ext}`
    };
  }

  function init() {
    document.querySelectorAll("[data-media-source-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setMode(btn.dataset.mediaSourceMode);
      });
    });

    document.getElementById("new-media-type")?.addEventListener("change", () => {
      if (mode === "record") {
        resetAll("record");
      }
    });

    document.getElementById("rec-start-btn")?.addEventListener("click", startRecording);
    document.getElementById("rec-stop-btn")?.addEventListener("click", stopRecording);
    document.getElementById("rec-retry-btn")?.addEventListener("click", () => resetAll("record"));
  }

  Fapmen.mediaRecorder = {
    init,
    resetAll,
    getRecordedPayload
  };
})(window);

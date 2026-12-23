/**
 * In-app Voice & Video Circle studio helpers:
 * - MIME codec selection for MediaRecorder
 * - Stream constraints with device selection & 1:1 circle aspect ratio
 * - IndexedDB persistence for recorded blobs (works offline & on file://)
 */

import type { MediaType } from '@fapmen/shared';

const DB_NAME = 'fapmen_media_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'recorded_blobs';

export interface MediaDeviceOption {
  id: string;
  label: string;
}

export function formatMediaDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function chooseRecorderMimeType(
  kind: MediaType,
  isSupported?: (mime: string) => boolean
): string {
  const probe =
    isSupported ??
    ((mime: string) =>
      typeof MediaRecorder !== 'undefined' &&
      typeof MediaRecorder.isTypeSupported === 'function' &&
      MediaRecorder.isTypeSupported(mime));

  const candidates =
    kind === 'circle'
      ? [
          'video/webm;codecs=vp9,opus',
          'video/webm;codecs=vp8,opus',
          'video/webm',
          'video/mp4;codecs=avc1,mp4a.40.2',
          'video/mp4',
        ]
      : [
          'audio/webm;codecs=opus',
          'audio/ogg;codecs=opus',
          'audio/webm',
          'audio/mp4',
          'audio/aac',
        ];

  return candidates.find((c) => probe(c)) || (kind === 'circle' ? 'video/webm' : 'audio/webm');
}

export function getSupportedRecorderMimeType(kind: MediaType): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidate = chooseRecorderMimeType(kind);
  return MediaRecorder.isTypeSupported(candidate) ? candidate : undefined;
}

export function describeMediaCaptureError(err: unknown, secureContext = true): string {
  if (!secureContext) {
    return 'Для записи с микрофона и камеры откройте сайт по HTTPS (GitHub Pages) или на localhost — либо загрузите готовый файл.';
  }
  const name = err && typeof err === 'object' && 'name' in err ? String((err as { name?: unknown }).name) : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return 'Доступ к микрофону/камере запрещён. Разрешите доступ в настройках браузера и попробуйте снова.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Микрофон или камера не найдены. Подключите устройство или выберите вкладку «Загрузить файл».';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
    return 'Камера или микрофон заняты другим приложением (Zoom, Discord, Telegram). Закройте его и повторите.';
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return 'Выбранное разрешение или устройство не поддерживается — выберите другое устройство в списке.';
  }
  return 'Не удалось запустить запись с микрофона/камеры — проверьте разрешения браузера.';
}

export function buildRecorderFileName(
  kind: MediaType,
  mimeType: string,
  nowMs: number = Date.now()
): string {
  const ext = mimeType.includes('mp4')
    ? 'mp4'
    : mimeType.includes('ogg')
      ? 'ogg'
      : 'webm';
  return `${kind}_${nowMs}.${ext}`;
}

export function buildStreamConstraints(
  kind: MediaType,
  options: { audioDeviceId?: string; videoDeviceId?: string; facingMode?: 'user' | 'environment' } = {}
): MediaStreamConstraints {
  const audio: boolean | MediaTrackConstraints = options.audioDeviceId
    ? {
        deviceId: { ideal: options.audioDeviceId },
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      }
    : {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      };

  if (kind === 'voice') {
    return { audio, video: false };
  }

  const video: MediaTrackConstraints = {
    ...(options.videoDeviceId
      ? { deviceId: { ideal: options.videoDeviceId } }
      : { facingMode: options.facingMode ?? 'user' }),
    width: { ideal: 480 },
    height: { ideal: 480 },
    frameRate: { ideal: 30, max: 30 },
  };

  return { audio, video };
}

export async function acquireStudioMediaStream(
  kind: MediaType,
  options: { audioDeviceId?: string; videoDeviceId?: string; facingMode?: 'user' | 'environment' } = {}
): Promise<{ stream: MediaStream; videoWithoutAudio: boolean }> {
  const primary = buildStreamConstraints(kind, options);
  try {
    const stream = await navigator.mediaDevices.getUserMedia(primary);
    return { stream, videoWithoutAudio: false };
  } catch (err) {
    const name = err && typeof err === 'object' && 'name' in err ? String((err as { name?: unknown }).name) : '';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      throw err;
    }
    try {
      const relaxed: MediaStreamConstraints =
        kind === 'circle'
          ? { audio: true, video: { facingMode: options.facingMode ?? 'user' } }
          : { audio: true, video: false };
      const stream = await navigator.mediaDevices.getUserMedia(relaxed);
      return { stream, videoWithoutAudio: false };
    } catch (secondErr) {
      if (kind === 'circle') {
        try {
          const videoOnly = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: options.facingMode ?? 'user' },
          });
          return { stream: videoOnly, videoWithoutAudio: true };
        } catch {
          throw secondErr;
        }
      }
      throw secondErr;
    }
  }
}

export async function enumerateMediaDevicesList(): Promise<{
  mics: MediaDeviceOption[];
  cams: MediaDeviceOption[];
}> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    typeof navigator.mediaDevices.enumerateDevices !== 'function'
  ) {
    return { mics: [], cams: [] };
  }

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const mics: MediaDeviceOption[] = [];
    const cams: MediaDeviceOption[] = [];
    let micIdx = 1;
    let camIdx = 1;
    for (const dev of devices) {
      if (dev.kind === 'audioinput') {
        mics.push({
          id: dev.deviceId,
          label: dev.label || `Микрофон #${micIdx++}`,
        });
      } else if (dev.kind === 'videoinput') {
        cams.push({
          id: dev.deviceId,
          label: dev.label || `Камера #${camIdx++}`,
        });
      }
    }
    return { mics, cams };
  } catch {
    return { mics: [], cams: [] };
  }
}

function openStudioDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveRecordedBlob(mediaId: string, blob: Blob): Promise<void> {
  const db = await openStudioDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(blob, mediaId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadRecordedBlobUrl(mediaId: string): Promise<string | null> {
  const db = await openStudioDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(mediaId);
      req.onsuccess = () => {
        db.close();
        const result = req.result;
        if (result instanceof Blob && typeof URL !== 'undefined') {
          resolve(URL.createObjectURL(result));
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function deleteRecordedBlob(mediaId: string): Promise<void> {
  const db = await openStudioDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(mediaId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

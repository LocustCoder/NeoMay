import type {
  AndroidBridgeCommands,
  BridgeEnvelope,
  DeviceInfo,
  ExportFinishedPayload,
  ExportFormat,
  ImageSelectedPayload,
  SaveResult,
} from '../types/bridge';
import type { ProjectDocument } from '../types/canvas';
import { subscribeHost } from './host';
import * as mock from './mockBridge';
import { newId } from '../utils/id';

const IMAGE_TIMEOUT_MS = 120_000;
const EXPORT_TIMEOUT_MS = 60_000;
const PROJECT_TIMEOUT_MS = 15_000;
const CHUNK_THRESHOLD = 4_000_000;
const CHUNK_SIZE = 512 * 1024;

function nativeBridge(): AndroidBridgeCommands | null {
  const candidate = (window as unknown as { AndroidBridge?: AndroidBridgeCommands }).AndroidBridge;
  if (candidate && typeof candidate.getDeviceInfo === 'function') return candidate;
  return null;
}

export function isNative(): boolean {
  return nativeBridge() !== null;
}

function parseEnvelope<T>(raw: string): BridgeEnvelope<T> {
  try {
    const parsed = JSON.parse(raw) as BridgeEnvelope<T>;
    if (typeof parsed !== 'object' || parsed === null) {
      return { ok: false, error: { code: 'BAD_ENVELOPE', message: 'Пустой ответ моста' } };
    }
    return parsed;
  } catch (error) {
    return {
      ok: false,
      error: { code: 'BAD_JSON', message: `Мост вернул не-JSON: ${String(error)}` },
    };
  }
}

const pendingImages = new Map<string, (payload: ImageSelectedPayload) => void>();
const pendingProjects = new Map<string, (document: ProjectDocument | null) => void>();
let pendingExport: ((payload: ExportFinishedPayload) => void) | null = null;

subscribeHost((event) => {
  switch (event.type) {
    case 'onProjectLoaded': {
      const resolver = pendingProjects.get(event.data.projectId);
      if (resolver) {
        pendingProjects.delete(event.data.projectId);
        resolver(event.data.document);
      }
      break;
    }
    case 'onImageSelected': {
      const resolver = pendingImages.get(event.data.requestId);
      if (resolver) {
        pendingImages.delete(event.data.requestId);
        resolver(event.data);
      }
      break;
    }
    case 'onExportFinished': {
      if (pendingExport) {
        const resolver = pendingExport;
        pendingExport = null;
        resolver(event.data);
      }
      break;
    }
    default:
      break;
  }
});

export function getDeviceInfo(): DeviceInfo {
  const bridge = nativeBridge();
  if (!bridge) return mock.mockDeviceInfo();
  const envelope = parseEnvelope<DeviceInfo>(bridge.getDeviceInfo());
  if (envelope.ok && envelope.data) return envelope.data;
  return mock.mockDeviceInfo();
}

export function loadProject(projectId: string): Promise<ProjectDocument | null> {
  const bridge = nativeBridge();
  if (!bridge) return Promise.resolve(mock.mockLoadProject(projectId));

  return new Promise<ProjectDocument | null>((resolve) => {
    const timer = window.setTimeout(() => {
      pendingProjects.delete(projectId);
      resolve(null);
    }, PROJECT_TIMEOUT_MS);

    pendingProjects.set(projectId, (document) => {
      window.clearTimeout(timer);
      resolve(document);
    });

    const envelope = parseEnvelope(bridge.getProject(projectId));
    if (!envelope.ok) {
      window.clearTimeout(timer);
      pendingProjects.delete(projectId);
      resolve(null);
    }
  });
}

export function saveProject(document: ProjectDocument): SaveResult | null {
  const bridge = nativeBridge();
  if (!bridge) return mock.mockSaveProject(document);
  const envelope = parseEnvelope<SaveResult>(bridge.saveProjectToSql(JSON.stringify(document)));
  if (envelope.ok && envelope.data) return envelope.data;
  console.warn('[NeoMay] saveProjectToSql failed', envelope.error);
  return null;
}

export async function pickImage(maxWidth = 4096, maxHeight = 4096): Promise<ImageSelectedPayload> {
  const requestId = newId('pick');
  const bridge = nativeBridge();
  if (!bridge) return mock.mockPickImage({ requestId, maxWidth, maxHeight });

  const promise = new Promise<ImageSelectedPayload>((resolve) => {
    const timer = window.setTimeout(() => {
      pendingImages.delete(requestId);
      resolve({ requestId, error: { code: 'TIMEOUT', message: 'Пикер не ответил' } });
    }, IMAGE_TIMEOUT_MS);
    pendingImages.set(requestId, (payload) => {
      window.clearTimeout(timer);
      resolve(payload);
    });
  });

  const envelope = parseEnvelope(
    bridge.openImagePicker(JSON.stringify({ requestId, maxWidth, maxHeight })),
  );
  if (!envelope.ok) {
    pendingImages.delete(requestId);
    return {
      requestId,
      error: envelope.error ?? { code: 'PICKER_FAILED', message: 'Не удалось открыть галерею' },
    };
  }
  return promise;
}

function splitDataUrl(dataUrl: string): { base64: string; mime: string } {
  const comma = dataUrl.indexOf(',');
  if (comma < 0) return { base64: dataUrl, mime: 'image/png' };
  const header = dataUrl.slice(0, comma);
  const mime = /data:([^;]+)/.exec(header)?.[1] ?? 'image/png';
  return { base64: dataUrl.slice(comma + 1), mime };
}

export async function exportCanvas(
  dataUrl: string,
  fileName: string,
  format: ExportFormat,
): Promise<ExportFinishedPayload> {
  const { base64 } = splitDataUrl(dataUrl);
  const bridge = nativeBridge();
  if (!bridge) return mock.mockExport(dataUrl, fileName, format);

  const requestId = newId('exp');
  const promise = new Promise<ExportFinishedPayload>((resolve) => {
    const timer = window.setTimeout(() => {
      pendingExport = null;
      resolve({ requestId, ok: false, error: { code: 'TIMEOUT', message: 'Экспорт не завершился' } });
    }, EXPORT_TIMEOUT_MS);
    pendingExport = (payload) => {
      window.clearTimeout(timer);
      resolve(payload);
    };
  });

  if (base64.length > CHUNK_THRESHOLD) {
    bridge.beginExport(JSON.stringify({ requestId, format, fileName, expectedBytes: base64.length }));
    for (let offset = 0; offset < base64.length; offset += CHUNK_SIZE) {
      bridge.appendExportChunk(requestId, base64.slice(offset, offset + CHUNK_SIZE));
    }
    const envelope = parseEnvelope(bridge.finishExport(requestId));
    if (!envelope.ok) {
      pendingExport = null;
      return {
        requestId,
        ok: false,
        error: envelope.error ?? { code: 'EXPORT_FAILED', message: 'Экспорт не удался' },
      };
    }
  } else {
    const envelope = parseEnvelope(bridge.exportCanvas(base64, fileName, format));
    if (!envelope.ok) {
      pendingExport = null;
      return {
        requestId,
        ok: false,
        error: envelope.error ?? { code: 'EXPORT_FAILED', message: 'Экспорт не удался' },
      };
    }
  }

  return promise;
}

export function loadAssetUrl(assetId: string): string | null {
  const bridge = nativeBridge();
  if (!bridge) return null;
  const envelope = parseEnvelope<{ url: string }>(bridge.loadAssetUrl(assetId));
  return envelope.ok && envelope.data ? envelope.data.url : null;
}

export function saveThumbnail(dataUrl: string): void {
  const bridge = nativeBridge();
  if (!bridge) return;
  const { base64 } = splitDataUrl(dataUrl);
  const envelope = parseEnvelope(bridge.saveThumbnail(base64));
  if (!envelope.ok) console.warn('[NeoMay] saveThumbnail failed', envelope.error);
}

export function toast(message: string): void {
  const bridge = nativeBridge();
  if (bridge) bridge.showToast(message);
  else console.info('[NeoMay toast]', message);
}

export function haptic(kind: 'light' | 'medium' | 'success' | 'error' = 'light'): void {
  const bridge = nativeBridge();
  if (bridge) bridge.hapticFeedback(kind);
}

export function requestExit(): void {
  const bridge = nativeBridge();
  if (bridge) bridge.requestExit();
}

export function logError(message: string, error?: unknown): void {
  const text = error === undefined ? message : `${message}: ${String(error)}`;
  console.error('[NeoMay]', text);
  const bridge = nativeBridge();
  if (bridge) bridge.log('error', text);
}

export function notifyReady(): void {
  const bridge = nativeBridge();
  if (bridge) bridge.log('info', 'bridge-ready');
}

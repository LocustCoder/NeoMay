import type { ProjectDocument } from './canvas';

export type ExportFormat = 'png' | 'jpeg';

export interface BridgeError {
  code: string;
  message: string;
}

export interface BridgeEnvelope<T = unknown> {
  ok: boolean;
  requestId?: string;
  data?: T;
  error?: BridgeError;
}

export interface DeviceInfo {
  platform: 'android' | 'web';
  appVersion: string;
  bridgeVersion: number;
  density: number;
  maxImageBytes: number;
  apiLevel: number;
}

export interface SaveResult {
  revision: number;
  savedAt: number;
}

export interface ProjectLoadedPayload {
  projectId: string;
  ok: boolean;
  document: ProjectDocument | null;
  error?: BridgeError;
}

export interface ImageSelectedPayload {
  requestId: string;
  assetId?: string;
  url?: string;
  mime?: string;
  width?: number;
  height?: number;
  error?: BridgeError;
}

export interface ExportFinishedPayload {
  requestId: string;
  ok: boolean;
  uri?: string;
  savedPath?: string;
  error?: BridgeError;
}

export type HostEvent =
  | { type: 'bridgeReady' }
  | { type: 'onProjectLoaded'; data: ProjectLoadedPayload }
  | { type: 'onImageSelected'; data: ImageSelectedPayload }
  | { type: 'onExportFinished'; data: ExportFinishedPayload }
  | { type: 'onSaveAck'; data: SaveResult }
  | { type: 'hostPause' }
  | { type: 'hostBack' }
  | { type: 'themeChanged'; data: { dark: boolean } };

/**
 * Команды, реализуемые нативной стороной (@JavascriptInterface).
 * Любой метод обязан вернуть строку с BridgeEnvelope и не бросать исключений.
 */
export interface AndroidBridgeCommands {
  getDeviceInfo(): string;
  getProject(projectId: string): string;
  saveProjectToSql(json: string): string;
  openImagePicker(requestJson: string): string;
  exportCanvas(base64: string, fileName: string, format: string): string;
  beginExport(requestJson: string): string;
  appendExportChunk(requestId: string, chunk: string): string;
  finishExport(requestId: string): string;
  loadAssetUrl(assetId: string): string;
  saveThumbnail(base64: string): string;
  showToast(message: string): void;
  hapticFeedback(kind: string): void;
  requestExit(): void;
  log(level: string, message: string): void;
}

/**
 * Единый контракт AndroidBridge (AGENTS.md §6.2):
 * команды + колбэки, которые нативная сторона вызывает у JS-хоста.
 */
export interface AndroidBridge extends AndroidBridgeCommands {
  onImageSelected(payload: string): void;
  onExportFinished(payload: string): void;
}

export interface AndroidBridgeHost {
  dispatch(eventJson: string): void;
}

export interface ImagePickRequest {
  requestId: string;
  maxWidth: number;
  maxHeight: number;
}

export interface ExportRequest {
  requestId: string;
  format: ExportFormat;
  fileName: string;
}

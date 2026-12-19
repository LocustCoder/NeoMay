import type {
  DeviceInfo,
  ExportFinishedPayload,
  ImagePickRequest,
  ImageSelectedPayload,
  SaveResult,
} from '../types/bridge';
import type { ProjectDocument } from '../types/canvas';
import { createDemoProject } from '../data/demoProject';
import { editorConfig } from './config';
import { newId } from '../utils/id';

const STORAGE_PREFIX = 'neomay.project.';

export function mockDeviceInfo(): DeviceInfo {
  return {
    platform: 'web',
    appVersion: '0.1.0-dev',
    bridgeVersion: 1,
    density: window.devicePixelRatio || 1,
    maxImageBytes: 8 * 1024 * 1024,
    apiLevel: 0,
  };
}

export function mockLoadProject(projectId: string): ProjectDocument | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFIX + projectId);
    if (raw) return JSON.parse(raw) as ProjectDocument;
  } catch (error) {
    console.warn('[NeoMay] не удалось прочитать localStorage', error);
  }
  const document = createDemoProject({
    projectId,
    projectName: editorConfig.projectName,
    workspaceType: editorConfig.workspaceType,
    frameWidth: editorConfig.frameWidth,
    frameHeight: editorConfig.frameHeight,
  });
  mockSaveProject(document);
  return document;
}

export function mockSaveProject(document: ProjectDocument): SaveResult {
  const saved: ProjectDocument = {
    ...document,
    project: {
      ...document.project,
      updatedAt: Date.now(),
      revision: document.project.revision + 1,
    },
  };
  try {
    window.localStorage.setItem(
      STORAGE_PREFIX + document.project.id,
      JSON.stringify(saved),
    );
  } catch (error) {
    console.warn('[NeoMay] проект слишком большой для localStorage', error);
  }
  return { revision: saved.project.revision, savedAt: saved.project.updatedAt };
}

/** Сжимает выбранное изображение, чтобы dev-режим не упирался в лимиты localStorage. */
async function shrinkToDataUrl(file: File, maxSize: number): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('IMAGE_DECODE_FAILED'));
      img.src = objectUrl;
    });
    const ratio = Math.min(1, maxSize / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.round(image.naturalWidth * ratio);
    const height = Math.round(image.naturalHeight * ratio);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CANVAS_UNAVAILABLE');
    ctx.drawImage(image, 0, 0, width, height);
    return { dataUrl: canvas.toDataURL('image/webp', 0.9), width, height };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function mockPickImage(request: ImagePickRequest): Promise<ImageSelectedPayload> {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.style.display = 'none';
  document.body.appendChild(input);

  const file = await new Promise<File | null>((resolve) => {
    input.addEventListener('change', () => resolve(input.files?.[0] ?? null), { once: true });
    input.addEventListener('cancel', () => resolve(null), { once: true });
    input.click();
  });

  input.remove();

  if (!file) {
    return { requestId: request.requestId, error: { code: 'CANCELLED', message: 'Отменено' } };
  }

  try {
    const shrunk = await shrinkToDataUrl(file, Math.min(request.maxWidth, 1600));
    return {
      requestId: request.requestId,
      assetId: newId('asset'),
      url: shrunk.dataUrl,
      mime: 'image/webp',
      width: shrunk.width,
      height: shrunk.height,
    };
  } catch (error) {
    return {
      requestId: request.requestId,
      error: { code: 'DECODE_FAILED', message: String(error) },
    };
  }
}

export async function mockExport(
  dataUrl: string,
  fileName: string,
  format: 'png' | 'jpeg',
): Promise<ExportFinishedPayload> {
  const requestId = newId('exp');
  const extension = format === 'png' ? 'png' : 'jpg';
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `${fileName}.${extension}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  return { requestId, ok: true, savedPath: link.download };
}

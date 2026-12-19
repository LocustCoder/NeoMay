import type { CanvasDoc, Viewport } from '../types/canvas';
import { clamp } from '../utils/math';

export const MIN_SCALE = 0.1;
export const MAX_SCALE = 8;

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function clampScale(scale: number): number {
  return clamp(scale, MIN_SCALE, MAX_SCALE);
}

export function contentBounds(canvas: CanvasDoc): Bounds {
  if (canvas.workspaceType === 'frame' && canvas.width && canvas.height) {
    return { x: 0, y: 0, width: canvas.width, height: canvas.height };
  }
  if (canvas.elements.length === 0) {
    return { x: 0, y: 0, width: 360, height: 800 };
  }
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const element of canvas.elements) {
    minX = Math.min(minX, element.x);
    minY = Math.min(minY, element.y);
    maxX = Math.max(maxX, element.x + element.width);
    maxY = Math.max(maxY, element.y + element.height);
  }
  return {
    x: minX,
    y: minY,
    width: Math.max(maxX - minX, 1),
    height: Math.max(maxY - minY, 1),
  };
}

export function fitViewport(
  canvas: CanvasDoc,
  stageWidth: number,
  stageHeight: number,
  padding = 32,
): Viewport {
  const bounds = contentBounds(canvas);
  if (stageWidth <= 0 || stageHeight <= 0) {
    return { x: 0, y: 0, scale: 1 };
  }
  const availableWidth = Math.max(stageWidth - padding * 2, 32);
  const availableHeight = Math.max(stageHeight - padding * 2, 32);
  const scale = clampScale(
    Math.min(availableWidth / bounds.width, availableHeight / bounds.height),
  );
  return {
    x: (stageWidth - bounds.width * scale) / 2 - bounds.x * scale,
    y: (stageHeight - bounds.height * scale) / 2 - bounds.y * scale,
    scale,
  };
}

export function zoomAtPoint(
  viewport: Viewport,
  pointer: { x: number; y: number },
  factor: number,
): Viewport {
  const scale = clampScale(viewport.scale * factor);
  const worldX = (pointer.x - viewport.x) / viewport.scale;
  const worldY = (pointer.y - viewport.y) / viewport.scale;
  return {
    scale,
    x: pointer.x - worldX * scale,
    y: pointer.y - worldY * scale,
  };
}

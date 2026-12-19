import type { CanvasDoc, ProjectDocument, WorkspaceType } from '../types/canvas';
import { SCHEMA_VERSION } from '../types/canvas';
import { newId } from '../utils/id';
import { createElement } from '../state/elementFactory';

export interface DemoOptions {
  projectId: string;
  projectName: string;
  workspaceType: WorkspaceType;
  frameWidth: number | null;
  frameHeight: number | null;
}

function emptyCanvas(options: DemoOptions): CanvasDoc {
  const width = options.workspaceType === 'frame' ? options.frameWidth ?? 360 : null;
  const height = options.workspaceType === 'frame' ? options.frameHeight ?? 800 : null;
  const canvas: CanvasDoc = {
    id: newId('cv'),
    name: 'Холст 1',
    orderIndex: 0,
    workspaceType: options.workspaceType,
    width,
    height,
    background: {
      type: 'solid',
      color: '#FFFBFE',
      gradient: null,
      assetId: null,
    },
    viewport: { x: 0, y: 0, scale: 1 },
    elements: [],
  };
  return canvas;
}

/** Стартовый документ для браузерного dev-режима и новых проектов. */
export function createDemoProject(options: DemoOptions): ProjectDocument {
  const canvas = emptyCanvas(options);
  const timestamp = Date.now();

  if (options.workspaceType === 'frame' && canvas.width && canvas.height) {
    const title = createElement(
      {
        type: 'text',
        name: 'Заголовок',
        x: 24,
        y: 32,
        width: 240,
        height: 34,
        textContent: 'NeoMay',
        textStyle: {
          fontSize: 26,
          fontFamily: 'Roboto, system-ui, sans-serif',
          fontWeight: 600,
          align: 'left',
          lineHeight: 1.2,
          letterSpacing: 0,
          color: '#1D1B20',
        },
      },
      canvas.id,
      0,
    );

    const subtitle = createElement(
      {
        type: 'text',
        name: 'Подзаголовок',
        x: 24,
        y: 72,
        width: 300,
        height: 22,
        textContent: 'Мобильный редактор интерфейсов',
        textStyle: {
          fontSize: 14,
          fontFamily: 'Roboto, system-ui, sans-serif',
          fontWeight: 400,
          align: 'left',
          lineHeight: 1.3,
          letterSpacing: 0,
          color: '#49454F',
        },
      },
      canvas.id,
      1,
    );

    const card = createElement(
      {
        type: 'card',
        name: 'Карточка',
        x: 24,
        y: 120,
        width: canvas.width - 48,
        height: 160,
        cornerRadius: 20,
        fillType: 'gradient',
        fillColor: '#EADDFF',
        fillGradient: {
          type: 'linear',
          angle: 135,
          stops: [
            { offset: 0, color: '#EADDFF' },
            { offset: 1, color: '#D0BCFF' },
          ],
        },
        shadow: { offsetX: 0, offsetY: 6, blur: 18, color: '#1D1B2014', enabled: true },
      },
      canvas.id,
      2,
    );

    const button = createElement(
      {
        type: 'button',
        name: 'Кнопка',
        x: 24,
        y: 312,
        width: canvas.width - 48,
        height: 52,
        cornerRadius: 26,
        fillType: 'solid',
        fillColor: '#6750A4',
        textContent: 'Продолжить',
        textStyle: {
          fontSize: 16,
          fontFamily: 'Roboto, system-ui, sans-serif',
          fontWeight: 500,
          align: 'center',
          lineHeight: 1,
          letterSpacing: 0.2,
          color: '#FFFFFF',
        },
      },
      canvas.id,
      3,
    );

    canvas.elements = [title, subtitle, card, button];
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    project: {
      id: options.projectId,
      name: options.projectName,
      workspaceType: options.workspaceType,
      frameWidth: options.frameWidth,
      frameHeight: options.frameHeight,
      createdAt: timestamp,
      updatedAt: timestamp,
      revision: 0,
    },
    canvases: [canvas],
  };
}

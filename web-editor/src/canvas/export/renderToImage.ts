import Konva from 'konva';
import type { CanvasDoc, CanvasElement, ProjectDocument } from '../../types/canvas';
import type { ExportFormat } from '../../types/bridge';
import { ICON_PATHS } from '../icons';
import { loadKonvaImage } from '../imageCache';
import { fillProps, imageCropProps, shapeProps, textProps } from '../nodeProps';
import { contentBounds } from '../viewport';

const EXPORT_PADDING = 32;

async function buildElementNode(element: CanvasElement): Promise<Konva.Group> {
  const group = new Konva.Group({
    x: element.x,
    y: element.y,
    rotation: element.rotation,
    opacity: element.opacity,
    visible: element.visible,
  });

  const commonShape = { width: element.width, height: element.height, ...shapeProps(element) };

  switch (element.type) {
    case 'frame': {
      group.add(
        new Konva.Rect({
          ...commonShape,
          stroke: element.strokeColor ?? 'rgba(121, 116, 126, 0.24)',
          strokeWidth: element.strokeWidth || 1,
        }),
      );
      break;
    }
    case 'text': {
      group.add(
        new Konva.Text({
          width: element.width,
          height: element.height,
          ...textProps(element),
        }),
      );
      break;
    }
    case 'image': {
      if (element.imageUrl) {
        try {
          const image = await loadKonvaImage(element.imageUrl);
          const cropProps = imageCropProps(
            image,
            element.width,
            element.height,
            element.imageFit,
          );
          group.add(
            new Konva.Image({
              image,
              x: 0,
              y: 0,
              width: cropProps.width,
              height: cropProps.height,
              crop: cropProps.crop,
              cornerRadius: element.cornerRadii ?? element.cornerRadius,
            }),
          );
        } catch {
          group.add(new Konva.Rect({ ...commonShape, fill: '#E7E0EC' }));
        }
      } else {
        group.add(new Konva.Rect({ ...commonShape, fill: '#E7E0EC' }));
      }
      break;
    }
    case 'button': {
      group.add(new Konva.Rect(commonShape));
      group.add(
        new Konva.Text({
          x: 16,
          y: 0,
          width: Math.max(element.width - 32, 0),
          height: element.height,
          ...textProps(element),
          align: element.textStyle?.align ?? 'center',
        }),
      );
      break;
    }
    case 'card': {
      group.add(new Konva.Rect(commonShape));
      if (element.textContent) {
        group.add(
          new Konva.Text({
            x: 16,
            y: 16,
            width: Math.max(element.width - 32, 0),
            height: Math.max(element.height - 32, 0),
            ...textProps(element),
            verticalAlign: 'top',
          }),
        );
      }
      break;
    }
    case 'input': {
      group.add(
        new Konva.Rect({
          ...commonShape,
          stroke: element.strokeColor ?? '#79747E',
          strokeWidth: element.strokeWidth || 1,
        }),
      );
      group.add(
        new Konva.Text({
          x: 14,
          y: 0,
          width: Math.max(element.width - 28, 0),
          height: element.height,
          ...textProps(element),
          text: element.textContent || element.props.placeholder || 'Введите текст',
        }),
      );
      break;
    }
    case 'icon': {
      const iconName =
        typeof element.props.iconName === 'string' ? element.props.iconName : 'star';
      const scale = Math.min(element.width, element.height) / 24;
      group.add(
        new Konva.Path({
          data: ICON_PATHS[iconName] ?? ICON_PATHS.star,
          x: element.width / 2 - 12 * scale,
          y: element.height / 2 - 12 * scale,
          scaleX: scale,
          scaleY: scale,
          stroke: element.fillColor,
          strokeWidth: 2,
          strokeScaleEnabled: false,
          lineCap: 'round',
          lineJoin: 'round',
          fillEnabled: false,
        }),
      );
      break;
    }
    case 'rect':
    case 'group':
    default: {
      group.add(new Konva.Rect(commonShape));
      break;
    }
  }

  return group;
}

function backgroundNode(canvas: CanvasDoc, width: number, height: number): Konva.Rect {
  return new Konva.Rect({
    x: 0,
    y: 0,
    width,
    height,
    ...fillProps(
      canvas.background.type,
      canvas.background.color,
      canvas.background.gradient,
      width,
      height,
    ),
  });
}

export async function renderDocumentToDataUrl(
  project: ProjectDocument,
  canvas: CanvasDoc,
  format: ExportFormat,
  pixelRatio = 2,
): Promise<string> {
  const bounds =
    canvas.workspaceType === 'frame' && canvas.width && canvas.height
      ? { x: 0, y: 0, width: canvas.width, height: canvas.height }
      : (() => {
          const base = contentBounds(canvas);
          return {
            x: base.x - EXPORT_PADDING,
            y: base.y - EXPORT_PADDING,
            width: base.width + EXPORT_PADDING * 2,
            height: base.height + EXPORT_PADDING * 2,
          };
        })();

  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.left = '-100000px';
  container.style.top = '0';
  container.style.width = `${Math.round(bounds.width)}px`;
  container.style.height = `${Math.round(bounds.height)}px`;
  container.setAttribute('data-neomay-export', project.project.id);
  document.body.appendChild(container);

  const stage = new Konva.Stage({
    container,
    width: Math.max(Math.round(bounds.width), 1),
    height: Math.max(Math.round(bounds.height), 1),
  });

  try {
    const layer = new Konva.Layer();
    stage.add(layer);

    layer.add(
      new Konva.Rect({
        x: 0,
        y: 0,
        width: stage.width(),
        height: stage.height(),
        fill: '#FFFFFF',
      }),
    );

    const shifted = new Konva.Group({ x: -bounds.x, y: -bounds.y });
    layer.add(shifted);

    if (canvas.workspaceType === 'frame' && canvas.width && canvas.height) {
      shifted.add(backgroundNode(canvas, canvas.width, canvas.height));
    } else {
      shifted.add(backgroundNode(canvas, bounds.width, bounds.height));
    }

    const sorted = [...canvas.elements].sort((a, b) => a.orderIndex - b.orderIndex);
    for (const element of sorted) {
      if (!element.visible) continue;
      const node = await buildElementNode(element);
      shifted.add(node);
    }

    layer.draw();

    return stage.toDataURL({
      mimeType: format === 'png' ? 'image/png' : 'image/jpeg',
      quality: format === 'jpeg' ? 0.92 : undefined,
      pixelRatio,
    });
  } finally {
    stage.destroy();
    container.remove();
  }
}

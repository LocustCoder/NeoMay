import type { CanvasElement, ElementSeed, TextStyle } from '../types/canvas';
import { newId } from '../utils/id';

export const DEFAULT_TEXT_STYLE: TextStyle = {
  fontSize: 16,
  fontFamily: 'Roboto, system-ui, sans-serif',
  fontWeight: 400,
  align: 'left',
  lineHeight: 1.3,
  letterSpacing: 0,
  color: '#1D1B20',
};

export function createElement(
  seed: ElementSeed,
  canvasId: string,
  orderIndex: number,
): CanvasElement {
  return {
    id: newId('el'),
    canvasId,
    parentId: seed.parentId ?? null,
    type: seed.type,
    name: seed.name,
    orderIndex: seed.orderIndex ?? orderIndex,
    x: seed.x ?? 0,
    y: seed.y ?? 0,
    width: seed.width,
    height: seed.height,
    rotation: seed.rotation ?? 0,
    scaleX: seed.scaleX ?? 1,
    scaleY: seed.scaleY ?? 1,
    opacity: seed.opacity ?? 1,
    cornerRadius: seed.cornerRadius ?? 0,
    cornerRadii: seed.cornerRadii ?? null,
    fillType: seed.fillType ?? 'solid',
    fillColor: seed.fillColor ?? '#EADDFF',
    fillGradient: seed.fillGradient ?? null,
    strokeColor: seed.strokeColor ?? null,
    strokeWidth: seed.strokeWidth ?? 0,
    shadow: seed.shadow ?? null,
    textContent: seed.textContent ?? null,
    textStyle: seed.textStyle ?? null,
    imageAssetId: seed.imageAssetId ?? null,
    imageUrl: seed.imageUrl ?? null,
    imageFit: seed.imageFit ?? 'cover',
    componentKey: seed.componentKey ?? null,
    props: seed.props ?? {},
    locked: seed.locked ?? false,
    visible: seed.visible ?? true,
  };
}

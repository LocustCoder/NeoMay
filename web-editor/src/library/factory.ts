import type { CanvasElement } from '../types/canvas';
import type { LibraryItem } from '../types/library';
import { createElement } from '../state/elementFactory';

export function instantiateLibraryItem(
  item: LibraryItem,
  canvasId: string,
  center: { x: number; y: number },
  orderIndex: number,
): CanvasElement {
  const seed = item.build();
  return createElement(
    {
      ...seed,
      x: Math.round(center.x - item.width / 2),
      y: Math.round(center.y - item.height / 2),
      width: item.width,
      height: item.height,
      componentKey: item.id,
    },
    canvasId,
    orderIndex,
  );
}

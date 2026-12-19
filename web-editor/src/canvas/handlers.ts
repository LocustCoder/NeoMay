import { createContext, useContext } from 'react';

export interface TransformAttrs {
  x: number;
  y: number;
  rotation: number;
  scaleX: number;
  scaleY: number;
}

export interface CanvasHandlers {
  select(id: string, additive: boolean): void;
  dragMove(id: string, x: number, y: number): void;
  dragEnd(id: string, x: number, y: number): void;
  transformEnd(id: string, attrs: TransformAttrs): void;
}

export const CanvasHandlersContext = createContext<CanvasHandlers | null>(null);

export function useCanvasHandlers(): CanvasHandlers {
  const handlers = useContext(CanvasHandlersContext);
  if (!handlers) throw new Error('CanvasHandlersContext не установлен');
  return handlers;
}

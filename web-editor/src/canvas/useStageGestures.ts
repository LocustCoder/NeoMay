import { useEffect, useRef, type RefObject } from 'react';
import type { Viewport } from '../types/canvas';
import { clampScale, zoomAtPoint } from './viewport';

interface PinchState {
  startDistance: number;
  startCenter: { x: number; y: number };
  startScale: number;
  startPosition: { x: number; y: number };
}

function distance(a: Touch, b: Touch): number {
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}

export function useStageGestures(
  containerRef: RefObject<HTMLDivElement | null>,
  viewport: Viewport,
  onChange: (viewport: Viewport, transient: boolean) => void,
): void {
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let pinch: PinchState | null = null;
    let active = false;

    const rectPoint = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const current = viewportRef.current;
      const pointer = rectPoint(event.clientX, event.clientY);
      if (event.ctrlKey || event.metaKey) {
        const factor = Math.exp(-event.deltaY * 0.002);
        onChangeRef.current(zoomAtPoint(current, pointer, factor), false);
        return;
      }
      onChangeRef.current(
        { ...current, x: current.x - event.deltaX, y: current.y - event.deltaY },
        false,
      );
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 2) {
        active = true;
        const [a, b] = [event.touches[0], event.touches[1]];
        const current = viewportRef.current;
        const center = rectPoint((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
        pinch = {
          startDistance: Math.max(distance(a, b), 1),
          startCenter: center,
          startScale: current.scale,
          startPosition: { x: current.x, y: current.y },
        };
        event.preventDefault();
      }
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!pinch || event.touches.length < 2) return;
      event.preventDefault();
      const [a, b] = [event.touches[0], event.touches[1]];
      const center = rectPoint((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
      const ratio = distance(a, b) / pinch.startDistance;
      const scale = clampScale(pinch.startScale * ratio);
      const worldX = (pinch.startCenter.x - pinch.startPosition.x) / pinch.startScale;
      const worldY = (pinch.startCenter.y - pinch.startPosition.y) / pinch.startScale;
      onChangeRef.current(
        {
          scale,
          x: center.x - worldX * scale,
          y: center.y - worldY * scale,
        },
        true,
      );
    };

    const finishGesture = () => {
      if (pinch) {
        pinch = null;
        onChangeRef.current(viewportRef.current, false);
      }
      active = false;
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) finishGesture();
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('touchstart', onTouchStart, { passive: false });
    container.addEventListener('touchmove', onTouchMove, { passive: false });
    container.addEventListener('touchend', onTouchEnd);
    container.addEventListener('touchcancel', onTouchEnd);

    return () => {
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('touchstart', onTouchStart);
      container.removeEventListener('touchmove', onTouchMove);
      container.removeEventListener('touchend', onTouchEnd);
      container.removeEventListener('touchcancel', onTouchEnd);
      void active;
    };
  }, [containerRef]);
}

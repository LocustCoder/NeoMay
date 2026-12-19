import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Konva from 'konva';
import { Layer, Stage } from 'react-konva';
import { Maximize2, Minus, Plus, Redo2, Undo2 } from 'lucide-react';
import { useEditor } from '../state/EditorProvider';
import type { CanvasElement, Viewport } from '../types/canvas';
import { BackgroundLayer } from './BackgroundLayer';
import { ElementRenderer } from './ElementRenderer';
import { SelectionTransformer } from './SelectionTransformer';
import { CanvasHandlersContext, type CanvasHandlers, type TransformAttrs } from './handlers';
import { useStageGestures } from './useStageGestures';
import { clampScale, fitViewport, zoomAtPoint } from './viewport';

export function CanvasStage() {
  const { canvas, elements, selected, state, dispatch, setStageSize } = useEditor();
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const fittedCanvasRef = useRef<string | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      const next = { width: Math.round(rect.width), height: Math.round(rect.height) };
      setSize(next);
      setStageSize(next);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [setStageSize]);

  const viewport: Viewport = canvas?.viewport ?? { x: 0, y: 0, scale: 1 };

  const changeViewport = useCallback(
    (next: Viewport, transient: boolean) => {
      dispatch({ type: 'setViewport', viewport: next, transient });
    },
    [dispatch],
  );

  useStageGestures(containerRef, viewport, changeViewport);

  useEffect(() => {
    if (!canvas || size.width === 0 || size.height === 0) return;
    if (fittedCanvasRef.current === canvas.id) return;
    fittedCanvasRef.current = canvas.id;
    dispatch({
      type: 'setViewport',
      viewport: fitViewport(canvas, size.width, size.height),
    });
  }, [canvas, size, dispatch]);

  const selectedIds = state.selectedIds;
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const handlers = useMemo<CanvasHandlers>(
    () => ({
      select: (id: string, additive: boolean) => {
        if (additive) {
          const next = selectedSet.has(id)
            ? selectedIds.filter((item) => item !== id)
            : [...selectedIds, id];
          dispatch({ type: 'select', ids: next });
          return;
        }
        if (selectedSet.has(id) && selectedIds.length > 1) return;
        dispatch({ type: 'select', ids: [id] });
      },
      dragMove: () => {
        /* обновление координат в инспекторе выполняется по завершении жеста */
      },
      dragEnd: (id: string, x: number, y: number) => {
        dispatch({ type: 'updateElements', updates: [{ id, patch: { x, y } }] });
      },
      transformEnd: (id: string, attrs: TransformAttrs) => {
        const element = elements.find((item) => item.id === id);
        if (!element) return;
        const width = Math.max(8, Math.round(element.width * attrs.scaleX));
        const height = Math.max(8, Math.round(element.height * attrs.scaleY));
        dispatch({
          type: 'updateElements',
          updates: [
            {
              id,
              patch: {
                x: Math.round(attrs.x),
                y: Math.round(attrs.y),
                rotation: Math.round(attrs.rotation * 100) / 100,
                width,
                height,
                scaleX: 1,
                scaleY: 1,
              },
            },
          ],
        });
      },
    }),
    [dispatch, elements, selectedIds, selectedSet],
  );

  const handleStagePointer = useCallback(
    (event: Konva.KonvaEventObject<Event>) => {
      if (event.target === event.target.getStage()) {
        dispatch({ type: 'select', ids: [] });
      }
    },
    [dispatch],
  );

  const zoomBy = useCallback(
    (factor: number) => {
      const center = { x: size.width / 2, y: size.height / 2 };
      changeViewport(zoomAtPoint(viewport, center, factor), false);
    },
    [changeViewport, size, viewport],
  );

  const fit = useCallback(() => {
    if (!canvas) return;
    changeViewport(fitViewport(canvas, size.width, size.height), false);
  }, [canvas, changeViewport, size]);

  const visibleElements = elements.filter((element: CanvasElement) => element.visible);

  return (
    <CanvasHandlersContext.Provider value={handlers}>
      <div className="canvas-viewport" ref={containerRef}>
        {size.width > 0 && canvas ? (
          <Stage
            ref={stageRef}
            width={size.width}
            height={size.height}
            x={viewport.x}
            y={viewport.y}
            scaleX={viewport.scale}
            scaleY={viewport.scale}
            onMouseDown={handleStagePointer}
            onTouchStart={handleStagePointer}
          >
            <BackgroundLayer canvas={canvas} stageSize={size} />
            <Layer>
              {visibleElements.map((element) => (
                <ElementRenderer key={element.id} element={element} />
              ))}
            </Layer>
            <Layer>
              <SelectionTransformer
                stageRef={stageRef}
                selectedIds={selected.map((element) => element.id)}
                version={selected
                  .map(
                    (element) =>
                      `${element.x}:${element.y}:${element.width}:${element.height}:${element.rotation}`,
                  )
                  .join('|')}
              />
            </Layer>
          </Stage>
        ) : null}

        <div className="history-controls">
          <button
            type="button"
            className="viewport-controls__button"
            aria-label="Отменить"
            disabled={state.past.length === 0}
            onClick={() => dispatch({ type: 'undo' })}
          >
            <Undo2 size={18} />
          </button>
          <button
            type="button"
            className="viewport-controls__button"
            aria-label="Повторить"
            disabled={state.future.length === 0}
            onClick={() => dispatch({ type: 'redo' })}
          >
            <Redo2 size={18} />
          </button>
        </div>

        <div className="viewport-controls">
          <button
            type="button"
            className="viewport-controls__button"
            aria-label="Уменьшить"
            onClick={() => zoomBy(1 / 1.25)}
          >
            <Minus size={18} />
          </button>
          <span className="viewport-controls__value">{Math.round(viewport.scale * 100)}%</span>
          <button
            type="button"
            className="viewport-controls__button"
            aria-label="Увеличить"
            onClick={() => zoomBy(1.25)}
          >
            <Plus size={18} />
          </button>
          <button
            type="button"
            className="viewport-controls__button"
            aria-label="Вписать в экран"
            onClick={fit}
          >
            <Maximize2 size={18} />
          </button>
        </div>
      </div>
    </CanvasHandlersContext.Provider>
  );
}

export function scaleBounds(scale: number): number {
  return clampScale(scale);
}

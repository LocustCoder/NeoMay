import type { ReactNode } from 'react';
import { Group } from 'react-konva';
import type Konva from 'konva';
import type { CanvasElement } from '../types/canvas';
import { useCanvasHandlers } from './handlers';

interface Props {
  element: CanvasElement;
  children: ReactNode;
  draggable?: boolean;
}

export function ElementGroup({ element, children, draggable = true }: Props) {
  const handlers = useCanvasHandlers();
  const isDraggable = draggable && !element.locked;

  return (
    <Group
      id={element.id}
      name="neomay-element"
      x={element.x}
      y={element.y}
      rotation={element.rotation}
      opacity={element.opacity}
      visible={element.visible}
      draggable={isDraggable}
      onClick={(event) => {
        event.cancelBubble = true;
        handlers.select(element.id, event.evt.ctrlKey || event.evt.metaKey);
      }}
      onTap={(event) => {
        event.cancelBubble = true;
        handlers.select(element.id, false);
      }}
      onDragStart={(event) => {
        event.cancelBubble = true;
      }}
      onDragMove={(event: Konva.KonvaEventObject<DragEvent>) => {
        const node = event.target;
        handlers.dragMove(element.id, node.x(), node.y());
      }}
      onDragEnd={(event: Konva.KonvaEventObject<DragEvent>) => {
        const node = event.target;
        handlers.dragEnd(element.id, node.x(), node.y());
      }}
      onTransformEnd={(event) => {
        const node = event.target;
        handlers.transformEnd(element.id, {
          x: node.x(),
          y: node.y(),
          rotation: node.rotation(),
          scaleX: node.scaleX(),
          scaleY: node.scaleY(),
        });
      }}
    >
      {children}
    </Group>
  );
}

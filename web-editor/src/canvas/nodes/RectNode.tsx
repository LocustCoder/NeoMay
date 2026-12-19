import { Rect } from 'react-konva';
import type { CanvasElement } from '../../types/canvas';
import { shapeProps } from '../nodeProps';

export function RectNode({ element }: { element: CanvasElement }) {
  return (
    <Rect
      width={element.width}
      height={element.height}
      {...shapeProps(element)}
    />
  );
}

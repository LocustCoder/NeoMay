import { Rect } from 'react-konva';
import type { CanvasElement } from '../../types/canvas';
import { shapeProps } from '../nodeProps';

export function FrameNode({ element }: { element: CanvasElement }) {
  return (
    <Rect
      width={element.width}
      height={element.height}
      {...shapeProps(element)}
      stroke={element.strokeColor ?? 'rgba(121, 116, 126, 0.24)'}
      strokeWidth={element.strokeWidth || 1}
      strokeEnabled
    />
  );
}

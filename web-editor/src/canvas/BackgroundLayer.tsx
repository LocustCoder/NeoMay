import { Layer, Rect } from 'react-konva';
import type { CanvasBackground, CanvasDoc } from '../types/canvas';
import { fillProps } from './nodeProps';

interface Props {
  canvas: CanvasDoc;
  stageSize: { width: number; height: number };
}

function backgroundProps(background: CanvasBackground, width: number, height: number) {
  return fillProps(background.type, background.color, background.gradient, width, height);
}

export function BackgroundLayer({ canvas, stageSize }: Props) {
  if (canvas.workspaceType === 'frame' && canvas.width && canvas.height) {
    return (
      <Layer listening={false}>
        <Rect
          x={0}
          y={0}
          width={canvas.width}
          height={canvas.height}
          {...backgroundProps(canvas.background, canvas.width, canvas.height)}
          shadowColor="rgba(29, 27, 32, 0.16)"
          shadowBlur={24}
          shadowOffsetY={8}
          shadowEnabled
        />
      </Layer>
    );
  }

  const { x, y, scale } = canvas.viewport;
  const width = Math.max(stageSize.width / scale, 1);
  const height = Math.max(stageSize.height / scale, 1);

  return (
    <Layer listening={false}>
      <Rect
        x={-x / scale}
        y={-y / scale}
        width={width}
        height={height}
        {...backgroundProps(canvas.background, width, height)}
      />
    </Layer>
  );
}

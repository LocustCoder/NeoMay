import { Path } from 'react-konva';
import type { CanvasElement } from '../../types/canvas';
import { ICON_PATHS } from '../icons';

export function IconNode({ element }: { element: CanvasElement }) {
  const iconName = typeof element.props.iconName === 'string' ? element.props.iconName : 'star';
  const data = ICON_PATHS[iconName] ?? ICON_PATHS.star;
  const scale = Math.min(element.width, element.height) / 24;
  return (
    <Path
      data={data}
      x={element.width / 2 - 12 * scale}
      y={element.height / 2 - 12 * scale}
      scaleX={scale}
      scaleY={scale}
      stroke={element.fillColor}
      strokeWidth={2}
      strokeScaleEnabled={false}
      lineCap="round"
      lineJoin="round"
      fillEnabled={false}
    />
  );
}

import { Group, Rect, Text } from 'react-konva';
import type { CanvasElement } from '../../types/canvas';
import { shapeProps, textProps } from '../nodeProps';

export function ButtonNode({ element }: { element: CanvasElement }) {
  const padding = 16;
  return (
    <Group listening>
      <Rect width={element.width} height={element.height} {...shapeProps(element)} />
      <Text
        x={padding}
        y={0}
        width={Math.max(element.width - padding * 2, 0)}
        height={element.height}
        {...textProps(element, 0)}
        align={element.textStyle?.align ?? 'center'}
        listening={false}
      />
    </Group>
  );
}

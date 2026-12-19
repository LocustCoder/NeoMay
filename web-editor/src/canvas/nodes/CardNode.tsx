import { Group, Rect, Text } from 'react-konva';
import type { CanvasElement } from '../../types/canvas';
import { shapeProps, textProps } from '../nodeProps';

export function CardNode({ element }: { element: CanvasElement }) {
  const padding = 16;
  return (
    <Group listening>
      <Rect width={element.width} height={element.height} {...shapeProps(element)} />
      {element.textContent ? (
        <Text
          x={padding}
          y={padding}
          width={Math.max(element.width - padding * 2, 0)}
          height={Math.max(element.height - padding * 2, 0)}
          {...textProps(element, 0)}
          verticalAlign="top"
          listening={false}
        />
      ) : null}
    </Group>
  );
}

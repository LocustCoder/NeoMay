import { Group, Rect, Text } from 'react-konva';
import type { CanvasElement } from '../../types/canvas';
import { shapeProps, textProps } from '../nodeProps';

export function InputNode({ element }: { element: CanvasElement }) {
  const padding = 14;
  return (
    <Group listening>
      <Rect
        width={element.width}
        height={element.height}
        {...shapeProps(element)}
        fill={element.fillType === 'none' ? undefined : shapeProps(element).fill}
        stroke={element.strokeColor ?? '#79747E'}
        strokeWidth={element.strokeWidth || 1}
        strokeEnabled
      />
      <Text
        x={padding}
        y={0}
        width={Math.max(element.width - padding * 2, 0)}
        height={element.height}
        {...textProps(element, 0)}
        text={element.textContent || element.props.placeholder || 'Введите текст'}
        listening={false}
      />
    </Group>
  );
}

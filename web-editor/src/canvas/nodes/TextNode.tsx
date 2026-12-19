import { Text } from 'react-konva';
import type { CanvasElement } from '../../types/canvas';
import { textProps } from '../nodeProps';

export function TextNode({ element }: { element: CanvasElement }) {
  return (
    <Text
      width={element.width}
      height={element.height}
      {...textProps(element)}
      listening
    />
  );
}

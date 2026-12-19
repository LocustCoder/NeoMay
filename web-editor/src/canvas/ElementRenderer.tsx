import type { CanvasElement } from '../types/canvas';
import { ElementGroup } from './ElementGroup';
import { ButtonNode } from './nodes/ButtonNode';
import { CardNode } from './nodes/CardNode';
import { FrameNode } from './nodes/FrameNode';
import { IconNode } from './nodes/IconNode';
import { ImageNode } from './nodes/ImageNode';
import { InputNode } from './nodes/InputNode';
import { RectNode } from './nodes/RectNode';
import { TextNode } from './nodes/TextNode';

function contentFor(element: CanvasElement) {
  switch (element.type) {
    case 'frame':
      return <FrameNode element={element} />;
    case 'text':
      return <TextNode element={element} />;
    case 'image':
      return <ImageNode element={element} />;
    case 'button':
      return <ButtonNode element={element} />;
    case 'card':
      return <CardNode element={element} />;
    case 'input':
      return <InputNode element={element} />;
    case 'icon':
      return <IconNode element={element} />;
    case 'rect':
    case 'group':
    default:
      return <RectNode element={element} />;
  }
}

export function ElementRenderer({ element }: { element: CanvasElement }) {
  if (!element.visible) return null;
  return (
    <ElementGroup element={element} draggable={!element.locked}>
      {contentFor(element)}
    </ElementGroup>
  );
}

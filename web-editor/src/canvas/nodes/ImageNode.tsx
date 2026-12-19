import { Group, Image as KonvaImage, Rect, Text } from 'react-konva';
import type { CanvasElement } from '../../types/canvas';
import { useKonvaImage } from '../imageCache';
import { imageCropProps } from '../nodeProps';

export function ImageNode({ element }: { element: CanvasElement }) {
  const image = useKonvaImage(element.imageUrl);

  if (!image) {
    return (
      <Group listening>
        <Rect
          width={element.width}
          height={element.height}
          fill="#E7E0EC"
          cornerRadius={element.cornerRadii ?? element.cornerRadius}
        />
        <Text
          width={element.width}
          height={element.height}
          text="Изображение"
          align="center"
          verticalAlign="middle"
          fontSize={13}
          fill="#79747E"
          listening={false}
        />
      </Group>
    );
  }

  const cropProps = imageCropProps(image, element.width, element.height, element.imageFit);

  return (
    <KonvaImage
      image={image}
      x={0}
      y={0}
      width={cropProps.width}
      height={cropProps.height}
      crop={cropProps.crop}
      cornerRadius={element.cornerRadii ?? element.cornerRadius}
    />
  );
}

import { useEffect, useRef } from 'react';
import { Transformer } from 'react-konva';
import type Konva from 'konva';

interface Props {
  stageRef: React.RefObject<Konva.Stage | null>;
  selectedIds: string[];
  version: string;
}

export function SelectionTransformer({ stageRef, selectedIds, version }: Props) {
  const transformerRef = useRef<Konva.Transformer>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const transformer = transformerRef.current;
    if (!stage || !transformer) return;

    const nodes = selectedIds
      .map((id) => stage.findOne(`#${id}`))
      .filter((node): node is Konva.Node => Boolean(node));

    transformer.nodes(nodes);
    transformer.getLayer()?.batchDraw();
  }, [stageRef, selectedIds, version]);

  return (
    <Transformer
      ref={transformerRef}
      rotateEnabled
      rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
      rotationSnapTolerance={6}
      borderStroke="#6750A4"
      borderStrokeWidth={1.5}
      anchorStroke="#6750A4"
      anchorFill="#FFFBFE"
      anchorSize={14}
      anchorCornerRadius={7}
      rotateAnchorOffset={30}
      padding={2}
      ignoreStroke
      flipEnabled={false}
      boundBoxFunc={(oldBox, newBox) => {
        if (Math.abs(newBox.width) < 8 || Math.abs(newBox.height) < 8) return oldBox;
        return newBox;
      }}
    />
  );
}

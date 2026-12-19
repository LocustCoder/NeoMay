import type { CanvasElement, GradientSpec } from '../types/canvas';
import { gradientToKonva, normalizeHex, withAlpha } from '../utils/color';

export interface FillProps {
  fill?: string;
  fillEnabled?: boolean;
  fillLinearGradientStartPoint?: { x: number; y: number };
  fillLinearGradientEndPoint?: { x: number; y: number };
  fillLinearGradientColorStops?: Array<number | string>;
  fillRadialGradientStartPoint?: { x: number; y: number };
  fillRadialGradientEndPoint?: { x: number; y: number };
  fillRadialGradientColorStops?: Array<number | string>;
  fillRadialGradientStartRadius?: number;
}

export interface ShapeProps extends FillProps {
  stroke?: string;
  strokeWidth?: number;
  strokeEnabled?: boolean;
  cornerRadius?: number | number[];
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  shadowEnabled?: boolean;
}

export function fillProps(
  fillType: CanvasElement['fillType'],
  fillColor: string,
  gradient: GradientSpec | null,
  width: number,
  height: number,
): FillProps {
  if (fillType === 'none') return { fillEnabled: false };
  if (fillType === 'gradient' && gradient && gradient.stops.length >= 2) {
    const computed = gradientToKonva(gradient, width, height);
    if (gradient.type === 'radial') {
      return {
        fillRadialGradientStartPoint: computed.start,
        fillRadialGradientEndPoint: computed.end,
        fillRadialGradientColorStops: computed.colorStops,
        fillRadialGradientStartRadius: 0,
      };
    }
    return {
      fillLinearGradientStartPoint: computed.start,
      fillLinearGradientEndPoint: computed.end,
      fillLinearGradientColorStops: computed.colorStops,
    };
  }
  return { fill: normalizeHex(fillColor) ?? '#EADDFF' };
}

export function shapeProps(element: CanvasElement): ShapeProps {
  const radius = Number.isFinite(element.cornerRadius)
    ? Math.max(element.cornerRadius, 0)
    : 0;
  const radii = element.cornerRadii?.map((value) =>
    Number.isFinite(value) ? Math.max(value, 0) : 0,
  );
  const props: ShapeProps = {
    ...fillProps(
      element.fillType,
      element.fillColor,
      element.fillGradient,
      element.width,
      element.height,
    ),
    cornerRadius: radii ?? radius,
  };

  if (element.strokeColor && element.strokeWidth > 0) {
    props.stroke = element.strokeColor;
    props.strokeWidth = element.strokeWidth;
    props.strokeEnabled = true;
  }

  if (element.shadow && element.shadow.enabled) {
    props.shadowColor = element.shadow.color;
    props.shadowBlur = element.shadow.blur;
    props.shadowOffsetX = element.shadow.offsetX;
    props.shadowOffsetY = element.shadow.offsetY;
    props.shadowEnabled = true;
  }

  return props;
}

export interface TextProps {
  text: string;
  fontSize: number;
  fontFamily: string;
  fontStyle: string;
  align: 'left' | 'center' | 'right';
  lineHeight: number;
  letterSpacing: number;
  fill: string;
  verticalAlign: 'top' | 'middle' | 'bottom';
  wrap: 'word' | 'char' | 'none';
  padding: number;
  listening: boolean;
}

export function textProps(element: CanvasElement, padding = 0): TextProps {
  const style = element.textStyle;
  return {
    text: element.textContent ?? '',
    fontSize: style?.fontSize ?? 16,
    fontFamily: style?.fontFamily ?? 'Roboto, system-ui, sans-serif',
    fontStyle: (style?.fontWeight ?? 400) >= 600 ? 'bold' : 'normal',
    align: style?.align ?? 'left',
    lineHeight: style?.lineHeight ?? 1.3,
    letterSpacing: style?.letterSpacing ?? 0,
    fill: style?.color ?? '#1D1B20',
    verticalAlign: 'middle',
    wrap: 'word',
    padding,
    listening: false,
  };
}

export interface ImageCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function imageCropProps(
  image: HTMLImageElement,
  width: number,
  height: number,
  fit: CanvasElement['imageFit'],
): { crop: ImageCrop | undefined; width: number; height: number } {
  const naturalWidth = image.naturalWidth || image.width;
  const naturalHeight = image.naturalHeight || image.height;
  if (!naturalWidth || !naturalHeight || fit === 'fill') {
    return { crop: undefined, width, height };
  }
  const scale =
    fit === 'cover'
      ? Math.max(width / naturalWidth, height / naturalHeight)
      : Math.min(width / naturalWidth, height / naturalHeight);
  const cropWidth = width / scale;
  const cropHeight = height / scale;
  return {
    crop: {
      x: (naturalWidth - cropWidth) / 2,
      y: (naturalHeight - cropHeight) / 2,
      width: cropWidth,
      height: cropHeight,
    },
    width,
    height,
  };
}

export function softShadow(): ShapeProps {
  return {
    shadowColor: withAlpha('#1D1B20', 0.08),
    shadowBlur: 12,
    shadowOffsetX: 0,
    shadowOffsetY: 4,
    shadowEnabled: true,
  };
}

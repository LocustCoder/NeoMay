/**
 * Модели холста NeoMay.
 * Формат сериализуется в БД (Room) и через мост AndroidBridge.
 * Любое изменение формата требует новой версии схемы.
 */

export const SCHEMA_VERSION = 1;

export type WorkspaceType = 'infinite' | 'frame';

export type ElementType =
  | 'frame'
  | 'rect'
  | 'text'
  | 'image'
  | 'button'
  | 'card'
  | 'input'
  | 'icon'
  | 'group';

export type FillType = 'solid' | 'gradient' | 'none';

export type ImageFit = 'cover' | 'contain' | 'fill';

export type TextAlign = 'left' | 'center' | 'right';

export interface GradientStop {
  offset: number;
  color: string;
}

export type GradientType = 'linear' | 'radial';

export interface GradientSpec {
  type: GradientType;
  /** Угол линейного градиента в градусах (0 — слева направо). */
  angle: number;
  stops: GradientStop[];
  /** Центр радиального градиента, доли 0..1. */
  cx?: number;
  cy?: number;
  /** Радиус радиального градиента, доля 0..1. */
  radius?: number;
}

/** Порядок: top-left, top-right, bottom-right, bottom-left. */
export type CornerRadii = [number, number, number, number];

export interface ShadowSpec {
  offsetX: number;
  offsetY: number;
  blur: number;
  color: string;
  enabled: boolean;
}

export interface TextStyle {
  fontSize: number;
  fontFamily: string;
  fontWeight: number;
  align: TextAlign;
  lineHeight: number;
  letterSpacing: number;
  color: string;
}

export interface ElementProps {
  label?: string;
  iconName?: string;
  placeholder?: string;
  variant?: string;
  [key: string]: string | number | boolean | undefined;
}

export interface CanvasElement {
  id: string;
  canvasId: string;
  parentId: string | null;
  type: ElementType;
  name: string;
  /** Z-порядок внутри холста. */
  orderIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Градусы. */
  rotation: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
  cornerRadius: number;
  cornerRadii: CornerRadii | null;
  fillType: FillType;
  fillColor: string;
  fillGradient: GradientSpec | null;
  strokeColor: string | null;
  strokeWidth: number;
  shadow: ShadowSpec | null;
  textContent: string | null;
  textStyle: TextStyle | null;
  imageAssetId: string | null;
  imageUrl: string | null;
  imageFit: ImageFit;
  componentKey: string | null;
  props: ElementProps;
  locked: boolean;
  visible: boolean;
}

export interface CanvasBackground {
  type: FillType;
  color: string;
  gradient: GradientSpec | null;
  assetId: string | null;
}

export interface Viewport {
  x: number;
  y: number;
  scale: number;
}

export interface CanvasDoc {
  id: string;
  name: string;
  orderIndex: number;
  workspaceType: WorkspaceType;
  /** null для бесконечного холста. */
  width: number | null;
  height: number | null;
  background: CanvasBackground;
  viewport: Viewport;
  elements: CanvasElement[];
}

export interface ProjectMeta {
  id: string;
  name: string;
  workspaceType: WorkspaceType;
  frameWidth: number | null;
  frameHeight: number | null;
  createdAt: number;
  updatedAt: number;
  revision: number;
}

export interface ProjectDocument {
  schemaVersion: number;
  project: ProjectMeta;
  canvases: CanvasDoc[];
}

export type ElementSeed = Pick<CanvasElement, 'type' | 'name' | 'width' | 'height'> &
  Partial<
    Omit<
      CanvasElement,
      'id' | 'canvasId' | 'orderIndex' | 'type' | 'name' | 'width' | 'height'
    >
  > & { orderIndex?: number };

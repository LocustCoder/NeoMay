import type { GradientSpec } from '../types/canvas';
import { degToRad } from './math';

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface KonvaGradient {
  start: { x: number; y: number };
  end: { x: number; y: number };
  colorStops: Array<number | string>;
}

const HEX_SHORT = /^#?([0-9a-f]{3})$/i;
const HEX_LONG = /^#?([0-9a-f]{6})$/i;
const HEX_ALPHA = /^#?([0-9a-f]{8})$/i;

/** Принимает `abc`, `#aabbcc`, `#aabbccdd`. Возвращает `#RRGGBB` или null. */
export function normalizeHex(input: string): string | null {
  const value = input.trim();
  const short = HEX_SHORT.exec(value);
  if (short) {
    const [r, g, b] = short[1].split('');
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const long = HEX_LONG.exec(value);
  if (long) return `#${long[1]}`.toUpperCase();
  const alpha = HEX_ALPHA.exec(value);
  if (alpha) return `#${alpha[1].slice(0, 6)}`.toUpperCase();
  return null;
}

export function hexToRgb(hex: string): Rgb {
  const normalized = normalizeHex(hex) ?? '#000000';
  return {
    r: parseInt(normalized.slice(1, 3), 16),
    g: parseInt(normalized.slice(3, 5), 16),
    b: parseInt(normalized.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const part = (v: number) =>
    Math.round(Math.min(Math.max(v, 0), 255)).toString(16).padStart(2, '0');
  return `#${part(r)}${part(g)}${part(b)}`.toUpperCase();
}

export function withAlpha(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.min(Math.max(alpha, 0), 1)})`;
}

export function mixHex(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex({
    r: ca.r + (cb.r - ca.r) * t,
    g: ca.g + (cb.g - ca.g) * t,
    b: ca.b + (cb.b - ca.b) * t,
  });
}

/** Достаточно тёмный/светлый цвет для текста на подложке. */
export function readableOn(hex: string): string {
  const { r, g, b } = hexToRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6 ? '#1D1B20' : '#FFFFFF';
}

/** Пресеты Material 3 (спокойная палитра). */
export const M3_SWATCHES: string[] = [
  '#6750A4',
  '#7D5260',
  '#625B71',
  '#B3261E',
  '#8C4A60',
  '#386A20',
  '#0061A4',
  '#006A6A',
  '#4A4458',
  '#1D1B20',
  '#49454F',
  '#79747E',
  '#CAC4D0',
  '#E7E0EC',
  '#F3EDF7',
  '#FFFBFE',
  '#EADDFF',
  '#FFD8E4',
  '#E8DEF8',
  '#D0E4FF',
];

export const M3_SURFACES: string[] = [
  '#FFFBFE',
  '#F7F2FA',
  '#F3EDF7',
  '#ECE6F0',
  '#E6E0E9',
  '#1D1B20',
  '#211F26',
  '#2B2930',
  '#36343B',
];

export function stopsToKonva(spec: GradientSpec): Array<number | string> {
  const stops = [...spec.stops].sort((a, b) => a.offset - b.offset);
  const flat: Array<number | string> = [];
  for (const stop of stops) {
    flat.push(Math.min(Math.max(stop.offset, 0), 1), normalizeHex(stop.color) ?? '#000000');
  }
  if (flat.length === 0) flat.push(0, '#FFFFFF', 1, '#FFFFFF');
  if (flat.length === 2) flat.push(1, flat[1]);
  return flat;
}

/** Точки линейного градиента для Konva внутри прямоугольника w×h. */
export function linearGradientPoints(
  angleDeg: number,
  width: number,
  height: number,
): { start: { x: number; y: number }; end: { x: number; y: number } } {
  const rad = degToRad(angleDeg);
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const length = Math.abs(width * dx) + Math.abs(height * dy);
  const cx = width / 2;
  const cy = height / 2;
  return {
    start: { x: cx - (dx * length) / 2, y: cy - (dy * length) / 2 },
    end: { x: cx + (dx * length) / 2, y: cy + (dy * length) / 2 },
  };
}

export function gradientToKonva(
  spec: GradientSpec,
  width: number,
  height: number,
): KonvaGradient {
  if (spec.type === 'radial') {
    const cx = (spec.cx ?? 0.5) * width;
    const cy = (spec.cy ?? 0.5) * height;
    const radius = (spec.radius ?? 0.6) * Math.max(width, height);
    return {
      start: { x: cx, y: cy },
      end: { x: cx + radius, y: cy + radius },
      colorStops: stopsToKonva(spec),
    };
  }
  const points = linearGradientPoints(spec.angle, width, height);
  return { ...points, colorStops: stopsToKonva(spec) };
}

/** CSS-строка градиента для превью в UI. */
export function gradientToCss(spec: GradientSpec): string {
  const stops = [...spec.stops]
    .sort((a, b) => a.offset - b.offset)
    .map((s) => `${normalizeHex(s.color) ?? '#000000'} ${Math.round(s.offset * 100)}%`)
    .join(', ');
  if (spec.type === 'radial') return `radial-gradient(circle at 50% 50%, ${stops})`;
  return `linear-gradient(${spec.angle + 90}deg, ${stops})`;
}

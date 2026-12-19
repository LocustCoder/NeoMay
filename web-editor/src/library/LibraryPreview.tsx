import { ICON_PATHS } from '../canvas/icons';
import type { LibraryItem } from '../types/library';
import { gradientToCss, normalizeHex } from '../utils/color';

const PREVIEW_WIDTH = 150;
const PREVIEW_HEIGHT = 72;

export function LibraryPreview({ item }: { item: LibraryItem }) {
  const seed = item.build();
  const scale = Math.min(1, PREVIEW_WIDTH / item.width, PREVIEW_HEIGHT / item.height);

  if (seed.type === 'icon') {
    const iconName = typeof seed.props?.iconName === 'string' ? seed.props.iconName : 'star';
    const size = Math.min(item.width, item.height) * Math.max(scale, 0.9);
    return (
      <div className="library-card__preview">
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke={seed.fillColor ?? '#6750A4'}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d={ICON_PATHS[iconName] ?? ICON_PATHS.star} />
        </svg>
      </div>
    );
  }

  const fill =
    seed.fillType === 'gradient' && seed.fillGradient
      ? gradientToCss(seed.fillGradient)
      : seed.fillType === 'none'
        ? 'transparent'
        : normalizeHex(seed.fillColor ?? '#EADDFF') ?? '#EADDFF';

  const radius = Math.min(seed.cornerRadius ?? 0, item.height / 2);
  const style = seed.textStyle;
  const textColor = style?.color ?? '#1D1B20';
  const isText = seed.type === 'text';
  const padding = seed.type === 'card' ? 14 : seed.type === 'input' ? 14 : 8;

  return (
    <div className="library-card__preview">
      <div
        style={{
          width: item.width,
          height: item.height,
          transform: `scale(${scale})`,
          transformOrigin: 'center',
          borderRadius: radius,
          background: isText ? 'transparent' : fill,
          border:
            seed.strokeColor && (seed.strokeWidth ?? 0) > 0
              ? `${Math.max(seed.strokeWidth ?? 1, 1)}px solid ${seed.strokeColor}`
              : 'none',
          boxShadow: seed.shadow?.enabled
            ? `0 ${seed.shadow.offsetY}px ${seed.shadow.blur}px ${seed.shadow.color}`
            : 'none',
          display: 'flex',
          alignItems:
            seed.type === 'card' ? 'flex-start' : seed.type === 'text' ? 'center' : 'center',
          justifyContent:
            seed.type === 'input' || seed.type === 'text' ? 'flex-start' : 'center',
          padding: isText ? 0 : padding,
          overflow: 'hidden',
          color: textColor,
          fontSize: style?.fontSize ?? 15,
          fontWeight: style?.fontWeight ?? 500,
          fontFamily: style?.fontFamily ?? 'Roboto, system-ui, sans-serif',
          lineHeight: style?.lineHeight ?? 1.3,
          textAlign: style?.align ?? 'left',
          letterSpacing: style?.letterSpacing ?? 0,
          whiteSpace: 'pre-wrap',
          boxSizing: 'border-box',
        }}
      >
        {seed.type === 'image'
          ? 'Изображение'
          : (seed.textContent ?? seed.props?.placeholder ?? '')}
      </div>
    </div>
  );
}

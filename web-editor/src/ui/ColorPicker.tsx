import { useEffect, useState } from 'react';
import { M3_SWATCHES, normalizeHex } from '../utils/color';

interface ColorPickerProps {
  value: string;
  onChange: (hex: string) => void;
  palette?: string[];
}

export function ColorPicker({ value, onChange, palette = M3_SWATCHES }: ColorPickerProps) {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  const commit = (raw: string) => {
    const normalized = normalizeHex(raw);
    if (normalized) onChange(normalized);
    else setDraft(value);
  };

  return (
    <div className="section">
      <span className="section__title">Цвет</span>
      <div className="hex-row">
        <div className="hex-preview" style={{ background: value }} aria-hidden />
        <label className="field" style={{ flex: 1 }}>
          <span className="field__label">HEX</span>
          <input
            className="field__input"
            value={draft}
            spellCheck={false}
            autoCapitalize="characters"
            onChange={(event) => setDraft(event.target.value)}
            onBlur={(event) => commit(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commit(event.currentTarget.value);
            }}
          />
        </label>
        <label className="hex-preview" style={{ background: value, position: 'relative' }}>
          <input
            type="color"
            value={value}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
            style={{ opacity: 0, width: '100%', height: '100%', border: 'none' }}
            aria-label="Выбрать цвет"
          />
        </label>
      </div>
      <div className="swatches">
        {palette.map((color) => (
          <button
            key={color}
            type="button"
            className={`swatch${color.toUpperCase() === value.toUpperCase() ? ' swatch--active' : ''}`}
            style={{ background: color }}
            aria-label={color}
            onClick={() => onChange(color)}
          />
        ))}
      </div>
    </div>
  );
}

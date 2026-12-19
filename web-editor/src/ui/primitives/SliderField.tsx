interface SliderFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display?: string;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
}

export function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  display,
  onChange,
  onCommit,
}: SliderFieldProps) {
  return (
    <label className="slider-row">
      <span className="slider-row__label">{label}</span>
      <input
        className="slider-row__input"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => {
          const next = Number(event.target.value);
          if (Number.isFinite(next)) onChange(next);
        }}
        onPointerUp={() => onCommit?.(value)}
        onKeyUp={() => onCommit?.(value)}
      />
      <span className="slider-row__value">{display ?? Math.round(value)}</span>
    </label>
  );
}

import { Plus, Trash2 } from 'lucide-react';
import type { GradientSpec } from '../types/canvas';
import { gradientToCss, normalizeHex } from '../utils/color';
import { SliderField } from './primitives/SliderField';

interface GradientEditorProps {
  value: GradientSpec;
  onChange: (gradient: GradientSpec) => void;
}

export function GradientEditor({ value, onChange }: GradientEditorProps) {
  const updateStop = (index: number, patch: Partial<{ color: string; offset: number }>) => {
    const stops = value.stops.map((stop, i) => (i === index ? { ...stop, ...patch } : stop));
    onChange({ ...value, stops });
  };

  const addStop = () => {
    if (value.stops.length >= 5) return;
    const stops = [...value.stops];
    const last = stops[stops.length - 1];
    stops.push({ offset: Math.min(1, (last?.offset ?? 0.5) + 0.1), color: '#CAC4D0' });
    onChange({ ...value, stops });
  };

  const removeStop = (index: number) => {
    if (value.stops.length <= 2) return;
    onChange({ ...value, stops: value.stops.filter((_, i) => i !== index) });
  };

  return (
    <>
      <div className="segmented" role="group" aria-label="Тип градиента">
        <button
          type="button"
          className={`segmented__option${value.type === 'linear' ? ' segmented__option--active' : ''}`}
          onClick={() => onChange({ ...value, type: 'linear' })}
        >
          Линейный
        </button>
        <button
          type="button"
          className={`segmented__option${value.type === 'radial' ? ' segmented__option--active' : ''}`}
          onClick={() => onChange({ ...value, type: 'radial' })}
        >
          Радиальный
        </button>
      </div>

      <div className="gradient-preview" style={{ background: gradientToCss(value) }} />

      {value.type === 'linear' ? (
        <SliderField
          label="Угол"
          value={value.angle}
          min={0}
          max={360}
          display={`${Math.round(value.angle)}°`}
          onChange={(angle) => onChange({ ...value, angle })}
        />
      ) : null}

      <div className="gradient-stops">
        {value.stops.map((stop, index) => (
          <div className="gradient-stop" key={`${index}-${stop.offset}`}>
            <label className="gradient-stop__color">
              <input
                type="color"
                value={normalizeHex(stop.color) ?? '#000000'}
                onChange={(event) => updateStop(index, { color: event.target.value.toUpperCase() })}
                aria-label={`Цвет точки ${index + 1}`}
              />
            </label>
            <div className="gradient-stop__offset">
              <SliderField
                label={`Точка ${index + 1}`}
                value={stop.offset * 100}
                min={0}
                max={100}
                display={`${Math.round(stop.offset * 100)}%`}
                onChange={(percent) => updateStop(index, { offset: percent / 100 })}
              />
            </div>
            <button
              type="button"
              className="icon-button"
              onClick={() => removeStop(index)}
              disabled={value.stops.length <= 2}
              aria-label="Удалить точку"
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="button button--tonal button--block"
        onClick={addStop}
        disabled={value.stops.length >= 5}
      >
        <Plus size={18} />
        Добавить цвет
      </button>
    </>
  );
}

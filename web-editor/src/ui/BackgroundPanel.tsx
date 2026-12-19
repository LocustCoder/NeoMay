import { useEditor } from '../state/EditorProvider';
import type { CanvasBackground, GradientSpec } from '../types/canvas';
import { mixHex } from '../utils/color';
import { ColorPicker } from './ColorPicker';
import { GradientEditor } from './GradientEditor';
import { Sheet } from './primitives/Sheet';

function defaultGradient(color: string): GradientSpec {
  return {
    type: 'linear',
    angle: 135,
    stops: [
      { offset: 0, color },
      { offset: 1, color: mixHex(color, '#6750A4', 0.45) },
    ],
  };
}

export function BackgroundPanel() {
  const { state, dispatch, canvas, selected } = useEditor();
  const open = state.ui.backgroundOpen;

  const frame =
    selected.length === 1 && selected[0].type === 'frame' ? selected[0] : null;

  const current: CanvasBackground = frame
    ? {
        type: frame.fillType,
        color: frame.fillColor,
        gradient: frame.fillGradient,
        assetId: null,
      }
    : canvas?.background ?? {
        type: 'solid',
        color: '#FFFBFE',
        gradient: null,
        assetId: null,
      };

  const mode = current.type === 'gradient' ? 'gradient' : 'solid';

  const apply = (next: CanvasBackground) => {
    if (frame) {
      dispatch({
        type: 'updateElements',
        updates: [
          {
            id: frame.id,
            patch: {
              fillType: next.type,
              fillColor: next.color,
              fillGradient: next.gradient,
            },
          },
        ],
      });
      return;
    }
    dispatch({ type: 'setCanvasBackground', background: next });
  };

  const setMode = (nextMode: 'solid' | 'gradient') => {
    if (nextMode === 'solid') {
      apply({ ...current, type: 'solid', gradient: current.gradient });
      return;
    }
    apply({
      ...current,
      type: 'gradient',
      gradient: current.gradient ?? defaultGradient(current.color),
    });
  };

  return (
    <Sheet
      open={open}
      onClose={() => dispatch({ type: 'ui', patch: { backgroundOpen: false } })}
      title={frame ? 'Фон фрейма' : 'Фон холста'}
      heightVh={68}
    >
      <div className="segmented" role="group" aria-label="Режим фона">
        <button
          type="button"
          className={`segmented__option${mode === 'solid' ? ' segmented__option--active' : ''}`}
          onClick={() => setMode('solid')}
        >
          Сплошной
        </button>
        <button
          type="button"
          className={`segmented__option${mode === 'gradient' ? ' segmented__option--active' : ''}`}
          onClick={() => setMode('gradient')}
        >
          Градиент
        </button>
      </div>

      {mode === 'solid' ? (
        <ColorPicker
          value={current.color}
          onChange={(color) => apply({ ...current, type: 'solid', color })}
        />
      ) : (
        <div className="section">
          <GradientEditor
            value={current.gradient ?? defaultGradient(current.color)}
            onChange={(gradient) => apply({ ...current, type: 'gradient', gradient })}
          />
        </div>
      )}
    </Sheet>
  );
}

import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Copy,
  ChevronsDown,
  ChevronsUp,
  Trash2,
} from 'lucide-react';
import { useEditor } from '../state/EditorProvider';
import type { CanvasElement, ElementType } from '../types/canvas';
import { NumberField } from './primitives/NumberField';
import { SliderField } from './primitives/SliderField';

const TYPE_LABEL: Record<ElementType, string> = {
  frame: 'Фрейм',
  rect: 'Прямоугольник',
  text: 'Текст',
  image: 'Изображение',
  button: 'Кнопка',
  card: 'Карточка',
  input: 'Поле ввода',
  icon: 'Иконка',
  group: 'Группа',
};

export function InspectorPanel() {
  const { selected, updateSelected, dispatch } = useEditor();
  const [expanded, setExpanded] = useState(false);

  if (selected.length === 0) return null;

  const element: CanvasElement = selected[0];
  const multiple = selected.length > 1;
  const radiusMax = Math.max(1, Math.floor(Math.min(element.width, element.height) / 2));
  const radius = Number.isFinite(element.cornerRadius)
    ? Math.min(Math.max(element.cornerRadius, 0), radiusMax)
    : 0;
  const hasText = ['text', 'button', 'card', 'input'].includes(element.type);

  const patch = (values: Partial<CanvasElement>, transient = false) =>
    updateSelected(values, transient);

  return (
    <section className="inspector" aria-label="Свойства элемента">
      <div className="inspector__head">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="inspector__title">
            {multiple ? `Выбрано: ${selected.length}` : element.name}
          </div>
          <div className="inspector__type">
            {multiple ? 'Несколько элементов' : TYPE_LABEL[element.type]}
          </div>
        </div>

        <button
          type="button"
          className="icon-button"
          aria-label="Дублировать"
          onClick={() => dispatch({ type: 'duplicateElements' })}
        >
          <Copy size={19} />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="На передний план"
          onClick={() => dispatch({ type: 'reorder', direction: 'front' })}
        >
          <ChevronsUp size={19} />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-label="На задний план"
          onClick={() => dispatch({ type: 'reorder', direction: 'back' })}
        >
          <ChevronsDown size={19} />
        </button>
        <button
          type="button"
          className="icon-button icon-button--danger"
          aria-label="Удалить"
          onClick={() => dispatch({ type: 'deleteElements', ids: selected.map((el) => el.id) })}
        >
          <Trash2 size={19} />
        </button>
      </div>

      {!multiple ? (
        <>
          <SliderField
            label="Скругление"
            value={radius}
            min={0}
            max={radiusMax}
            display={`${Math.round(radius)} px`}
            onChange={(value) => patch({ cornerRadius: value }, true)}
            onCommit={(value) => patch({ cornerRadius: value })}
          />

          <div className="inspector__head" style={{ minHeight: 0 }}>
            <button
              type="button"
              className="button button--text"
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              {expanded ? 'Свернуть свойства' : 'Все свойства'}
            </button>
            <button
              type="button"
              className="button button--text"
              onClick={() => dispatch({ type: 'select', ids: [] })}
            >
              Готово
            </button>
          </div>

          {expanded ? (
            <>
              <div className="field-row">
                <NumberField label="X" value={element.x} onChange={(x) => patch({ x })} />
                <NumberField label="Y" value={element.y} onChange={(y) => patch({ y })} />
                <NumberField
                  label="Ш"
                  value={element.width}
                  min={8}
                  onChange={(width) => patch({ width })}
                />
                <NumberField
                  label="В"
                  value={element.height}
                  min={8}
                  onChange={(height) => patch({ height })}
                />
              </div>

              <div className="field-row">
                <NumberField
                  label="Поворот"
                  value={element.rotation}
                  min={-360}
                  max={360}
                  suffix="°"
                  onChange={(rotation) => patch({ rotation })}
                />
                <NumberField
                  label="Прозрачность"
                  value={Math.round(element.opacity * 100)}
                  min={0}
                  max={100}
                  suffix="%"
                  onChange={(opacity) => patch({ opacity: opacity / 100 })}
                />
              </div>

              {hasText ? (
                <label className="field">
                  <span className="field__label">Текст</span>
                  <input
                    className="field__input"
                    value={element.textContent ?? ''}
                    onChange={(event) => patch({ textContent: event.target.value }, true)}
                    onBlur={(event) => patch({ textContent: event.target.value })}
                  />
                </label>
              ) : null}
            </>
          ) : null}
        </>
      ) : (
        <div className="field-row">
          <button
            type="button"
            className="button button--tonal"
            style={{ flex: 1 }}
            onClick={() => dispatch({ type: 'select', ids: [] })}
          >
            Снять выделение
          </button>
        </div>
      )}
    </section>
  );
}

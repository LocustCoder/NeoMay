import { ChevronLeft, Download } from 'lucide-react';
import { useEditor } from '../state/EditorProvider';
import { requestExit } from '../bridge/bridge';

const SAVE_LABEL: Record<string, string> = {
  idle: 'Готово',
  saving: 'Сохранение…',
  saved: 'Сохранено',
  error: 'Ошибка сохранения',
};

export function TopBar() {
  const { state, dispatch, canvas, flushSave } = useEditor();
  const project = state.document?.project;
  const saveState = state.ui.saveState;

  return (
    <header className="topbar">
      <button
        type="button"
        className="topbar__icon"
        aria-label="Вернуться в меню"
        onClick={() => {
          flushSave();
          requestExit();
        }}
      >
        <ChevronLeft size={24} />
      </button>

      <div className="topbar__title">
        <span className="topbar__name">{project?.name ?? 'NeoMay'}</span>
        <span className="topbar__meta">
          <span className={`save-state save-state--${saveState}`}>
            <span className="save-state__dot" />
            {SAVE_LABEL[saveState] ?? ''}
          </span>
          <span aria-hidden>·</span>
          <span>
            {canvas?.workspaceType === 'frame' && canvas.width && canvas.height
              ? `${canvas.width}×${canvas.height}`
              : 'Бесконечный холст'}
          </span>
        </span>
      </div>

      <button
        type="button"
        className="topbar__export"
        onClick={() => dispatch({ type: 'ui', patch: { exportOpen: true } })}
      >
        <Download size={18} />
        Вывод
      </button>
    </header>
  );
}

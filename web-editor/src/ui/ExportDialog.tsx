import { useEffect, useState } from 'react';
import { useEditor } from '../state/EditorProvider';
import type { ExportFormat } from '../types/bridge';

export function ExportDialog() {
  const { state, dispatch, exportCurrent, canvas } = useEditor();
  const open = state.ui.exportOpen;
  const projectName = state.document?.project.name ?? 'NeoMay';

  const [format, setFormat] = useState<ExportFormat>('png');
  const [fileName, setFileName] = useState(projectName);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setFileName(projectName);
      setBusy(false);
    }
  }, [open, projectName]);

  if (!open) return null;

  const close = () => {
    if (busy) return;
    dispatch({ type: 'ui', patch: { exportOpen: false } });
  };

  const handleExport = async () => {
    setBusy(true);
    const ok = await exportCurrent(format, fileName.trim() || projectName);
    setBusy(false);
    if (ok) dispatch({ type: 'ui', patch: { exportOpen: false } });
  };

  const sizeLabel =
    canvas?.workspaceType === 'frame' && canvas.width && canvas.height
      ? `${canvas.width} × ${canvas.height} px`
      : 'По границам содержимого';

  return (
    <div className="dialog-backdrop" onClick={close} role="presentation">
      <div
        className="dialog"
        role="dialog"
        aria-modal
        aria-label="Экспорт"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="dialog__title">Вывод</h2>

        <div className="segmented" role="group" aria-label="Формат файла">
          <button
            type="button"
            className={`segmented__option${format === 'png' ? ' segmented__option--active' : ''}`}
            onClick={() => setFormat('png')}
          >
            PNG
          </button>
          <button
            type="button"
            className={`segmented__option${format === 'jpeg' ? ' segmented__option--active' : ''}`}
            onClick={() => setFormat('jpeg')}
          >
            JPEG
          </button>
        </div>

        <label className="field">
          <span className="field__label">Имя файла</span>
          <input
            className="field__input"
            value={fileName}
            onChange={(event) => setFileName(event.target.value)}
            placeholder={projectName}
            autoFocus
          />
        </label>

        <div className="topbar__meta" style={{ fontSize: 12 }}>
          {sizeLabel} · {format === 'png' ? 'без потерь' : 'качество 92%'} · Pictures/NeoMay
        </div>

        <div className="dialog__actions">
          <button type="button" className="button button--text" onClick={close} disabled={busy}>
            Отмена
          </button>
          <button
            type="button"
            className="button button--filled"
            onClick={() => {
              void handleExport();
            }}
            disabled={busy}
          >
            {busy ? 'Сохранение…' : 'Сохранить'}
          </button>
        </div>
      </div>
    </div>
  );
}

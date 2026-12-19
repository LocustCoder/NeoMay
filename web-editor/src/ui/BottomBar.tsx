import { ImagePlus, LayoutGrid, Palette } from 'lucide-react';
import { useEditor } from '../state/EditorProvider';

export function BottomBar() {
  const { dispatch, insertImage } = useEditor();

  return (
    <nav className="bottombar" aria-label="Инструменты редактора">
      <button
        type="button"
        className="bottombar__button"
        onClick={() => {
          void insertImage();
        }}
      >
        <ImagePlus size={22} />
        <span>Импорт</span>
      </button>

      <button
        type="button"
        className="bottombar__button bottombar__button--accent"
        onClick={() => dispatch({ type: 'ui', patch: { libraryOpen: true } })}
      >
        <LayoutGrid size={22} />
        <span>Библиотека</span>
      </button>

      <button
        type="button"
        className="bottombar__button"
        onClick={() => dispatch({ type: 'ui', patch: { backgroundOpen: true } })}
      >
        <Palette size={22} />
        <span>Фон</span>
      </button>
    </nav>
  );
}

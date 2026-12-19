import { Search, X } from 'lucide-react';
import { useEditor } from '../state/EditorProvider';
import { LIBRARY_CATEGORIES, LIBRARY_STYLES, filterLibrary } from '../library/catalog';
import { LibraryPreview } from '../library/LibraryPreview';
import { Sheet } from './primitives/Sheet';
import { Chip } from './primitives/Chip';
import type { LibraryCategory, LibraryStyle } from '../types/library';

export function LibrarySheet() {
  const { state, dispatch, addLibraryItem } = useEditor();
  const { libraryOpen, libraryQuery, libraryCategory, libraryStyle } = state.ui;
  const items = filterLibrary(libraryQuery, libraryCategory, libraryStyle);

  return (
    <Sheet
      open={libraryOpen}
      onClose={() => dispatch({ type: 'ui', patch: { libraryOpen: false } })}
      title="Библиотека элементов"
      heightVh={75}
    >
      <label className="search">
        <Search size={20} />
        <input
          className="search__input"
          type="search"
          placeholder="Поиск элементов"
          value={libraryQuery}
          onChange={(event) =>
            dispatch({ type: 'ui', patch: { libraryQuery: event.target.value } })
          }
        />
        {libraryQuery ? (
          <button
            type="button"
            className="search__clear"
            aria-label="Очистить поиск"
            onClick={() => dispatch({ type: 'ui', patch: { libraryQuery: '' } })}
          >
            <X size={18} />
          </button>
        ) : null}
      </label>

      <div className="chips" role="group" aria-label="Категории">
        {LIBRARY_CATEGORIES.map((category) => (
          <Chip
            key={category.id}
            label={category.label}
            active={libraryCategory === category.id}
            onClick={() =>
              dispatch({
                type: 'ui',
                patch: { libraryCategory: category.id as LibraryCategory | 'all' },
              })
            }
          />
        ))}
      </div>

      <div className="chips" role="group" aria-label="Стили">
        {LIBRARY_STYLES.map((style) => (
          <Chip
            key={style.id}
            label={style.label}
            active={libraryStyle === style.id}
            onClick={() =>
              dispatch({
                type: 'ui',
                patch: { libraryStyle: style.id as LibraryStyle | 'all' },
              })
            }
          />
        ))}
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          Ничего не найдено.
          <br />
          Попробуйте другой запрос или категорию.
        </div>
      ) : (
        <div className="library-grid">
          {items.map((item) => (
            <button
              type="button"
              key={item.id}
              className="library-card"
              onClick={() => addLibraryItem(item)}
            >
              <LibraryPreview item={item} />
              <span className="library-card__name">{item.name}</span>
              <span className="library-card__meta">
                {item.width}×{item.height}
              </span>
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';
import type { CanvasDoc, CanvasElement, ProjectDocument } from '../types/canvas';
import type { ExportFormat } from '../types/bridge';
import type { LibraryItem } from '../types/library';
import {
  editorReducer,
  initialEditorState,
  sortedElements,
  type EditorAction,
  type EditorState,
} from './editorReducer';
import { editorConfig } from '../bridge/config';
import {
  exportCanvas,
  haptic,
  isNative,
  loadProject,
  logError,
  pickImage,
  requestExit,
  saveProject,
  saveThumbnail as saveThumbnailNative,
} from '../bridge/bridge';
import { subscribeHost } from '../bridge/host';
import { createElement } from './elementFactory';
import { instantiateLibraryItem } from '../library/factory';
import { debounce } from '../utils/throttle';
import { renderDocumentToDataUrl } from '../canvas/export/renderToImage';
import { contentBounds } from '../canvas/viewport';
import { newId } from '../utils/id';

interface StageSize {
  width: number;
  height: number;
}

interface EditorContextValue {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
  canvas: CanvasDoc | null;
  elements: CanvasElement[];
  selected: CanvasElement[];
  stageSize: StageSize;
  setStageSize: (size: StageSize) => void;
  addLibraryItem: (item: LibraryItem) => void;
  insertImage: () => Promise<void>;
  updateSelected: (patch: Partial<CanvasElement>, transient?: boolean) => void;
  exportCurrent: (format: ExportFormat, fileName: string) => Promise<boolean>;
  setHint: (hint: string | null) => void;
  flushSave: () => void;
}

const EditorContext = createContext<EditorContextValue | null>(null);

export function useEditor(): EditorContextValue {
  const context = useContext(EditorContext);
  if (!context) throw new Error('useEditor должен вызываться внутри EditorProvider');
  return context;
}

export function EditorProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(editorReducer, initialEditorState);
  const [stageSize, setStageSize] = useState<StageSize>({ width: 0, height: 0 });
  const documentRef = useRef<ProjectDocument | null>(null);
  const thumbnailRef = useRef<() => void>(() => {});

  documentRef.current = state.document;

  const save = useMemo(
    () =>
      debounce((document: ProjectDocument) => {
        const result = saveProject(document);
        if (result) {
          dispatch({ type: 'markSaved', revision: result.revision });
        } else {
          dispatch({ type: 'ui', patch: { saveState: 'error' } });
        }
      }, 1200),
    [],
  );

  useEffect(() => {
    let cancelled = false;
    loadProject(editorConfig.projectId)
      .then((document) => {
        if (cancelled) return;
        if (document) {
          dispatch({ type: 'loadDocument', document });
        } else {
          dispatch({ type: 'ui', patch: { hint: 'Не удалось загрузить проект' } });
        }
      })
      .catch((error) => {
        logError('loadProject failed', error);
        if (!cancelled) dispatch({ type: 'ui', patch: { hint: 'Ошибка загрузки проекта' } });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!state.document || !state.dirty) return;
    dispatch({ type: 'ui', patch: { saveState: 'saving' } });
    save(state.document);
  }, [state.document, state.dirty, save]);

  const flushSave = useCallback(() => {
    const document = documentRef.current;
    if (document) saveProject(document);
    void thumbnailRef.current();
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeHost((event) => {
      if (event.type === 'hostPause') {
        save.flush();
        void thumbnailRef.current();
      }
      if (event.type === 'hostBack') {
        save.flush();
        requestExit();
      }
    });
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') save.flush();
    };
    window.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushSave);
    return () => {
      unsubscribe();
      window.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushSave);
    };
  }, [save, flushSave]);

  const canvas = useMemo<CanvasDoc | null>(() => {
    if (!state.document || !state.activeCanvasId) return null;
    return state.document.canvases.find((item) => item.id === state.activeCanvasId) ?? null;
  }, [state.document, state.activeCanvasId]);

  const elements = useMemo(() => sortedElements(canvas), [canvas]);

  const selected = useMemo(
    () => elements.filter((element) => state.selectedIds.includes(element.id)),
    [elements, state.selectedIds],
  );

  const refreshThumbnail = useCallback(async () => {
    if (!state.document || !canvas) return;
    try {
      const bounds = contentBounds(canvas);
      const longest = Math.max(bounds.width, bounds.height, 1);
      const pixelRatio = Math.max(0.06, Math.min(1, 480 / longest));
      const dataUrl = await renderDocumentToDataUrl(state.document, canvas, 'jpeg', pixelRatio);
      saveThumbnailNative(dataUrl);
    } catch (error) {
      logError('thumbnail failed', error);
    }
  }, [state.document, canvas]);

  thumbnailRef.current = () => {
    void refreshThumbnail();
  };

  const setHint = useCallback((hint: string | null) => {
    dispatch({ type: 'ui', patch: { hint } });
  }, []);

  useEffect(() => {
    if (!state.ui.hint) return;
    const timer = window.setTimeout(() => dispatch({ type: 'ui', patch: { hint: null } }), 2600);
    return () => window.clearTimeout(timer);
  }, [state.ui.hint]);

  const viewportCenter = useCallback((): { x: number; y: number } => {
    if (!canvas) return { x: 0, y: 0 };
    const { viewport } = canvas;
    if (stageSize.width === 0) {
      return {
        x: (canvas.width ?? 360) / 2,
        y: (canvas.height ?? 800) / 2,
      };
    }
    return {
      x: (stageSize.width / 2 - viewport.x) / viewport.scale,
      y: (stageSize.height / 2 - viewport.y) / viewport.scale,
    };
  }, [canvas, stageSize]);

  const addLibraryItem = useCallback(
    (item: LibraryItem) => {
      if (!canvas) return;
      const center = viewportCenter();
      const element = instantiateLibraryItem(
        item,
        canvas.id,
        center,
        canvas.elements.reduce((max, el) => Math.max(max, el.orderIndex), 0) + 1,
      );
      dispatch({ type: 'addElement', element });
      dispatch({ type: 'ui', patch: { libraryOpen: false } });
      haptic('success');
      setHint(`Добавлено: ${item.name}`);
    },
    [canvas, viewportCenter, setHint],
  );

  const insertImage = useCallback(async () => {
    if (!canvas) return;
    const payload = await pickImage();
    if (payload.error || !payload.url) {
      if (payload.error?.code !== 'CANCELLED') {
        setHint(payload.error?.message ?? 'Не удалось добавить изображение');
      }
      return;
    }
    const ratio =
      payload.width && payload.height ? payload.width / payload.height : 1;
    const maxWidth = Math.min(canvas.width ?? 320, 320);
    const width = Math.round(maxWidth);
    const height = Math.round(width / ratio);
    const center = viewportCenter();
    const element = createElement(
      {
        type: 'image',
        name: 'Изображение',
        x: Math.round(center.x - width / 2),
        y: Math.round(center.y - height / 2),
        width,
        height,
        cornerRadius: 12,
        imageAssetId: payload.assetId ?? null,
        imageUrl: payload.url,
        imageFit: 'cover',
      },
      canvas.id,
      canvas.elements.reduce((max, el) => Math.max(max, el.orderIndex), 0) + 1,
    );
    dispatch({ type: 'addElement', element });
    haptic('success');
  }, [canvas, viewportCenter, setHint]);

  const updateSelected = useCallback(
    (patch: Partial<CanvasElement>, transient = false) => {
      if (state.selectedIds.length === 0) return;
      dispatch({
        type: 'updateElements',
        updates: state.selectedIds.map((id) => ({ id, patch })),
        transient,
      });
    },
    [state.selectedIds],
  );

  const exportCurrent = useCallback(
    async (format: ExportFormat, fileName: string): Promise<boolean> => {
      if (!state.document || !canvas) return false;
      try {
        const dataUrl = await renderDocumentToDataUrl(state.document, canvas, format);
        const result = await exportCanvas(dataUrl, fileName, format);
        if (result.ok) {
          setHint('Сохранено в Галерею');
          haptic('success');
          void refreshThumbnail();
          return true;
        }
        setHint(result.error?.message ?? 'Не удалось сохранить файл');
        haptic('error');
        return false;
      } catch (error) {
        logError('export failed', error);
        setHint('Ошибка экспорта');
        haptic('error');
        return false;
      }
    },
    [state.document, canvas, setHint, refreshThumbnail],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const mod = event.ctrlKey || event.metaKey;

      if (mod && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        dispatch({ type: event.shiftKey ? 'redo' : 'undo' });
        return;
      }
      if (mod && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        dispatch({ type: 'redo' });
        return;
      }
      if (mod && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        dispatch({ type: 'duplicateElements' });
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (state.selectedIds.length > 0) {
          event.preventDefault();
          dispatch({ type: 'deleteElements', ids: state.selectedIds });
        }
      }
      if (event.key === 'Escape') {
        dispatch({ type: 'select', ids: [] });
        dispatch({
          type: 'ui',
          patch: { libraryOpen: false, backgroundOpen: false, exportOpen: false },
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.selectedIds]);

  useEffect(() => {
    if (!isNative()) return;
    const id = newId('session');
    console.info('[NeoMay] editor session', id);
  }, []);

  const value = useMemo<EditorContextValue>(
    () => ({
      state,
      dispatch,
      canvas,
      elements,
      selected,
      stageSize,
      setStageSize,
      addLibraryItem,
      insertImage,
      updateSelected,
      exportCurrent,
      setHint,
      flushSave,
    }),
    [
      state,
      canvas,
      elements,
      selected,
      stageSize,
      addLibraryItem,
      insertImage,
      updateSelected,
      exportCurrent,
      setHint,
      flushSave,
    ],
  );

  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}

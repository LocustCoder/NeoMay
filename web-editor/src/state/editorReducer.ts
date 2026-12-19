import type {
  CanvasBackground,
  CanvasDoc,
  CanvasElement,
  ProjectDocument,
  Viewport,
} from '../types/canvas';
import type { LibraryCategory, LibraryStyle } from '../types/library';
import { newId } from '../utils/id';

export interface UIState {
  libraryOpen: boolean;
  libraryQuery: string;
  libraryCategory: LibraryCategory | 'all';
  libraryStyle: LibraryStyle | 'all';
  backgroundOpen: boolean;
  exportOpen: boolean;
  inspectorOpen: boolean;
  hint: string | null;
  saveState: 'idle' | 'saving' | 'saved' | 'error';
}

export interface HistoryEntry {
  canvases: CanvasDoc[];
  selectedIds: string[];
}

export interface EditorState {
  document: ProjectDocument | null;
  activeCanvasId: string | null;
  selectedIds: string[];
  ui: UIState;
  past: HistoryEntry[];
  future: HistoryEntry[];
  transient: boolean;
  dirty: boolean;
}

export type ElementUpdate = { id: string; patch: Partial<CanvasElement> };

export type EditorAction =
  | { type: 'loadDocument'; document: ProjectDocument }
  | { type: 'addElement'; element: CanvasElement; select?: boolean }
  | { type: 'updateElements'; updates: ElementUpdate[]; transient?: boolean }
  | { type: 'deleteElements'; ids: string[] }
  | { type: 'duplicateElements' }
  | { type: 'select'; ids: string[]; additive?: boolean }
  | { type: 'reorder'; direction: 'front' | 'back' | 'forward' | 'backward' }
  | { type: 'setCanvasBackground'; background: CanvasBackground }
  | { type: 'setViewport'; viewport: Viewport; transient?: boolean }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'ui'; patch: Partial<UIState> }
  | { type: 'markSaved'; revision: number };

const HISTORY_LIMIT = 50;

export const initialEditorState: EditorState = {
  document: null,
  activeCanvasId: null,
  selectedIds: [],
  ui: {
    libraryOpen: false,
    libraryQuery: '',
    libraryCategory: 'all',
    libraryStyle: 'all',
    backgroundOpen: false,
    exportOpen: false,
    inspectorOpen: false,
    hint: null,
    saveState: 'idle',
  },
  past: [],
  future: [],
  transient: false,
  dirty: false,
};

function snapshot(state: EditorState): HistoryEntry {
  return {
    canvases: state.document ? state.document.canvases : [],
    selectedIds: state.selectedIds,
  };
}

function pushHistory(state: EditorState): Pick<EditorState, 'past' | 'future'> {
  const past = [...state.past, snapshot(state)];
  return {
    past: past.length > HISTORY_LIMIT ? past.slice(past.length - HISTORY_LIMIT) : past,
    future: [],
  };
}

function withCanvases(document: ProjectDocument, canvases: CanvasDoc[]): ProjectDocument {
  return { ...document, canvases };
}

function mapCanvas(
  document: ProjectDocument,
  canvasId: string,
  mapper: (canvas: CanvasDoc) => CanvasDoc,
): ProjectDocument {
  return withCanvases(
    document,
    document.canvases.map((canvas) => (canvas.id === canvasId ? mapper(canvas) : canvas)),
  );
}

function activeCanvas(state: EditorState): CanvasDoc | null {
  if (!state.document || !state.activeCanvasId) return null;
  return state.document.canvases.find((canvas) => canvas.id === state.activeCanvasId) ?? null;
}

export function sortedElements(canvas: CanvasDoc | null): CanvasElement[] {
  if (!canvas) return [];
  return [...canvas.elements].sort((a, b) => a.orderIndex - b.orderIndex);
}

function descendants(canvas: CanvasDoc, ids: string[]): string[] {
  const result = new Set(ids);
  let changed = true;
  while (changed) {
    changed = false;
    for (const element of canvas.elements) {
      if (element.parentId && result.has(element.parentId) && !result.has(element.id)) {
        result.add(element.id);
        changed = true;
      }
    }
  }
  return [...result];
}

function nextOrderIndex(canvas: CanvasDoc): number {
  return canvas.elements.reduce((max, element) => Math.max(max, element.orderIndex), 0) + 1;
}

function reorderElements(
  canvas: CanvasDoc,
  selected: string[],
  direction: 'front' | 'back' | 'forward' | 'backward',
): CanvasElement[] {
  const ordered = sortedElements(canvas);
  const selectedSet = new Set(selected);

  if (direction === 'front' || direction === 'back') {
    const others = ordered.filter((element) => !selectedSet.has(element.id));
    const moving = ordered.filter((element) => selectedSet.has(element.id));
    const nextOrder = direction === 'front' ? [...others, ...moving] : [...moving, ...others];
    return nextOrder.map((element, index) => ({ ...element, orderIndex: index }));
  }

  const list = [...ordered];
  const step = direction === 'forward' ? 1 : -1;
  const indices = list
    .map((element, index) => ({ element, index }))
    .filter(({ element }) => selectedSet.has(element.id))
    .map(({ index }) => index);

  const sortedIndices = direction === 'forward' ? [...indices].reverse() : indices;
  for (const index of sortedIndices) {
    const target = index + step;
    if (target < 0 || target >= list.length) continue;
    if (selectedSet.has(list[target].id)) continue;
    const current = list[index];
    list[index] = list[target];
    list[target] = current;
  }
  return list.map((element, index) => ({ ...element, orderIndex: index }));
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'loadDocument': {
      const firstCanvas = action.document.canvases[0] ?? null;
      return {
        ...initialEditorState,
        document: action.document,
        activeCanvasId: firstCanvas ? firstCanvas.id : null,
        ui: state.ui,
      };
    }

    case 'addElement': {
      if (!state.document || !state.activeCanvasId) return state;
      const document = mapCanvas(state.document, state.activeCanvasId, (canvas) => ({
        ...canvas,
        elements: [...canvas.elements, action.element],
      }));
      return {
        ...state,
        ...pushHistory(state),
        document,
        selectedIds: action.select === false ? state.selectedIds : [action.element.id],
        dirty: true,
        transient: false,
      };
    }

    case 'updateElements': {
      if (!state.document || action.updates.length === 0) return state;
      const patchMap = new Map(action.updates.map((update) => [update.id, update.patch]));
      const document = withCanvases(
        state.document,
        state.document.canvases.map((canvas) => {
          if (!canvas.elements.some((element) => patchMap.has(element.id))) return canvas;
          return {
            ...canvas,
            elements: canvas.elements.map((element) => {
              const patch = patchMap.get(element.id);
              return patch ? { ...element, ...patch } : element;
            }),
          };
        }),
      );
      const shouldPush = !state.transient;
      return {
        ...state,
        ...(shouldPush ? pushHistory(state) : { past: state.past, future: state.future }),
        document,
        dirty: true,
        transient: action.transient ?? false,
      };
    }

    case 'deleteElements': {
      const canvas = activeCanvas(state);
      if (!state.document || !canvas || action.ids.length === 0) return state;
      const remove = new Set(descendants(canvas, action.ids));
      const document = mapCanvas(state.document, canvas.id, (current) => ({
        ...current,
        elements: current.elements.filter((element) => !remove.has(element.id)),
      }));
      return {
        ...state,
        ...pushHistory(state),
        document,
        selectedIds: state.selectedIds.filter((id) => !remove.has(id)),
        dirty: true,
        transient: false,
      };
    }

    case 'duplicateElements': {
      const canvas = activeCanvas(state);
      if (!state.document || !canvas || state.selectedIds.length === 0) return state;
      const source = canvas.elements.filter((element) => state.selectedIds.includes(element.id));
      let order = nextOrderIndex(canvas);
      const clones = source.map((element) => ({
        ...element,
        id: newId('el'),
        x: element.x + 16,
        y: element.y + 16,
        orderIndex: order++,
      }));
      const document = mapCanvas(state.document, canvas.id, (current) => ({
        ...current,
        elements: [...current.elements, ...clones],
      }));
      return {
        ...state,
        ...pushHistory(state),
        document,
        selectedIds: clones.map((clone) => clone.id),
        dirty: true,
        transient: false,
      };
    }

    case 'select': {
      const ids = action.additive
        ? Array.from(new Set([...state.selectedIds, ...action.ids]))
        : action.ids;
      return { ...state, selectedIds: ids, ui: { ...state.ui, inspectorOpen: ids.length > 0 && state.ui.inspectorOpen } };
    }

    case 'reorder': {
      const canvas = activeCanvas(state);
      if (!state.document || !canvas || state.selectedIds.length === 0) return state;
      const elements = reorderElements(canvas, state.selectedIds, action.direction);
      const document = mapCanvas(state.document, canvas.id, (current) => ({ ...current, elements }));
      return {
        ...state,
        ...pushHistory(state),
        document,
        dirty: true,
        transient: false,
      };
    }

    case 'setCanvasBackground': {
      const canvas = activeCanvas(state);
      if (!state.document || !canvas) return state;
      const document = mapCanvas(state.document, canvas.id, (current) => ({
        ...current,
        background: action.background,
      }));
      return { ...state, ...pushHistory(state), document, dirty: true, transient: false };
    }

    case 'setViewport': {
      const canvas = activeCanvas(state);
      if (!state.document || !canvas) return state;
      const document = mapCanvas(state.document, canvas.id, (current) => ({
        ...current,
        viewport: action.viewport,
      }));
      return {
        ...state,
        document,
        dirty: true,
        transient: action.transient ?? false,
      };
    }

    case 'undo': {
      const previous = state.past[state.past.length - 1];
      if (!state.document || !previous) return state;
      return {
        ...state,
        document: withCanvases(state.document, previous.canvases),
        selectedIds: previous.selectedIds,
        past: state.past.slice(0, -1),
        future: [snapshot(state), ...state.future].slice(0, HISTORY_LIMIT),
        dirty: true,
        transient: false,
      };
    }

    case 'redo': {
      const next = state.future[0];
      if (!state.document || !next) return state;
      return {
        ...state,
        document: withCanvases(state.document, next.canvases),
        selectedIds: next.selectedIds,
        past: [...state.past, snapshot(state)].slice(-HISTORY_LIMIT),
        future: state.future.slice(1),
        dirty: true,
        transient: false,
      };
    }

    case 'ui':
      return { ...state, ui: { ...state.ui, ...action.patch } };

    case 'markSaved':
      return {
        ...state,
        dirty: false,
        ui: { ...state.ui, saveState: 'saved' },
        document: state.document
          ? { ...state.document, project: { ...state.document.project, revision: action.revision } }
          : state.document,
      };

    default:
      return state;
  }
}

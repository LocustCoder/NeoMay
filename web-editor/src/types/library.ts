import type { CanvasElement, ElementSeed } from '../types/canvas';

export type LibraryCategory =
  | 'buttons'
  | 'cards'
  | 'inputs'
  | 'icons'
  | 'text';

export type LibraryStyle = 'minimal' | 'material';

export interface LibraryItem {
  id: string;
  name: string;
  categories: LibraryCategory[];
  styles: LibraryStyle[];
  keywords: string[];
  width: number;
  height: number;
  build: () => ElementSeed;
}

export interface LibraryFilter {
  query: string;
  category: LibraryCategory | 'all';
  style: LibraryStyle | 'all';
}

export type InstantiableElement = CanvasElement;

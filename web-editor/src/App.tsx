import { useEditor } from './state/EditorProvider';
import { BottomBar } from './ui/BottomBar';
import { BackgroundPanel } from './ui/BackgroundPanel';
import { CanvasStage } from './canvas/CanvasStage';
import { ExportDialog } from './ui/ExportDialog';
import { InspectorPanel } from './ui/InspectorPanel';
import { LibrarySheet } from './ui/LibrarySheet';
import { TopBar } from './ui/TopBar';

export function App() {
  const { state } = useEditor();

  if (!state.document) {
    return (
      <div className="app app--loading">
        <div className="spinner" aria-hidden />
        <span>Загрузка проекта…</span>
      </div>
    );
  }

  return (
    <div className="app">
      <TopBar />
      <CanvasStage />
      <InspectorPanel />
      <BottomBar />
      <LibrarySheet />
      <BackgroundPanel />
      <ExportDialog />
      {state.ui.hint ? <div className="toast">{state.ui.hint}</div> : null}
    </div>
  );
}

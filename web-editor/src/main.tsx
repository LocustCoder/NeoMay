import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { EditorProvider } from './state/EditorProvider';
import { installHostBridge } from './bridge/host';
import { editorConfig } from './bridge/config';
import { notifyReady } from './bridge/bridge';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';

function applyTheme(theme: 'light' | 'dark' | 'system') {
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', theme);
}

installHostBridge();
applyTheme(editorConfig.theme);

const container = document.getElementById('root');
if (!container) throw new Error('Не найден корневой контейнер #root');

createRoot(container).render(
  <StrictMode>
    <EditorProvider>
      <App />
    </EditorProvider>
  </StrictMode>,
);

notifyReady();

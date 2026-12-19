import type { WorkspaceType } from '../types/canvas';

export interface EditorConfig {
  projectId: string;
  projectName: string;
  workspaceType: WorkspaceType;
  frameWidth: number | null;
  frameHeight: number | null;
  theme: 'light' | 'dark' | 'system';
}

function num(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function parseConfig(): EditorConfig {
  const params = new URLSearchParams(window.location.search);
  const workspace = params.get('workspaceType');
  const theme = params.get('theme');
  return {
    projectId: params.get('projectId') ?? 'dev-project',
    projectName: params.get('projectName') ?? 'Новый проект',
    workspaceType: workspace === 'infinite' ? 'infinite' : 'frame',
    frameWidth: num(params.get('frameWidth')),
    frameHeight: num(params.get('frameHeight')),
    theme: theme === 'dark' || theme === 'light' ? theme : 'system',
  };
}

export const editorConfig: EditorConfig = parseConfig();

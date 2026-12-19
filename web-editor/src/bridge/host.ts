import type { AndroidBridgeHost, HostEvent } from '../types/bridge';

type Listener = (event: HostEvent) => void;

const listeners = new Set<Listener>();
let buffer: HostEvent[] = [];
let installed = false;

function parseEvent(raw: unknown): HostEvent | null {
  try {
    const value = typeof raw === 'string' ? (JSON.parse(raw) as unknown) : raw;
    if (typeof value !== 'object' || value === null) return null;
    const candidate = value as { type?: unknown };
    if (typeof candidate.type !== 'string') return null;
    return value as HostEvent;
  } catch {
    return null;
  }
}

export function dispatchHostEvent(raw: unknown): void {
  const event = parseEvent(raw);
  if (!event) return;
  if (listeners.size === 0) {
    buffer.push(event);
    if (buffer.length > 32) buffer = buffer.slice(-32);
    return;
  }
  listeners.forEach((listener) => {
    try {
      listener(event);
    } catch (error) {
      console.error('[NeoMay] host listener failed', error);
    }
  });
}

export function subscribeHost(listener: Listener): () => void {
  listeners.add(listener);
  if (buffer.length > 0) {
    const pending = buffer;
    buffer = [];
    pending.forEach((event) => listener(event));
  }
  return () => {
    listeners.delete(listener);
  };
}

/** Устанавливает глобальный диспетчер, который вызывает Kotlin через evaluateJavascript. */
export function installHostBridge(): void {
  if (installed) return;
  installed = true;
  const host: AndroidBridgeHost & {
    onImageSelected: (payload: string) => void;
    onExportFinished: (payload: string) => void;
  } = {
    dispatch: dispatchHostEvent,
    onImageSelected: (payload: string) =>
      dispatchHostEvent({ type: 'onImageSelected', data: JSON.parse(payload) }),
    onExportFinished: (payload: string) =>
      dispatchHostEvent({ type: 'onExportFinished', data: JSON.parse(payload) }),
  };
  (window as unknown as { AndroidBridgeHost: typeof host }).AndroidBridgeHost = host;
}

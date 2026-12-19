import { useEffect, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { X } from 'lucide-react';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  heightVh?: number;
  headerExtra?: ReactNode;
  children: ReactNode;
}

export function Sheet({ open, onClose, title, heightVh = 75, headerExtra, children }: SheetProps) {
  const [dragY, setDragY] = useState(0);
  const startRef = useRef<number | null>(null);

  useEffect(() => {
    if (!open) {
      setDragY(0);
      startRef.current = null;
    }
  }, [open]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    startRef.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (startRef.current === null) return;
    setDragY(Math.max(0, event.clientY - startRef.current));
  };

  const handlePointerUp = () => {
    if (startRef.current === null) return;
    startRef.current = null;
    if (dragY > 90) onClose();
    setDragY(0);
  };

  return (
    <>
      <div
        className={clsx('sheet-backdrop', open && 'sheet-backdrop--open')}
        onClick={onClose}
        aria-hidden={!open}
      />
      <section
        className={clsx('sheet', open && 'sheet--open')}
        style={{
          height: `${heightVh}vh`,
          transform: open ? `translateY(${dragY}px)` : undefined,
        }}
        role="dialog"
        aria-modal={open}
        aria-label={title}
        aria-hidden={!open}
      >
        <div
          className="sheet__handle"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        />
        <header className="sheet__header">
          <h2 className="sheet__title">{title}</h2>
          {headerExtra}
          <button type="button" className="icon-button" onClick={onClose} aria-label="Закрыть">
            <X size={20} />
          </button>
        </header>
        <div className="sheet__body">{children}</div>
      </section>
    </>
  );
}

import clsx from 'clsx';
import type { ReactNode } from 'react';

interface ChipProps {
  label: string;
  active?: boolean;
  onClick: () => void;
  icon?: ReactNode;
}

export function Chip({ label, active, onClick, icon }: ChipProps) {
  return (
    <button
      type="button"
      className={clsx('chip', active && 'chip--active')}
      onClick={onClick}
      aria-pressed={active}
    >
      {icon}
      {label}
    </button>
  );
}

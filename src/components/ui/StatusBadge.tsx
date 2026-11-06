import type { ComponentProps } from 'react';
import type { LucideIcon } from 'lucide-react';

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

/** Icons supplement the visible label; color never carries the meaning alone. */
export function StatusBadge({
  tone = 'neutral',
  icon: Icon,
  plain = false,
  className = '',
  children,
  ...props
}: ComponentProps<'span'> & {
  tone?: StatusTone;
  icon: LucideIcon;
  plain?: boolean;
}) {
  return (
    <span
      {...props}
      className={`status-badge status-${tone} ${plain ? 'status-plain' : ''} ${className}`}
    >
      <Icon size={14} strokeWidth={2} aria-hidden="true" />
      <span>{children}</span>
    </span>
  );
}

import type { ComponentProps } from 'react';
import type { LucideIcon } from 'lucide-react';

export function Button({
  className = '',
  variant = 'secondary',
  type = 'button',
  onClick,
  icon: Icon,
  children,
  ...props
}: ComponentProps<'button'> & {
  variant?: 'primary' | 'secondary' | 'ghost';
  icon?: LucideIcon;
}) {
  return (
    <button
      type={type}
      className={`button button-${variant} ${className}`}
      {...props}
      onClick={
        onClick
          ? (event) => {
              // WebKit pointer clicks do not always focus buttons. Capture a meaningful dialog opener.
              event.currentTarget.focus({ preventScroll: true });
              onClick(event);
            }
          : undefined
      }
    >
      {Icon && (
        <Icon
          className="button-icon"
          size={16}
          strokeWidth={2}
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
}

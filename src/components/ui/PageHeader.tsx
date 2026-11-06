import type { ReactNode } from 'react';

export function PageHeader({
  title,
  description,
  eyebrow,
  descriptionVisible = false,
}: {
  title: string;
  description: ReactNode;
  eyebrow?: string;
  descriptionVisible?: boolean;
}) {
  return (
    <header className="page-header">
      {eyebrow && <p className="sr-only">{eyebrow}</p>}
      <h1 tabIndex={-1}>{title}</h1>
      <p className={descriptionVisible ? 'page-description' : 'sr-only'}>
        {description}
      </p>
    </header>
  );
}

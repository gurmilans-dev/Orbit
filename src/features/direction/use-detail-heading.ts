import { useEffect } from 'react';

export function useDetailHeading(title: string) {
  useEffect(() => {
    document.title = `${title} · Orbit`;
    document
      .querySelector<HTMLElement>('main h1')
      ?.focus({ preventScroll: true });
  }, [title]);
}

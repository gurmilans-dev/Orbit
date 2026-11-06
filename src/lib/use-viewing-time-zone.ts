import { useEffect, useState } from 'react';
import { viewingTimeZone } from './event-time';

export function useViewingTimeZone(): string {
  const [zone, setZone] = useState(viewingTimeZone);
  useEffect(() => {
    const update = () => setZone(viewingTimeZone());
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return zone;
}

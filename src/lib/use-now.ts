import { useEffect, useState } from 'react';

/** Current time in epoch milliseconds, refreshed on each minute boundary and when the page regains focus. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const current = Date.now();
      setNow(current);
      clearTimeout(timer);
      timer = setTimeout(schedule, 60_000 - (current % 60_000) + 50);
    };
    timer = setTimeout(schedule, 60_000 - (Date.now() % 60_000) + 50);
    window.addEventListener('focus', schedule);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', schedule);
      document.removeEventListener('visibilitychange', schedule);
    };
  }, []);
  return now;
}

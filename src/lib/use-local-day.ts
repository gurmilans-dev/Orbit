import { useEffect, useState } from 'react';
import { localDay } from './dates';

export function useLocalDay(): string {
  const [day, setDay] = useState(() => localDay());
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      const now = new Date();
      setDay(localDay(now));
      const midnight = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() + 1,
      );
      clearTimeout(timer);
      timer = setTimeout(update, midnight.getTime() - now.getTime() + 100);
    };
    const now = new Date();
    timer = setTimeout(
      update,
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() -
        now.getTime() +
        100,
    );
    window.addEventListener('focus', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return day;
}

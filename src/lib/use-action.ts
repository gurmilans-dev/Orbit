import { useRef, useState } from 'react';
import { actionErrorMessage } from './action-errors';

/** Synchronous guard also catches double submission before React paints disabled controls. */
export function useAction() {
  const locked = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function run(operation: () => Promise<unknown>): Promise<boolean> {
    if (locked.current) return false;
    locked.current = true;
    setPending(true);
    setError('');
    try {
      await operation();
      return true;
    } catch (cause) {
      setError(actionErrorMessage(cause));
      return false;
    } finally {
      locked.current = false;
      setPending(false);
    }
  }
  return { pending, error, run };
}

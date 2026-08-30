import { useEffect, useState } from 'react';

/**
 * Search fires per keystroke otherwise. 250ms is long enough to collapse a
 * burst of typing into one request but short enough to feel live.
 */
export function useDebounced<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

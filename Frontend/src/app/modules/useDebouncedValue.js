import { useEffect, useState } from 'react';

export default function useDebouncedValue(value, delay = 250) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  const [isDebouncing, setIsDebouncing] = useState(false);

  useEffect(() => {
    if (debouncedValue !== value) {
      setIsDebouncing(true);
    }

    const timeoutId = window.setTimeout(() => {
      setDebouncedValue(value);
      setIsDebouncing(false);
    }, delay);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [debouncedValue, delay, value]);

  return {
    debouncedValue,
    isDebouncing,
  };
}
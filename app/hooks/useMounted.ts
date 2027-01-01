import { useEffect, useState } from 'react';

/**
 * False on the first render, true from the next frame on. Toggle a class with it
 * to run a CSS entrance transition.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  return mounted;
}

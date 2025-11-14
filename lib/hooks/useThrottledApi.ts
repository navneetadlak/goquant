// hooks/useThrottledApi.ts
import { useRef, useCallback } from 'react';

export function useThrottledApi() {
  const lastCallRef = useRef<{ [key: string]: number }>({});
  const inProgressRef = useRef<{ [key: string]: boolean }>({});

  const throttledCall = useCallback(async (
    apiCall: () => Promise<any>,
    key: string,
    minInterval: number = 5000 // 5 seconds minimum between calls
  ) => {
    const now = Date.now();
    const lastCall = lastCallRef.current[key] || 0;
    
    // If called too soon, return the previous promise if still in progress
    if (now - lastCall < minInterval) {
      console.log(`Throttling ${key} call - too soon`);
      return null;
    }

    // If already in progress, return the same promise
    if (inProgressRef.current[key]) {
      console.log(`Throttling ${key} call - already in progress`);
      return null;
    }

    lastCallRef.current[key] = now;
    inProgressRef.current[key] = true;

    try {
      return await apiCall();
    } finally {
      inProgressRef.current[key] = false;
    }
  }, []);

  return { throttledCall };
}
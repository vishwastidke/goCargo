import { useEffect, useRef, useState } from 'react';

export default function useCountdown(until, onExpire) {
  const target = until ? new Date(until).getTime() : null;

  const [remainingMs, setRemainingMs] = useState(() => {
    if (!target) return 0;
    return Math.max(0, target - Date.now());
  });

  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (!target) return;

    const initialLeft = Math.max(0, target - Date.now());
    if (initialLeft === 0) {
      setRemainingMs(0);
      onExpireRef.current?.();
      return;
    }

    const id = setInterval(() => {
      const left = Math.max(0, target - Date.now());
      setRemainingMs(left);

      if (left === 0) {
        clearInterval(id);
        onExpireRef.current?.();
      }
    }, 1000);

    return () => clearInterval(id);
  }, [target]);

  return { 
    remainingMs, 
    isExpired: target != null && remainingMs === 0 
  };
}
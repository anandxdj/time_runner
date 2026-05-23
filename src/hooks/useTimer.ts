'use client';

import { useState, useRef, useCallback, useEffect } from 'react';

export function useTimer(initialDurationSeconds: number, onComplete?: () => void) {
  const [duration, setDuration] = useState(initialDurationSeconds);
  const [timeLeft, setTimeLeft] = useState(initialDurationSeconds);
  const [isRunning, setIsRunning] = useState(false);

  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const timeLeftBeforeRef = useRef<number>(initialDurationSeconds);

  const tick = useCallback(() => {
    const now = performance.now();
    const elapsedSeconds = (now - startTimeRef.current) / 1000;
    const remaining = Math.max(0, timeLeftBeforeRef.current - elapsedSeconds);
    
    setTimeLeft(remaining);

    if (remaining <= 0) {
      setIsRunning(false);
      if (timerRef.current) {
        cancelAnimationFrame(timerRef.current);
        timerRef.current = null;
      }
      if (onComplete) onComplete();
    } else {
      timerRef.current = requestAnimationFrame(tick);
    }
  }, [onComplete]);

  const start = useCallback(() => {
    if (isRunning || timeLeft <= 0) return;
    setIsRunning(true);
    startTimeRef.current = performance.now();
    timeLeftBeforeRef.current = timeLeft;
    timerRef.current = requestAnimationFrame(tick);
  }, [isRunning, timeLeft, tick]);

  const pause = useCallback(() => {
    if (!isRunning) return;
    setIsRunning(false);
    if (timerRef.current) {
      cancelAnimationFrame(timerRef.current);
      timerRef.current = null;
    }
    const now = performance.now();
    const elapsedSeconds = (now - startTimeRef.current) / 1000;
    const remaining = Math.max(0, timeLeftBeforeRef.current - elapsedSeconds);
    setTimeLeft(remaining);
    timeLeftBeforeRef.current = remaining;
  }, [isRunning]);

  const reset = useCallback((newDurationSeconds?: number) => {
    setIsRunning(false);
    if (timerRef.current) {
      cancelAnimationFrame(timerRef.current);
      timerRef.current = null;
    }
    const finalDuration = newDurationSeconds !== undefined ? newDurationSeconds : duration;
    if (newDurationSeconds !== undefined) {
      setDuration(newDurationSeconds);
    }
    setTimeLeft(finalDuration);
    timeLeftBeforeRef.current = finalDuration;
  }, [duration]);

  // Clean up animation frame on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        cancelAnimationFrame(timerRef.current);
      }
    };
  }, []);

  return {
    timeLeft,
    duration,
    isRunning,
    start,
    pause,
    reset,
    setTimeLeft
  };
}

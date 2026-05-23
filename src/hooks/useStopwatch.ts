'use client';

import { useState, useRef, useCallback } from 'react';

export interface Lap {
  id: number;
  time: number; // Cumulative time in ms
  duration: number; // Lap duration in ms
}

export function useStopwatch() {
  const [isRunning, setIsRunning] = useState(false);
  const [time, setTime] = useState(0);
  const [laps, setLaps] = useState<Lap[]>([]);

  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const elapsedBeforeRef = useRef<number>(0);

  const tick = useCallback(() => {
    const now = performance.now();
    const elapsed = now - startTimeRef.current + elapsedBeforeRef.current;
    setTime(elapsed);
    timerRef.current = requestAnimationFrame(tick);
  }, []);

  const start = useCallback(() => {
    if (isRunning) return;
    setIsRunning(true);
    startTimeRef.current = performance.now();
    timerRef.current = requestAnimationFrame(tick);
  }, [isRunning, tick]);

  const pause = useCallback(() => {
    if (!isRunning) return;
    setIsRunning(false);
    if (timerRef.current) {
      cancelAnimationFrame(timerRef.current);
      timerRef.current = null;
    }
    elapsedBeforeRef.current = performance.now() - startTimeRef.current + elapsedBeforeRef.current;
    setTime(elapsedBeforeRef.current);
  }, [isRunning]);

  const reset = useCallback(() => {
    setIsRunning(false);
    if (timerRef.current) {
      cancelAnimationFrame(timerRef.current);
      timerRef.current = null;
    }
    startTimeRef.current = 0;
    elapsedBeforeRef.current = 0;
    setTime(0);
    setLaps([]);
  }, []);

  const lap = useCallback(() => {
    if (!isRunning) return;
    
    // Get exact current time
    const now = performance.now();
    const currentTotalTime = now - startTimeRef.current + elapsedBeforeRef.current;
    
    const lastLapTime = laps.length > 0 ? laps[laps.length - 1].time : 0;
    const lapDuration = currentTotalTime - lastLapTime;
    
    const newLap: Lap = {
      id: laps.length + 1,
      time: currentTotalTime,
      duration: lapDuration
    };

    setLaps((prevLaps) => [...prevLaps, newLap]);
  }, [isRunning, laps]);

  return {
    time,
    isRunning,
    laps,
    start,
    pause,
    reset,
    lap
  };
}

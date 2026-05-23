'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Award } from 'lucide-react';
import { useStopwatch } from '@/hooks/useStopwatch';
import styles from './ChronometerView.module.css';

// Helper to format milliseconds beautifully
const formatMilliseconds = (ms: number) => {
  return Math.floor(ms % 1000).toString().padStart(3, '0');
};

function SundialClock() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [sundialTilt, setSundialTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    let animId: number;
    const update = () => {
      setCurrentTime(new Date());
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, []);

  const handleSundialMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    
    // Rotate max 8 degrees
    const tiltX = -(y / (rect.height / 2)) * 8;
    const tiltY = (x / (rect.width / 2)) * 8;
    setSundialTilt({ x: tiltX, y: tiltY });
  };

  const handleSundialMouseLeave = () => {
    setSundialTilt({ x: 0, y: 0 });
  };

  // Sundial Clock Calculations
  const hours = currentTime.getHours();
  const minutes = currentTime.getMinutes();
  const seconds = currentTime.getSeconds();

  // Convert time to shadow rotation degrees (traditional clockwise clock angles)
  const secondAngle = (seconds * 6) + (currentTime.getMilliseconds() * 0.006);
  const minuteAngle = (minutes * 6) + (seconds * 0.1);
  const hourAngle = ((hours % 12) * 30) + (minutes * 0.5);

  // Dynamic Solar & Lunar shadow physics calculations
  const currentHourDecimal = hours + minutes / 60 + seconds / 3600;
  const isDay = currentHourDecimal >= 6 && currentHourDecimal < 18;
  const distFromNoon = Math.abs(currentHourDecimal - 12);
  const daylightScale = Math.min(6, distFromNoon) / 6; // 0.0 (Noon) to 1.0 (Sunrise/Sunset)

  // Solar shadow factors (crisp and short at Noon, long and blurred at Dusk)
  const solarLenCoeff = 0.25 + daylightScale * 1.35;
  const solarOpacity = isDay ? 0.42 - daylightScale * 0.24 : 0;
  const solarBlur = 1.0 + daylightScale * 4.0;

  // Lunar shadow factors (Midnight peaks, opposing moon direction at 180deg)
  const distFromMidnight = currentHourDecimal < 6 ? currentHourDecimal : (currentHourDecimal >= 18 ? 24 - currentHourDecimal : 6);
  const nightScale = Math.min(6, distFromMidnight) / 6; // 0.0 (Midnight) to 1.0 (Dusk/Dawn)
  const lunarLenCoeff = 0.35 + nightScale * 1.25;
  const lunarOpacity = !isDay ? 0.22 - nightScale * 0.15 : 0;
  const lunarBlur = 1.8 + nightScale * 3.5;
  const lunarAngle = (hourAngle + 180) % 360;

  return (
    <div 
      className={`parchment-card ${styles.sundialCard}`}
      onMouseMove={handleSundialMouseMove}
      onMouseLeave={handleSundialMouseLeave}
      style={{
        transform: `perspective(1000px) rotateX(${sundialTilt.x}deg) rotateY(${sundialTilt.y}deg)`,
        transition: sundialTilt.x === 0 && sundialTilt.y === 0 ? 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)' : 'transform 0.08s ease-out',
      }}
    >
      <img src="/skeleton_chronometer.png" className="theme-skeleton-overlay animate-skeleton-float" alt="" />
      <div className={styles.sundialHeader}>
        <h3>Brass Sundial Clock</h3>
        <span className={styles.badge}>Live Astral Align</span>
      </div>

      <div className={styles.sundialVisualWrapper}>
        <svg viewBox="0 0 200 200" className={styles.sundialSvg}>
          <defs>
            <filter id="solar-shadow-blur" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur in="SourceAlpha" stdDeviation={solarBlur} />
              <feOffset dx="1" dy="2" result="offsetblur" />
              <feComponentTransfer>
                <feFuncA type="linear" slope={solarOpacity} />
              </feComponentTransfer>
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            
            <filter id="lunar-shadow-blur" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur in="SourceAlpha" stdDeviation={lunarBlur} />
              <feOffset dx="-1" dy="-2" result="offsetblur" />
              <feComponentTransfer>
                <feFuncA type="linear" slope={lunarOpacity} />
              </feComponentTransfer>
              <feMerge>
                <feMergeNode />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Dial Face */}
          <circle cx="100" cy="100" r="85" className={styles.sundialFace} />
          <circle cx="100" cy="100" r="75" className={styles.sundialFaceInner} />

          {/* Sundial Hour Ring (Roman Numerals) */}
          {[
            { n: 'XII', a: 0 },
            { n: 'I', a: 30 },
            { n: 'II', a: 60 },
            { n: 'III', a: 90 },
            { n: 'IV', a: 120 },
            { n: 'V', a: 150 },
            { n: 'VI', a: 180 },
            { n: 'VII', a: 210 },
            { n: 'VIII', a: 240 },
            { n: 'IX', a: 270 },
            { n: 'X', a: 300 },
            { n: 'XI', a: 330 },
          ].map((num) => {
            const rad = (num.a * Math.PI) / 180;
            const tx = 100 + 64 * Math.sin(rad);
            const ty = 100 - 64 * Math.cos(rad);
            return (
              <text
                key={num.n}
                x={tx}
                y={ty}
                textAnchor="middle"
                dominantBaseline="middle"
                className={styles.sundialText}
                transform={`rotate(${num.a}, ${tx}, ${ty})`}
              >
                {num.n}
              </text>
            );
          })}

          {/* Minor Tick Marks */}
          {Array.from({ length: 60 }).map((_, i) => {
            if (i % 5 === 0) return null; // Skip main hours
            const angle = i * 6;
            const rad = (angle * Math.PI) / 180;
            const x1 = 100 + 72 * Math.sin(rad);
            const y1 = 100 - 72 * Math.cos(rad);
            const x2 = 100 + 75 * Math.sin(rad);
            const y2 = 100 - 75 * Math.cos(rad);
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                className={styles.sundialTick}
              />
            );
          })}

          {/* SOLAR HOUR SHADOW (Cast during Day) */}
          {isDay && (
            <line
              x1="100"
              y1="100"
              x2={100 + 40 * solarLenCoeff * Math.sin((hourAngle * Math.PI) / 180)}
              y2={100 - 40 * solarLenCoeff * Math.cos((hourAngle * Math.PI) / 180)}
              className={styles.hourShadow}
              filter="url(#solar-shadow-blur)"
            />
          )}

          {/* SOLAR MINUTE SHADOW (Cast during Day) */}
          {isDay && (
            <line
              x1="100"
              y1="100"
              x2={100 + 58 * solarLenCoeff * Math.sin((minuteAngle * Math.PI) / 180)}
              y2={100 - 58 * solarLenCoeff * Math.cos((minuteAngle * Math.PI) / 180)}
              className={styles.minuteShadow}
              filter="url(#solar-shadow-blur)"
            />
          )}

          {/* LUNAR HOUR SHADOW (Moonlight shadow cast at night) */}
          {!isDay && (
            <line
              x1="100"
              y1="100"
              x2={100 + 42 * lunarLenCoeff * Math.sin((lunarAngle * Math.PI) / 180)}
              y2={100 - 42 * lunarLenCoeff * Math.cos((lunarAngle * Math.PI) / 180)}
              className={styles.lunarShadow}
              filter="url(#lunar-shadow-blur)"
            />
          )}

          {/* LUNAR MINUTE SHADOW (Moonlight shadow cast at night) */}
          {!isDay && (
            <line
              x1="100"
              y1="100"
              x2={100 + 56 * lunarLenCoeff * Math.sin((lunarAngle * Math.PI) / 180)}
              y2={100 - 56 * lunarLenCoeff * Math.cos((lunarAngle * Math.PI) / 180)}
              className={styles.lunarShadow}
              filter="url(#lunar-shadow-blur)"
            />
          )}

          {/* SECOND SHADOW */}
          <line
            x1="100"
            y1="100"
            x2={100 + 68 * Math.sin((secondAngle * Math.PI) / 180)}
            y2={100 - 68 * Math.cos((secondAngle * Math.PI) / 180)}
            className={styles.secondNeedle}
          />

          {/* Gnomon Center Pointer */}
          <polygon
            points="94,106 100,85 106,106"
            className={styles.gnomonTriangle}
            transform={`rotate(${secondAngle}, 100, 100)`}
          />
          <circle cx="100" cy="100" r="5" className={styles.sundialPin} />
        </svg>
      </div>

      {/* Precision Realtime Clock Output */}
      <div className={styles.digitalClockWrapper}>
        <div className={styles.clockNumbers}>
          {hours.toString().padStart(2, '0')}
          <span className={styles.clockDivider}>:</span>
          {minutes.toString().padStart(2, '0')}
          <span className={styles.clockDivider}>:</span>
          {seconds.toString().padStart(2, '0')}
          <span className={styles.clockMillis}>.{formatMilliseconds(currentTime.getTime())}</span>
        </div>
        <div className={styles.epochContainer}>
          <span className={styles.epochLabel}>UNIX EPOCH MS</span>
          <span className={styles.epochTime}>{currentTime.getTime()}</span>
        </div>
      </div>
    </div>
  );
}

function HourglassStopwatch() {
  const { time, isRunning, laps, start, pause, reset, lap } = useStopwatch();

  // Dynamic 3D tilt state & ref
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const tiltRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    tiltRef.current = tilt;
  }, [tilt]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    
    // Calculate rotation: max 10 degrees
    const tiltX = -(y / (rect.height / 2)) * 10;
    const tiltY = (x / (rect.width / 2)) * 10;
    setTilt({ x: tiltX, y: tiltY });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  // Refs for the hourglass canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sandParticles = useRef<Array<{ x: number; y: number; vx: number; vy: number; color: string; size: number }>>([]);
  const hourglassState = useRef({
    topPercent: 1.0, // Remaining top sand [0.0, 1.0]
    bottomPercent: 0.0, // Accumulated bottom sand [0.0, 1.0]
  });

  const isRunningRef = useRef(isRunning);
  const timeRef = useRef(time);

  isRunningRef.current = isRunning;
  timeRef.current = time;

  // Hourglass canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const width = canvas.width;
    const height = canvas.height;

    // Hourglass dimensions
    const bulbHeight = 130;
    const neckY = height / 2; // 200
    const neckWidth = 14;
    const topBulbStartY = 50;
    const bottomBulbEndY = height - 50; // 350

    const drawHourglass = () => {
      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      const currentIsRunning = isRunningRef.current;
      const currentTime = timeRef.current;

      // Reset sand if stopwatch is zero
      if (currentTime === 0) {
        hourglassState.current.topPercent = 1.0;
        hourglassState.current.bottomPercent = 0.0;
        sandParticles.current = [];
      }

      // 1. Update Sand Percentages based on time elapsed
      const totalCapacityMs = 120000;
      if (currentIsRunning && currentTime > 0) {
        const consumed = Math.min(1.0, currentTime / totalCapacityMs);
        hourglassState.current.topPercent = 1.0 - consumed;
        hourglassState.current.bottomPercent = consumed;
      }

      const { topPercent, bottomPercent } = hourglassState.current;

      // 2. Generate Falling Sand Particles (only if running and we have sand on top)
      if (currentIsRunning && topPercent > 0) {
        // Emit 2-3 grains per frame
        const grainsToEmit = Math.random() > 0.4 ? 2 : 1;
        for (let i = 0; i < grainsToEmit; i++) {
          sandParticles.current.push({
            x: width / 2 + (Math.random() - 0.5) * (neckWidth - 4),
            y: neckY - 5 + Math.random() * 5,
            vx: (Math.random() - 0.5) * 0.8 + tiltRef.current.y * 0.08,
            vy: 2 + Math.random() * 2,
            color: Math.random() > 0.35 ? 'var(--color-clay)' : 'var(--color-brass)',
            size: 1.5 + Math.random() * 1.5,
          });
        }
      }

      // 3. Draw Sand Masses (Bezier Curves representing piles)
      ctx.fillStyle = 'var(--color-clay)';
      ctx.strokeStyle = 'var(--color-clay)';
      ctx.lineWidth = 1;

      // TOP SAND MASS: Shrinks downwards
      if (topPercent > 0.01) {
        ctx.beginPath();
        const topSandHeight = bulbHeight * topPercent;

        ctx.moveTo(45, neckY - topSandHeight * 1.1);
        ctx.bezierCurveTo(
          width / 2 - 40, neckY - topSandHeight * 0.9,
          width / 2 - neckWidth, neckY - 2,
          width / 2, neckY
        );
        ctx.bezierCurveTo(
          width / 2 + neckWidth, neckY - 2,
          width / 2 + 40, neckY - topSandHeight * 0.9,
          width - 45, neckY - topSandHeight * 1.1
        );
        ctx.lineTo(width - 40, topBulbStartY);
        ctx.lineTo(40, topBulbStartY);
        ctx.closePath();
        ctx.fill();
      }

      // BOTTOM SAND MASS: Piles upwards in a cone/bell shape
      if (bottomPercent > 0.01) {
        ctx.beginPath();
        const bottomSandHeight = bulbHeight * bottomPercent;
        const peakY = bottomBulbEndY - bottomSandHeight;
        
        const peakX = width / 2 + tiltRef.current.y * 3.5;
        
        ctx.moveTo(40, bottomBulbEndY);
        ctx.bezierCurveTo(
          width / 2 - 60, bottomBulbEndY,
          peakX - 25, peakY + 5,
          peakX, peakY
        );
        ctx.bezierCurveTo(
          peakX + 25, peakY + 5,
          width / 2 + 60, bottomBulbEndY,
          width - 40, bottomBulbEndY
        );
        ctx.closePath();
        ctx.fill();
      }

      // 4. Update and Draw Active Falling Particles
      const activeParticles = [];
      const bottomSandHeight = bulbHeight * bottomPercent;
      const sandSurfaceY = bottomBulbEndY - bottomSandHeight;
      const peakX = width / 2 + tiltRef.current.y * 3.5;

      for (let p of sandParticles.current) {
        if (currentIsRunning) {
          p.y += p.vy;
          p.x += p.vx;
          p.vy += 0.12; // Gravity
          p.vx += tiltRef.current.y * 0.035; // Lateral tilt gravity drift
        }

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        const distFromPeak = Math.abs(p.x - peakX);
        const localSurfaceY = sandSurfaceY + (distFromPeak * distFromPeak * 0.06);

        if (p.y < localSurfaceY && p.y < bottomBulbEndY) {
          activeParticles.push(p);
        }
      }
      sandParticles.current = activeParticles;

      // 5. Draw the Glass Frame of the Hourglass
      ctx.strokeStyle = 'var(--color-oasis-dark)';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.beginPath();
      ctx.moveTo(30, topBulbStartY);
      ctx.lineTo(width - 30, topBulbStartY);

      ctx.moveTo(35, topBulbStartY);
      ctx.bezierCurveTo(40, neckY - 60, width / 2 - neckWidth - 6, neckY - 20, width / 2 - neckWidth, neckY);
      ctx.bezierCurveTo(width / 2 - neckWidth - 6, neckY + 20, 40, neckY + 60, 35, bottomBulbEndY);
      ctx.lineTo(width - 35, bottomBulbEndY);
      ctx.bezierCurveTo(width - 40, neckY + 60, width / 2 + neckWidth + 6, neckY + 20, width / 2 + neckWidth, neckY);
      ctx.bezierCurveTo(width / 2 + neckWidth + 6, neckY - 20, width - 40, neckY - 60, width - 35, topBulbStartY);
      ctx.stroke();

      ctx.fillStyle = 'var(--color-brass-dark)';
      ctx.fillRect(20, topBulbStartY - 10, width - 40, 10);
      ctx.fillRect(20, bottomBulbEndY, width - 40, 10);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(50, topBulbStartY + 20);
      ctx.bezierCurveTo(55, neckY - 50, width / 2 - 20, neckY - 30, width / 2 - 15, neckY - 15);
      ctx.stroke();

      animationFrameId = requestAnimationFrame(drawHourglass);
    };

    drawHourglass();

    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Format stopwatch elapsed time: MM:SS.CC (Centiseconds)
  const formatStopwatchTime = (ms: number) => {
    const minutes = Math.floor(ms / 60000);
    const seconds = Math.floor((ms % 60000) / 1000);
    const centiseconds = Math.floor((ms % 1000) / 10);
    return `${minutes.toString().padStart(2, '0')}:${seconds
      .toString()
      .padStart(2, '0')}.${centiseconds.toString().padStart(2, '0')}`;
  };

  return (
    <div 
      className={`parchment-card ${styles.hourglassCard}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
        transition: tilt.x === 0 && tilt.y === 0 ? 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)' : 'transform 0.08s ease-out',
      }}
    >
      <img src="/skeleton_stopwatch.png" className="theme-skeleton-overlay animate-skeleton-skate" alt="" />
      <div className={styles.hourglassHeader}>
        <h3>Hourglass Stopwatch</h3>
        <span className={styles.badge}>Gravity Sand Simulation</span>
      </div>

      <div className={styles.stopwatchContent}>
        <div className={styles.hourglassVisual}>
          <canvas
            ref={canvasRef}
            width={300}
            height={400}
            className={styles.hourglassCanvas}
          />
        </div>

        <div className={styles.stopwatchInterface}>
          <div className={styles.timeCounter}>
            {formatStopwatchTime(time)}
          </div>

          <div className={styles.controlsRow}>
            {isRunning ? (
              <button onClick={pause} className={`${styles.btn} ${styles.btnPause}`}>
                <Pause size={18} />
                <span>Pause</span>
              </button>
            ) : (
              <button onClick={start} className={`${styles.btn} ${styles.btnStart}`}>
                <Play size={18} />
                <span>Start</span>
              </button>
            )}

            <button onClick={lap} disabled={!isRunning} className={`${styles.btn} ${styles.btnLap}`}>
              <Award size={18} />
              <span>Split Lap</span>
            </button>

            <button onClick={reset} className={`${styles.btn} ${styles.btnReset}`}>
              <RotateCcw size={18} />
              <span>Reset</span>
            </button>
          </div>

          <div className={styles.lapsListContainer}>
            <h4>Splits</h4>
            {laps.length === 0 ? (
              <p className={styles.lapsEmptyState}>No laps recorded. Let sand run to record splits.</p>
            ) : (
              <div className={styles.lapsScroll}>
                {laps
                  .slice()
                  .reverse()
                  .map((l) => (
                    <div key={l.id} className={styles.lapRow}>
                      <span className={styles.lapId}>Lap {l.id}</span>
                      <span className={styles.lapDuration}>+{formatStopwatchTime(l.duration)}</span>
                      <span className={styles.lapTotal}>{formatStopwatchTime(l.time)}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ChronometerView() {
  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>CHRONOS WIDGET</h2>
        <p className={styles.subtitle}>Ancient shadow-casting mechanics aligned with sub-millisecond precision</p>
      </div>

      <div className="dashboard-grid">
        <SundialClock />
        <HourglassStopwatch />
      </div>
    </div>
  );
}


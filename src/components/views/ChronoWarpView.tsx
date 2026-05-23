'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RefreshCw, Sparkles, AlertCircle, HelpCircle } from 'lucide-react';
import styles from './ChronoWarpView.module.css';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface GravityWell {
  x: number;
  y: number;
  mass: number;
}

export default function ChronoWarpView() {
  const [timeSpeed, setTimeSpeed] = useState(1.0); // Time Dilation factor [0.0, 5.0]
  const [emitterActive, setEmitterActive] = useState(true);
  const [colorTheme, setColorTheme] = useState<'gold' | 'terracotta' | 'oasis'>('gold');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const gravityWellsRef = useRef<GravityWell[]>([
    { x: 300, y: 200, mass: 600 }, // Default central singularity
  ]);
  const animationFrameId = useRef<number | null>(null);
  const mousePosRef = useRef<{ x: number; y: number } | null>(null);

  // Spawns a stream of particles from the top or random sources
  const spawnParticles = (width: number) => {
    if (!emitterActive) return;
    
    // Choose color based on selected theme
    const getColor = () => {
      if (colorTheme === 'gold') {
        return Math.random() > 0.4 ? 'var(--color-brass-light)' : 'var(--color-brass)';
      } else if (colorTheme === 'terracotta') {
        return Math.random() > 0.4 ? 'var(--color-clay)' : 'var(--color-clay-light)';
      } else {
        return Math.random() > 0.4 ? 'hsl(180, 70%, 55%)' : 'hsl(195, 60%, 45%)';
      }
    };

    // Emit 4 grains per frame
    for (let i = 0; i < 3; i++) {
      particlesRef.current.push({
        x: Math.random() * width,
        y: 10,
        vx: (Math.random() - 0.5) * 1.5,
        vy: 1 + Math.random() * 2,
        color: getColor(),
        size: 1.5 + Math.random() * 2,
        life: 0,
        maxLife: 200 + Math.random() * 150,
      });
    }
  };

  // Canvas Physics and Rendering Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const updatePhysics = () => {
      // 1. Clear with trailing opacity from active CSS theme variables
      const computedStyle = getComputedStyle(canvas);
      ctx.fillStyle = computedStyle.getPropertyValue('--canvas-trail-bg').trim() || 'rgba(36, 26, 18, 0.15)';
      ctx.fillRect(0, 0, width, height);

      const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;

      // 2. Spawn particles
      spawnParticles(width);

      // 3. Draw Singularities (Gravity Wells with swirling accretion disks!)
      gravityWellsRef.current.forEach((well) => {
        const time = Date.now() * 0.003;
        
        // Dynamic ripple sizes
        const pulse = 10 + Math.sin(time * 1.5) * 3;
        
        // Concentric space-bending rings expanding outwards
        ctx.strokeStyle = colorTheme === 'gold' ? 'rgba(184, 134, 11, 0.06)' : (colorTheme === 'terracotta' ? 'rgba(222, 100, 60, 0.06)' : 'rgba(0, 180, 200, 0.06)');
        ctx.lineWidth = 1;
        const rippleRadius1 = (Date.now() * 0.04) % 75;
        const rippleRadius2 = ((Date.now() * 0.04) + 37.5) % 75;
        
        ctx.beginPath();
        ctx.arc(well.x, well.y, rippleRadius1, 0, Math.PI * 2);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.arc(well.x, well.y, rippleRadius2, 0, Math.PI * 2);
        ctx.stroke();

        // Accretion disk: Swirling outer ring
        const outerDiskRadius = 16 + Math.sin(time) * 1.5;
        ctx.strokeStyle = colorTheme === 'gold' ? 'rgba(218, 165, 32, 0.45)' : (colorTheme === 'terracotta' ? 'rgba(222, 100, 60, 0.45)' : 'rgba(0, 180, 200, 0.45)');
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(well.x, well.y, outerDiskRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Accretion disk dust sweep (rotating arcs simulating gravitational lensing)
        ctx.strokeStyle = colorTheme === 'gold' ? 'var(--color-brass-light)' : (colorTheme === 'terracotta' ? 'var(--color-clay-light)' : 'hsl(180, 80%, 65%)');
        ctx.lineWidth = 1.5;
        
        ctx.beginPath();
        ctx.arc(well.x, well.y, 22 + Math.cos(time) * 2.5, time, time + Math.PI * 0.7);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(well.x, well.y, 22 + Math.cos(time) * 2.5, time + Math.PI, time + Math.PI * 1.7);
        ctx.stroke();

        // Core Event Horizon (Singularity black center)
        ctx.beginPath();
        ctx.arc(well.x, well.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? '#000000' : 'var(--color-oasis-dark)';
        ctx.fill();
        ctx.strokeStyle = colorTheme === 'gold' ? 'var(--color-brass)' : (colorTheme === 'terracotta' ? 'var(--color-clay)' : 'hsl(180, 70%, 55%)');
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      // 4. Update and Draw Particles
      const activeParticles: Particle[] = [];
      const G = 0.15; // Gravitational constant
      const dt = 1.0 * timeSpeed; // Warped delta time!
      const mouse = mousePosRef.current;

      for (let p of particlesRef.current) {
        if (timeSpeed > 0) {
          let ax = 0;
          let ay = 0;

          // Universal gravitation from active singularities
          gravityWellsRef.current.forEach((well) => {
            const dx = well.x - p.x;
            const dy = well.y - p.y;
            const distSq = dx * dx + dy * dy + 400; // Softening
            const dist = Math.sqrt(distSq);

            const force = (G * well.mass) / distSq;
            ax += (dx / dist) * force;
            ay += (dy / dist) * force;
          });

          // Custom cursor gravity well attraction!
          if (mouse) {
            const dx = mouse.x - p.x;
            const dy = mouse.y - p.y;
            const distSq = dx * dx + dy * dy + 900;
            const dist = Math.sqrt(distSq);
            
            if (dist < 160) { // attract nearby particles
              const force = (0.05 * 250) / distSq;
              ax += (dx / dist) * force;
              ay += (dy / dist) * force;
            }
          }

          // Apply acceleration & velocity
          p.vx += ax * dt;
          p.vy += ay * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;

          p.life += dt;
        }

        // Render particle
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        // Keep particle if inside boundaries and alive
        if (
          p.x >= 0 &&
          p.x <= width &&
          p.y >= 0 &&
          p.y <= height &&
          p.life < p.maxLife
        ) {
          activeParticles.push(p);
        }
      }

      particlesRef.current = activeParticles;
      animationFrameId.current = requestAnimationFrame(updatePhysics);
    };

    updatePhysics();

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [timeSpeed, emitterActive, colorTheme]);

  // Click on canvas to spawn custom singularities!
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    
    // Convert click client coordinates to canvas internal pixel coordinates
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    // Spawn a gravity well!
    gravityWellsRef.current.push({
      x: clickX,
      y: clickY,
      mass: 500 + Math.random() * 400,
    });
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    mousePosRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handleCanvasMouseLeave = () => {
    mousePosRef.current = null;
  };

  const handleClear = () => {
    particlesRef.current = [];
    gravityWellsRef.current = [
      { x: 300, y: 200, mass: 600 }, // Restore central singularity
    ];
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>CHRONO-WARP</h2>
        <p className={styles.subtitle}>Bend gravitational coordinates and warp the velocity of entropy sand grains</p>
      </div>

      <div className="dashboard-grid">
        {/* PHYSICS ENGINE CANVAS */}
        <div className={`parchment-card ${styles.canvasCard}`}>
          <div className={styles.canvasHeader}>
            <h3>Gravity Well Particle Sandbox</h3>
            <button onClick={handleClear} className={styles.clearBtn} title="Reset Entropy">
              <RefreshCw size={14} />
              <span>Reset State</span>
            </button>
          </div>

          <div className={styles.sandboxContainer}>
            <canvas
              ref={canvasRef}
              width={600}
              height={400}
              onClick={handleCanvasClick}
              onMouseMove={handleCanvasMouseMove}
              onMouseLeave={handleCanvasMouseLeave}
              className={styles.canvas}
            />

            {/* Click assistance hint */}
            <div className={styles.canvasOverlayHint}>
              <HelpCircle size={14} />
              <span>Click sandbox to spawn active gravity wells</span>
            </div>
          </div>
        </div>

        {/* TIME CONTROLS PANEL */}
        <div className={`parchment-card ${styles.controlsCard}`}>
          <h3>Temporal Relativistics</h3>
          <p className={styles.cardDesc}>
            Slide the dial to dilate the velocity of physical frames. At 0.0x, time freezes. At 5.0x, kinetic loops accelerate into permanent closed timelines.
          </p>

          {/* Time speed slider */}
          <div className={styles.metricSection}>
            <div className={styles.metricLabelRow}>
              <span>Time Dilation (dt)</span>
              <span className={styles.dilationValue}>
                {timeSpeed === 0 ? 'FROZEN (0.0x)' : `${timeSpeed.toFixed(1)}x Velocity`}
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="5.0"
              step="0.1"
              value={timeSpeed}
              onChange={(e) => setTimeSpeed(parseFloat(e.target.value))}
              className={styles.dilationSlider}
            />
            <div className={styles.dilationMarkers}>
              <span>0.0x (Freeze)</span>
              <span>1.0x (Normal)</span>
              <span>3.0x</span>
              <span>5.0x (Warp)</span>
            </div>
          </div>

          {/* Theme customizers */}
          <div className={styles.customizersGroup}>
            <div className={styles.selectorSection}>
              <span className={styles.selectorLabel}>Entropy Streams</span>
              <button
                onClick={() => setEmitterActive(!emitterActive)}
                className={`${styles.toggleBtn} ${emitterActive ? styles.activeToggle : ''}`}
              >
                {emitterActive ? <Play size={14} /> : <Pause size={14} />}
                <span>{emitterActive ? 'Flow Active' : 'Flow Suspended'}</span>
              </button>
            </div>

            <div className={styles.selectorSection}>
              <span className={styles.selectorLabel}>Sand Grains Theme</span>
              <div className={styles.themesRow}>
                <button
                  onClick={() => setColorTheme('gold')}
                  className={`${styles.themeBtn} ${colorTheme === 'gold' ? styles.activeThemeGold : ''}`}
                >
                  Golden Sand
                </button>
                <button
                  onClick={() => setColorTheme('terracotta')}
                  className={`${styles.themeBtn} ${colorTheme === 'terracotta' ? styles.activeThemeClay : ''}`}
                >
                  Clay Fire
                </button>
                <button
                  onClick={() => setColorTheme('oasis')}
                  className={`${styles.themeBtn} ${colorTheme === 'oasis' ? styles.activeThemeTeal : ''}`}
                >
                  Oasis Cyan
                </button>
              </div>
            </div>
          </div>

          <div className={styles.infoAlert}>
            <AlertCircle size={14} className={styles.alertIcon} />
            <span>Gravitational vectors alter space-time curvature, causing sand grains to form orbital rings resembling planetary accretion disks.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

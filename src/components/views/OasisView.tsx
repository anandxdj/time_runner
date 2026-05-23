'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX, Sparkles, ShieldAlert } from 'lucide-react';
import { useTimer } from '@/hooks/useTimer';
import { ambientSynth } from '@/utils/ambientSynth';
import styles from './OasisView.module.css';

type FocusMode = 'focus' | 'shortBreak' | 'longBreak';

export default function OasisView() {
  const [activeMode, setActiveMode] = useState<FocusMode>('focus');
  const [windActive, setWindActive] = useState(false);
  const [windVolume, setWindVolume] = useState(0.35);
  const [audioInitialized, setAudioInitialized] = useState(false);

  // Time configurations
  const modeDurations = {
    focus: 25 * 60, // 25 minutes
    shortBreak: 5 * 60, // 5 minutes
    longBreak: 15 * 60, // 15 minutes
  };

  // Sound triggers
  const handleComplete = () => {
    // Ring the bowl when focus cycle completes!
    ambientSynth.playBowl(220); // A beautiful A3 pitch bowl
  };

  const { timeLeft, duration, isRunning, start, pause, reset } = useTimer(
    modeDurations[activeMode],
    handleComplete
  );

  const handleModeChange = (mode: FocusMode) => {
    setActiveMode(mode);
    reset(modeDurations[mode]);
  };

  // Sound synthesis wind triggers
  const toggleWind = () => {
    if (!audioInitialized) {
      ambientSynth.init();
      setAudioInitialized(true);
    }

    if (windActive) {
      ambientSynth.stopWind();
      setWindActive(false);
    } else {
      ambientSynth.startWind();
      ambientSynth.setWindVolume(windVolume);
      setWindActive(true);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setWindVolume(vol);
    if (windActive) {
      ambientSynth.setWindVolume(vol);
    }
  };

  const playSingingBowl = (pitch: number) => {
    if (!audioInitialized) {
      ambientSynth.init();
      setAudioInitialized(true);
    }
    ambientSynth.playBowl(pitch);
  };

  // Format countdown text: MM:SS
  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Canvas particle background drift representing slow sand tick falling
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Array<{ x: number; y: number; vy: number; vx: number; size: number; opacity: number }>>([]);

  const isRunningRef = useRef(isRunning);
  const timeLeftRef = useRef(timeLeft);
  const durationRef = useRef(duration);

  isRunningRef.current = isRunning;
  timeLeftRef.current = timeLeft;
  durationRef.current = duration;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const resizeCanvas = () => {
      if (!canvas) return;
      const rect = canvas.parentElement?.getBoundingClientRect();
      canvas.width = rect?.width || 350;
      canvas.height = rect?.height || 420;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Initial particles
    particlesRef.current = Array.from({ length: 30 }).map(() => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vy: 0.15 + Math.random() * 0.25,
      vx: (Math.random() - 0.5) * 0.08,
      size: 0.8 + Math.random() * 1.6,
      opacity: 0.08 + Math.random() * 0.32,
    }));

    const drawParticles = () => {
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const currentDuration = durationRef.current;
      const currentTimeLeft = timeLeftRef.current;
      const currentIsRunning = isRunningRef.current;

      // Accelerate falling sand particles as Pomodoro countdown reaches 0
      const ratio = currentDuration > 0 ? (currentTimeLeft / currentDuration) : 1;
      const progressCoeff = 1.0 + (1.0 - ratio) * 2.8; // up to 3.8x speed boost

      // Spark sand birth
      if (Math.random() > 0.94 && particlesRef.current.length < 50) {
        particlesRef.current.push({
          x: Math.random() * canvas.width,
          y: -10,
          vy: 0.15 + Math.random() * 0.25,
          vx: (Math.random() - 0.5) * 0.08,
          size: 0.8 + Math.random() * 1.6,
          opacity: 0.08 + Math.random() * 0.32,
        });
      }

      const activeParticles = [];
      for (let p of particlesRef.current) {
        p.y += p.vy * (currentIsRunning ? progressCoeff : 0.45);
        p.x += p.vx;

        ctx.fillStyle = `rgba(184, 134, 11, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();

        if (p.y < canvas.height + 10 && p.x >= 0 && p.x <= canvas.width) {
          activeParticles.push(p);
        }
      }
      particlesRef.current = activeParticles;
      animId = requestAnimationFrame(drawParticles);
    };

    drawParticles();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animId);
    };
  }, []);

  // Radial progress calculations
  const progressPercent = (timeLeft / duration) * 100;
  const strokeDashoffset = 280 - (280 * progressPercent) / 100;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>TEMPORAL OASIS</h2>
        <p className={styles.subtitle}>Calibrate your sensory baseline inside the shifting dunes</p>
      </div>

      <div className="dashboard-grid">
        {/* FOCUS TIMER CARD */}
        <div className={`parchment-card ${styles.timerCard} ${isRunning ? styles.timerCardActive : ''}`}>
          {/* Drifting sand grains backdrop */}
          <canvas ref={canvasRef} className={styles.particleBackground} />
          <img 
            src="/skeleton_focus.png" 
            className={`theme-skeleton-overlay animate-skeleton-meditate ${isRunning ? styles.meditatingActive : ''}`} 
            alt="" 
          />

          {/* Mode selectors */}
          <div className={styles.modeTabs}>
            <button
              onClick={() => handleModeChange('focus')}
              className={`${styles.tabBtn} ${activeMode === 'focus' ? styles.activeTab : ''}`}
            >
              Zen Focus
            </button>
            <button
              onClick={() => handleModeChange('shortBreak')}
              className={`${styles.tabBtn} ${activeMode === 'shortBreak' ? styles.activeTab : ''}`}
            >
              Short Break
            </button>
            <button
              onClick={() => handleModeChange('longBreak')}
              className={`${styles.tabBtn} ${activeMode === 'longBreak' ? styles.activeTab : ''}`}
            >
              Long Break
            </button>
          </div>

          <div className={styles.timerDisplayContainer}>
            {/* Visual focus ring dial */}
            <div className={styles.dialWrapper}>
              <svg className={styles.dialSvg} viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" className={styles.dialTrack} />
                <circle
                  cx="50"
                  cy="50"
                  r="45"
                  className={styles.dialProgress}
                  strokeDasharray="280"
                  strokeDashoffset={strokeDashoffset}
                  transform="rotate(-90, 50, 50)"
                />
              </svg>
              {/* Ripple Ring Wave overlay */}
              {isRunning && (
                <div className={`${styles.rippleWave} ${styles.rippleWave1}`} />
              )}
              {isRunning && (
                <div className={`${styles.rippleWave} ${styles.rippleWave2}`} />
              )}
              <div className={styles.timeValue}>
                {formatCountdown(timeLeft)}
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className={styles.controlsRow}>
            {isRunning ? (
              <button onClick={pause} className={`${styles.btn} ${styles.btnPause}`}>
                <Pause size={18} />
                <span>Pause</span>
              </button>
            ) : (
              <button onClick={start} className={`${styles.btn} ${styles.btnStart}`}>
                <Play size={18} />
                <span>Start Session</span>
              </button>
            )}
            <button onClick={() => reset(modeDurations[activeMode])} className={`${styles.btn} ${styles.btnReset}`}>
              <RotateCcw size={18} />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* SOUNDSCAPE SYNTH CARD */}
        <div className={`parchment-card ${styles.synthCard}`}>
          <img src="/skeleton_synth.png" className="theme-skeleton-overlay animate-skeleton-float" alt="" />
          <div className={styles.synthHeader}>
            <h3>Dune Wind Synthesizer</h3>
            <span className={styles.subtext}>Synthesized via Native Web Audio</span>
          </div>

          <p className={styles.synthDesc}>
            Synthesize continuous acoustic desert winds and deep singing bowls directly in your browser. Creates sensory masking to enhance focus.
          </p>

          {/* Wind controller */}
          <div className={styles.synthWidget}>
            <div className={styles.widgetHeader}>
              <span className={styles.widgetTitle}>Whistling Sand Wind</span>
              <button
                onClick={toggleWind}
                className={`${styles.audioToggle} ${windActive ? styles.audioActive : ''}`}
              >
                {windActive ? <Volume2 size={16} /> : <VolumeX size={16} />}
                <span>{windActive ? 'Mute' : 'Synthesize'}</span>
              </button>
            </div>

            <div className={styles.sliderContainer}>
              <span className={styles.volumeIcon}>
                <VolumeX size={14} />
              </span>
              <input
                type="range"
                min="0.0"
                max="0.8"
                step="0.01"
                value={windVolume}
                onChange={handleVolumeChange}
                className={styles.volumeSlider}
              />
              <span className={styles.volumeIcon}>
                <Volume2 size={14} />
              </span>
            </div>
          </div>

          {/* Bell bowl controllers */}
          <div className={styles.bowlsSection}>
            <span className={styles.widgetTitle}>Tibetan Singing Bowls</span>
            <div className={styles.bowlsGrid}>
              <button onClick={() => playSingingBowl(144)} className={styles.bowlBtn}>
                <Sparkles size={16} className={styles.bowlIcon} />
                <span className={styles.bowlLabel}>Deep D2 (144Hz)</span>
              </button>
              <button onClick={() => playSingingBowl(216)} className={styles.bowlBtn}>
                <Sparkles size={16} className={styles.bowlIcon} />
                <span className={styles.bowlLabel}>Meditation A3 (216Hz)</span>
              </button>
              <button onClick={() => playSingingBowl(288)} className={styles.bowlBtn}>
                <Sparkles size={16} className={styles.bowlIcon} />
                <span className={styles.bowlLabel}>Harmonic D4 (288Hz)</span>
              </button>
            </div>
          </div>

          {/* Browser Compliance Info */}
          <div className={styles.infoAlert}>
            <ShieldAlert size={14} className={styles.alertIcon} />
            <span>Audio context activates on user interaction to comply with modern browser autoplay settings.</span>
          </div>
        </div>
      </div>
    </div>
  );
}

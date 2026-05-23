'use client';

import React, { useEffect, useState } from 'react';
import styles from './SandTransition.module.css';

interface SandTransitionProps {
  trigger: string; // The active tab name
  onMidpoint: (newTab: string) => void; // Triggered when screen is fully covered
}

interface Sparkle {
  id: number;
  x: number;
  y: number;
  size: number;
  speed: number;
  delay: number;
  opacity: number;
}

export default function SandTransition({ trigger, onMidpoint }: SandTransitionProps) {
  const [currentTab, setCurrentTab] = useState(trigger);
  const [targetTab, setTargetTab] = useState<string | null>(null);
  const [animationState, setAnimationState] = useState<'idle' | 'covering' | 'uncovering'>('idle');
  const [sparkles, setSparkles] = useState<Sparkle[]>([]);

  useEffect(() => {
    // If the trigger tab changes, start the transition
    if (trigger !== currentTab && animationState === 'idle') {
      setTargetTab(trigger);
      setAnimationState('covering');

      // Generate random gold sparkles for the transition wind
      const newSparkles = Array.from({ length: 35 }).map((_, i) => ({
        id: i,
        x: Math.random() * 100, // percentage x start
        y: Math.random() * 100, // percentage y
        size: 2 + Math.random() * 4,
        speed: 1.5 + Math.random() * 2, // speed multiplier
        delay: Math.random() * 0.4, // delayed birth
        opacity: 0.3 + Math.random() * 0.7,
      }));
      setSparkles(newSparkles);
    }
  }, [trigger, currentTab, animationState]);

  const handleCoverEnd = () => {
    if (animationState === 'covering' && targetTab) {
      // We are fully covered! Swap the tab content now
      onMidpoint(targetTab);
      setCurrentTab(targetTab);
      setAnimationState('uncovering');
    }
  };

  const handleUncoverEnd = () => {
    if (animationState === 'uncovering') {
      setTargetTab(null);
      setAnimationState('idle');
      setSparkles([]);
    }
  };

  if (animationState === 'idle') return null;

  return (
    <div className={styles.transitionOverlay}>
      {/* Sparkle Sand Dust Particles */}
      <div className={styles.sparkleContainer}>
        {sparkles.map((sp) => (
          <div
            key={sp.id}
            className={`${styles.sparkle} ${
              animationState === 'covering' ? styles.sparkleIn : styles.sparkleOut
            }`}
            style={{
              left: `${sp.x}%`,
              top: `${sp.y}%`,
              width: `${sp.size}px`,
              height: `${sp.size}px`,
              opacity: sp.opacity,
              animationDelay: `${sp.delay}s`,
              animationDuration: `${1.2 / sp.speed}s`,
              '--drift-x': `-${150 + Math.random() * 100}px`,
              '--drift-y': `${(Math.random() - 0.5) * 80}px`,
            } as React.CSSProperties}
          />
        ))}
      </div>

      {/* Layer 1: Terracotta Clay Dune (Bottom/Fastest) */}
      <div
        className={`${styles.duneLayer} ${styles.clayLayer} ${
          animationState === 'covering' ? styles.coverIn1 : styles.coverOut1
        }`}
      >
        <div className={styles.waveWrapper}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={styles.svgWave}>
            <path d="M 100 0 C 30 10, 10 40, 100 100 Z" fill="var(--color-clay)" />
          </svg>
        </div>
        <div className={styles.solidFillerClay} />
      </div>

      {/* Layer 2: Shimmering Brass Dune (Middle) */}
      <div
        className={`${styles.duneLayer} ${styles.brassLayer} ${
          animationState === 'covering' ? styles.coverIn2 : styles.coverOut2
        }`}
      >
        <div className={styles.waveWrapper}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={styles.svgWave}>
            <path d="M 100 0 C 45 20, 20 60, 100 100 Z" fill="var(--color-brass)" />
          </svg>
        </div>
        <div className={styles.solidFillerBrass} />
      </div>

      {/* Layer 3: Main Sands Dune (Top/Slowest, controls midpoint callback) */}
      <div
        className={`${styles.duneLayer} ${styles.sandLayer} ${
          animationState === 'covering' ? styles.coverIn3 : styles.coverOut3
        }`}
        onAnimationEnd={(e) => {
          // Trigger midpoint only when the final overlay covers the screen
          if (e.animationName.includes('coverInSand')) {
            handleCoverEnd();
          } else if (e.animationName.includes('coverOutSand')) {
            handleUncoverEnd();
          }
        }}
      >
        <div className={styles.waveWrapper}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={styles.svgWave}>
            <path d="M 100 0 C 60 30, 30 80, 100 100 Z" fill="var(--bg-sand-dark)" />
          </svg>
        </div>
        <div className={styles.solidFillerSand} />
      </div>
    </div>
  );
}


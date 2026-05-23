'use client';

import React, { useState, useMemo } from 'react';
import { Sun, Moon, Globe, Sunrise, Sunset } from 'lucide-react';
import styles from './AstroHorizonView.module.css';

interface CityTimezone {
  name: string;
  offset: number; // Offset in hours relative to selected time (GMT)
  country: string;
  landmark: string;
}

export default function AstroHorizonView() {
  const [selectedHour, setSelectedHour] = useState(12); // Default to Noon
  const [isDragging, setIsDragging] = useState(false);

  // Cities around the globe with historical significance
  const cities = useMemo<CityTimezone[]>(() => [
    { name: 'Cairo', offset: 2, country: 'Egypt', landmark: 'Giza Necropolis' },
    { name: 'Tokyo', offset: 9, country: 'Japan', landmark: 'Sensō-ji Temple' },
    { name: 'London', offset: 0, country: 'United Kingdom', landmark: 'Stonehenge' },
    { name: 'New York', offset: -5, country: 'United States', landmark: 'Manhattan Grid' },
  ], []);

  // Compute daylight phase name based on 24h hour
  const getDaylightPhase = (h: number) => {
    const hour = (h + 24) % 24;
    if (hour >= 22 || hour < 4) return { name: 'Midnight', isDay: false, color: 'var(--color-oasis-light)' };
    if (hour >= 4 && hour < 6) return { name: 'Dawn Whisper', isDay: false, color: 'var(--color-clay)' };
    if (hour >= 6 && hour < 8) return { name: 'Golden Hour (Sunrise)', isDay: true, color: 'var(--color-brass)' };
    if (hour >= 8 && hour < 17) return { name: 'Desert Meridian', isDay: true, color: 'var(--color-brass-light)' };
    if (hour >= 17 && hour < 19) return { name: 'Terracotta Sunset', isDay: true, color: 'var(--color-clay)' };
    if (hour >= 19 && hour < 22) return { name: 'Blue Hour Dusk', isDay: false, color: 'var(--color-brass-dark)' };
    return { name: 'Daylight', isDay: true, color: 'var(--color-brass)' };
  };

  // Convert hour [0, 24] to visual background gradient representing sky
  const getSkyGradient = (h: number) => {
    if (h >= 0 && h < 4) {
      return 'linear-gradient(180deg, hsl(240, 45%, 4%) 0%, hsl(260, 30%, 8%) 100%)';
    }
    if (h >= 4 && h < 6) {
      return 'linear-gradient(180deg, hsl(18, 50%, 15%) 0%, hsl(280, 35%, 12%) 100%)';
    }
    if (h >= 6 && h < 8) {
      return 'linear-gradient(180deg, hsl(24, 75%, 45%) 0%, hsl(38, 55%, 65%) 100%)';
    }
    if (h >= 8 && h < 17) {
      return 'linear-gradient(180deg, hsl(205, 80%, 45%) 0%, hsl(36, 40%, 94%) 100%)';
    }
    if (h >= 17 && h < 19) {
      return 'linear-gradient(180deg, hsl(18, 65%, 40%) 0%, hsl(38, 50%, 65%) 100%)';
    }
    if (h >= 19 && h < 22) {
      return 'linear-gradient(180deg, hsl(260, 40%, 15%) 0%, hsl(20, 40%, 12%) 100%)';
    }
    return 'linear-gradient(180deg, hsl(240, 45%, 4%) 0%, hsl(260, 30%, 8%) 100%)';
  };

  // Calculate Sun position along parabolic arc
  const sunPosition = useMemo(() => {
    const xPercent = (selectedHour / 24) * 100;
    
    // Parabolic path peak at x = 50%, y = 15%
    const centerX = 50;
    const peakY = 15;
    const endY = 85;
    
    const scale = (endY - peakY) / Math.pow(centerX, 2);
    const yPercent = peakY + Math.pow(xPercent - centerX, 2) * scale;
    
    return { x: xPercent, y: yPercent };
  }, [selectedHour]);

  // Adjust time text formatting
  const formatHourString = (decimalHour: number) => {
    const h = Math.floor(decimalHour % 24);
    const m = Math.floor((decimalHour * 60) % 60);
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
  };

  // Drag directly on the sky viewport to shift hour orbitally
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateHourFromPointer(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateHourFromPointer(e);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(false);
  };

  const updateHourFromPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(100, (x / rect.width) * 100));
    const newHour = Math.min(23.99, (pct / 100) * 24);
    setSelectedHour(newHour);
  };

  // Atmosphere glow color template
  const getAmbientFilter = (h: number) => {
    if (h >= 4 && h < 6) return 'rgba(222, 100, 60, 0.2)'; // Sunrise warm
    if (h >= 6 && h < 8) return 'rgba(218, 165, 32, 0.25)'; // Golden Sunrise
    if (h >= 8 && h < 17) return 'rgba(184, 134, 11, 0.08)'; // Bright noon
    if (h >= 17 && h < 19) return 'rgba(222, 100, 60, 0.3)'; // Terracotta Sunset
    if (h >= 19 && h < 22) return 'rgba(42, 60, 150, 0.2)'; // Blue Dusk
    return 'rgba(20, 20, 45, 0.4)'; // Moonlight Dark Starry Night
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>ASTRO-HORIZON</h2>
        <p className={styles.subtitle}>Drag the sun/moon directly along the orbital path to convert metropolises timezone lines</p>
      </div>

      <div className="dashboard-grid">
        {/* SOLAR HORIZON VIEWPORT */}
        <div 
          className={`parchment-card ${styles.solarCard}`}
          style={{
            boxShadow: `var(--shadow-soft), 0 0 35px ${getAmbientFilter(selectedHour)}`,
            border: `1px solid ${selectedHour >= 6 && selectedHour < 18 ? 'rgba(218, 165, 32, 0.2)' : 'rgba(120, 150, 190, 0.15)'}`
          }}
        >
          <img src="/skeleton_space.png" className="theme-skeleton-overlay animate-skeleton-float" alt="" />
          <div className={styles.solarHeader}>
            <h3>Solar Arc Trajectory</h3>
            <span className={styles.solarPhase} style={{ color: getDaylightPhase(selectedHour).color }}>
              {getDaylightPhase(selectedHour).name}
            </span>
          </div>

          {/* Dynamic Sky Shield with Direct Drag/Pointer Events */}
          <div 
            className={`${styles.skyViewport} ${isDragging ? styles.grabbingSky : ''}`} 
            style={{ backgroundImage: getSkyGradient(selectedHour) }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            {/* Stars Overlay (Visible at night) */}
            {(selectedHour < 6 || selectedHour >= 19) && (
              <div className={styles.starsMatrix} />
            )}

            {/* Path Arc Line */}
            <svg className={styles.pathSvg} viewBox="0 0 100 100" preserveAspectRatio="none">
              {/* Parabolic path */}
              <path 
                d="M 0 85 Q 50 -10, 100 85" 
                fill="none" 
                className={styles.arcPath}
                strokeDasharray="4, 3"
              />
              {/* Horizon dune line vector inside sky */}
              <path 
                d="M 0 90 Q 30 75, 60 92 T 100 88 L 100 100 L 0 100 Z" 
                className={styles.duneVector}
              />
            </svg>

            {/* Floating Celestial Body (Sun or Moon) with Pulsing Glow Coronas */}
            <div 
              className={styles.celestialObject}
              style={{ left: `${sunPosition.x}%`, top: `${sunPosition.y}%` }}
            >
              {selectedHour >= 6 && selectedHour < 18 ? (
                <div className={styles.sunGlow}>
                  <Sun className={styles.sunIcon} />
                </div>
              ) : (
                <div className={styles.moonGlow}>
                  <Moon className={styles.moonIcon} />
                </div>
              )}
            </div>

            {/* Dawn/Sunset indicators */}
            <div className={styles.horizonIndicators}>
              <div className={styles.horizonIndicator}>
                <Sunrise size={14} />
                <span>6:00 (Dawn)</span>
              </div>
              <div className={styles.horizonIndicator}>
                <Sunset size={14} />
                <span>18:00 (Sunset)</span>
              </div>
            </div>
          </div>

          {/* Time Dial Slider controller */}
          <div className={styles.sliderControl}>
            <div className={styles.sliderLabelRow}>
              <span>Adjust Astral Hour</span>
              <span className={styles.activeHour}>{formatHourString(selectedHour)} GMT</span>
            </div>
            <input
              type="range"
              min="0"
              max="23.99"
              step="0.05"
              value={selectedHour}
              onChange={(e) => setSelectedHour(parseFloat(e.target.value))}
              className={styles.hourSlider}
            />
            <div className={styles.sliderMarkers}>
              <span>0h</span>
              <span>6h</span>
              <span>12h (Noon)</span>
              <span>18h</span>
              <span>24h</span>
            </div>
          </div>
        </div>

        {/* TIMEZONE CONVERTER PANEL */}
        <div className={`parchment-card ${styles.timezoneCard}`}>
          <img src="/skeleton_astro.png" className="theme-skeleton-overlay animate-skeleton-space" alt="" />
          <div className={styles.timezoneHeader}>
            <Globe size={18} className={styles.globeIcon} />
            <h3>Astral Global Alignments</h3>
          </div>
          <p className={styles.timezoneDesc}>
            Inspect dynamic daylight phases and relative solar hour alignments across historic global coordinates.
          </p>

          <div className={styles.citiesGrid}>
            {cities.map((city) => {
              const cityLocalHour = (selectedHour + city.offset + 24) % 24;
              const phase = getDaylightPhase(cityLocalHour);

              return (
                <div key={city.name} className={styles.cityCard}>
                  <div className={styles.cityMainInfo}>
                    <div>
                      <h4 className={styles.cityName}>{city.name}</h4>
                      <span className={styles.cityCountry}>{city.country}</span>
                    </div>
                    <div className={styles.cityTime}>
                      {formatHourString(cityLocalHour)}
                    </div>
                  </div>
                  <div className={styles.cityDetails}>
                    <span className={styles.cityLandmark}>{city.landmark}</span>
                    <span 
                      className={styles.cityPhaseBadge}
                      style={{ 
                        backgroundColor: phase.isDay ? 'var(--color-brass-glow)' : 'var(--color-oasis-glass-hover)',
                        color: phase.isDay ? 'var(--color-brass-dark)' : 'var(--color-oasis-muted)',
                        borderColor: phase.isDay ? 'var(--color-brass)' : 'var(--border-sand)'
                      }}
                    >
                      {phase.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

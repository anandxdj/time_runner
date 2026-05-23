'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Calendar, User, Compass, HelpCircle, BookOpen, Activity, X } from 'lucide-react';
import styles from './LifeGridView.module.css';

interface Epoch {
  name: string;
  startAge: number;
  endAge: number;
  desc: string;
  tag: string;
  index: number;
}

const EPOCHS: Epoch[] = [
  {
    name: 'Infancy & Childhood',
    startAge: 0,
    endAge: 12,
    desc: 'The formative horizon, learning the rhythms of the world.',
    tag: 'Ages 0 - 12',
    index: 0
  },
  {
    name: 'Youth & Exploration',
    startAge: 12,
    endAge: 25,
    desc: 'Shifting sands of identity, education, and raw adventure.',
    tag: 'Ages 12 - 25',
    index: 1
  },
  {
    name: 'The Golden Meridian',
    startAge: 25,
    endAge: 45,
    desc: 'Peak agency—carving careers, solidifying paths, and establishing roots.',
    tag: 'Ages 25 - 45',
    index: 2
  },
  {
    name: 'Autumn Wisdom',
    startAge: 45,
    endAge: 65,
    desc: 'Synthesis of knowledge, leading others, and mentoring future seeds.',
    tag: 'Ages 45 - 65',
    index: 3
  },
  {
    name: 'Sunset Serenity',
    startAge: 65,
    endAge: 80,
    desc: 'Harvesting legacy, peace, deep reflection, and celestial alignment.',
    tag: 'Ages 65 - 80',
    index: 4
  }
];

const getEpochIndexForAge = (age: number) => {
  const idx = EPOCHS.findIndex(e => age >= e.startAge && age < e.endAge);
  return idx !== -1 ? idx : EPOCHS.length - 1;
};

// Build a flat lookup for epoch index per year column (0-79)
const EPOCH_LOOKUP = new Uint8Array(80);
for (let i = 0; i < 80; i++) {
  EPOCH_LOOKUP[i] = getEpochIndexForAge(i);
}

// Decade roman numeral mapping
const DECADE_ROMANS: Record<number, string> = {
  0: 'I', 10: 'X', 20: 'XX', 30: 'XXX', 40: 'XL', 50: 'L', 60: 'LX', 70: 'LXX'
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const COLUMNS = 80;
const ROWS = 52;

// ===== Canvas Grid Component =====
interface LifeCanvasGridProps {
  weeksLived: number;
  hoveredEpochIndex: number | null;
  onCellHover: (colIdx: number, rowIdx: number) => void;
  onCellLeave: () => void;
}

// Resolve a CSS variable to a concrete color string
function resolveCSSVar(el: HTMLElement, varName: string): string {
  const style = getComputedStyle(el);
  return style.getPropertyValue(varName).trim() || '#888';
}

const LifeCanvasGrid = React.memo(function LifeCanvasGrid({
  weeksLived,
  hoveredEpochIndex,
  onCellHover,
  onCellLeave,
}: LifeCanvasGridProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rafHoverRef = useRef<number | null>(null);

  // Layout constants (in CSS pixels — we scale for DPR internally)
  const CELL_SIZE = 8;
  const CELL_GAP = 3;
  const DECADE_SPACER_WIDTH = 26; // width of the decade divider column
  const COL_LABEL_HEIGHT = 18; // space above grid for year labels
  const CELL_STEP = CELL_SIZE + CELL_GAP;

  // Compute column X positions accounting for decade spacers
  const colPositions = useMemo(() => {
    const positions: number[] = [];
    let x = 0;
    for (let col = 0; col < COLUMNS; col++) {
      if (col > 0 && col % 10 === 0) {
        x += DECADE_SPACER_WIDTH;
      }
      positions.push(x);
      x += CELL_STEP;
    }
    return positions;
  }, []);

  const totalWidth = colPositions[COLUMNS - 1] + CELL_SIZE + 2;
  const totalHeight = COL_LABEL_HEIGHT + ROWS * CELL_STEP + 2;

  // Resolve theme colors once per render cycle
  const colorsRef = useRef<{
    epochColors: string[];
    epochBgColors: string[];
    clayColor: string;
    clayLightColor: string;
    borderColor: string;
    mutedColor: string;
    brassGlowColor: string;
  } | null>(null);

  const resolveColors = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    colorsRef.current = {
      epochColors: Array.from({ length: 5 }, (_, i) => resolveCSSVar(el, `--color-epoch-${i}`)),
      epochBgColors: Array.from({ length: 5 }, (_, i) => resolveCSSVar(el, `--color-epoch-bg-${i}`)),
      clayColor: resolveCSSVar(el, '--color-clay'),
      clayLightColor: resolveCSSVar(el, '--color-clay-light'),
      borderColor: resolveCSSVar(el, '--border-sand'),
      mutedColor: resolveCSSVar(el, '--color-oasis-muted'),
      brassGlowColor: resolveCSSVar(el, '--color-brass-glow'),
    };
  }, []);

  // ===== Draw the full grid =====
  const drawGrid = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const colors = colorsRef.current;
    if (!colors) return;

    const dpr = window.devicePixelRatio || 1;
    const w = totalWidth;
    const h = totalHeight;

    // Set canvas internal resolution for crisp rendering
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    ctx.clearRect(0, 0, w, h);

    // Draw decade spacers and labels
    for (let col = 10; col < COLUMNS; col += 10) {
      const spacerX = colPositions[col] - DECADE_SPACER_WIDTH / 2 - CELL_GAP / 2;

      // Roman numeral label
      const roman = DECADE_ROMANS[col] || '';
      if (roman) {
        ctx.save();
        ctx.font = `800 7px serif`;
        ctx.fillStyle = colors.clayColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(roman, spacerX, 0);
        ctx.restore();
      }

      // Vertical gradient line
      const lineX = spacerX;
      const lineTop = COL_LABEL_HEIGHT;
      const lineBottom = COL_LABEL_HEIGHT + ROWS * CELL_STEP;
      const grad = ctx.createLinearGradient(lineX, lineTop, lineX, lineBottom);
      grad.addColorStop(0, colors.borderColor);
      grad.addColorStop(0.5, colors.brassGlowColor);
      grad.addColorStop(1, colors.borderColor);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lineX, lineTop);
      ctx.lineTo(lineX, lineBottom);
      ctx.stroke();
    }

    // Year labels at decade boundaries
    for (let col = 10; col < COLUMNS; col += 10) {
      ctx.save();
      ctx.font = `700 6px serif`;
      ctx.fillStyle = colors.mutedColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${col}`, colPositions[col] + CELL_SIZE / 2, COL_LABEL_HEIGHT - 2);
      ctx.restore();
    }

    // Draw cells
    for (let col = 0; col < COLUMNS; col++) {
      const epochIdx = EPOCH_LOOKUP[col];
      const colX = colPositions[col];
      const isEpochHovered = hoveredEpochIndex === epochIdx;

      const epochColor = colors.epochColors[epochIdx];
      const epochBgColor = colors.epochBgColors[epochIdx];

      for (let row = 0; row < ROWS; row++) {
        const weekIndex = col * ROWS + row;
        const isPassed = weekIndex < weeksLived;
        const isCurrent = weekIndex === weeksLived;

        const cellX = colX;
        const cellY = COL_LABEL_HEIGHT + row * CELL_STEP;

        if (isCurrent) {
          // Current week: glowing clay
          ctx.fillStyle = colors.clayColor;
          ctx.shadowColor = colors.clayLightColor;
          ctx.shadowBlur = 8;
          ctx.fillRect(cellX, cellY, CELL_SIZE, CELL_SIZE);
          ctx.shadowBlur = 0;
          // White border
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 1;
          ctx.strokeRect(cellX + 0.5, cellY + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);
        } else if (isPassed) {
          // Lived weeks
          ctx.globalAlpha = isEpochHovered ? 1.0 : 0.95;
          ctx.fillStyle = epochColor;
          ctx.fillRect(cellX, cellY, CELL_SIZE, CELL_SIZE);
          ctx.globalAlpha = 1.0;
        } else {
          // Future weeks
          ctx.globalAlpha = isEpochHovered ? 0.55 : 0.28;
          ctx.fillStyle = epochBgColor;
          ctx.fillRect(cellX, cellY, CELL_SIZE, CELL_SIZE);
          // Subtle border for future cells
          ctx.strokeStyle = colors.borderColor;
          ctx.lineWidth = 0.5;
          ctx.strokeRect(cellX, cellY, CELL_SIZE, CELL_SIZE);
          ctx.globalAlpha = 1.0;
        }
      }
    }
  }, [weeksLived, hoveredEpochIndex, colPositions, totalWidth, totalHeight]);

  // Initial color resolve + draw
  useEffect(() => {
    resolveColors();
    drawGrid();
  }, [resolveColors, drawGrid]);

  // Re-resolve colors on theme changes (MutationObserver on class changes)
  useEffect(() => {
    const observer = new MutationObserver(() => {
      resolveColors();
      drawGrid();
    });
    // Watch the <main> element for class changes (theme switches)
    const mainEl = document.querySelector('main');
    if (mainEl) {
      observer.observe(mainEl, { attributes: true, attributeFilter: ['class'] });
    }
    // Also watch prefers-color-scheme
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => { resolveColors(); drawGrid(); };
    mq.addEventListener('change', handleChange);

    return () => {
      observer.disconnect();
      mq.removeEventListener('change', handleChange);
    };
  }, [resolveColors, drawGrid]);

  // Mouse interaction: convert pixel position to grid cell
  const hitTest = useCallback((clientX: number, clientY: number): { col: number; row: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = totalWidth / rect.width;
    const scaleY = totalHeight / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    const row = Math.floor((y - COL_LABEL_HEIGHT) / CELL_STEP);
    if (row < 0 || row >= ROWS) return null;

    // Binary search for column (since positions are sorted)
    let col = -1;
    for (let c = 0; c < COLUMNS; c++) {
      const cx = colPositions[c];
      if (x >= cx && x <= cx + CELL_SIZE) {
        col = c;
        break;
      }
    }
    if (col < 0) return null;

    return { col, row };
  }, [colPositions, totalWidth, totalHeight]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    // Throttle to rAF
    if (rafHoverRef.current) return;
    rafHoverRef.current = requestAnimationFrame(() => {
      rafHoverRef.current = null;
      const hit = hitTest(e.clientX, e.clientY);
      if (hit) {
        onCellHover(hit.col, hit.row);
      }
    });
  }, [hitTest, onCellHover]);

  const handleMouseLeave = useCallback(() => {
    if (rafHoverRef.current) {
      cancelAnimationFrame(rafHoverRef.current);
      rafHoverRef.current = null;
    }
    onCellLeave();
  }, [onCellLeave]);

  return (
    <div ref={containerRef} className={styles.canvasGridContainer}>
      <canvas
        ref={canvasRef}
        className={styles.lifeCanvas}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ cursor: 'crosshair' }}
      />
    </div>
  );
});

export default function LifeGridView() {
  const [birthdate, setBirthdate] = useState('2000-01-01');
  const [hoveredWeek, setHoveredWeek] = useState<{ age: number; week: number; year: number; epochName: string } | null>(null);
  const [hoveredEpochIndex, setHoveredEpochIndex] = useState<number | null>(null);
  const [showDobModal, setShowDobModal] = useState(true); // Pop up automatically on tab select!

  // Date wizard state
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [selectedYear, setSelectedYear] = useState<number>(2000);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedMonth, setSelectedMonth] = useState<number>(0);

  // Load birthdate from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('aeon-birthdate');
    if (saved) {
      setBirthdate(saved);
      const savedDate = new Date(saved);
      if (!isNaN(savedDate.getTime())) {
        setSelectedYear(savedDate.getFullYear());
        setSelectedDay(savedDate.getDate());
        setSelectedMonth(savedDate.getMonth());
      }
    }
    // Always trigger popup when mounting/clicking Sands of Life tab!
    setShowDobModal(true);
    setWizardStep(1); // Reset to first step on load
  }, []);

  // Calculate life metrics based on birthdate
  const {
    weeksLived,
    totalWeeks,
    percentLived,
    currentAge,
    yearCompletion,
    dayCompletion,
    currentYearDay,
    currentHourTime,
  } = useMemo(() => {
    const totalWeeksVal = 80 * 52; // 80 years
    const birthDateObj = new Date(birthdate);
    const now = new Date();

    // Check for invalid date
    if (isNaN(birthDateObj.getTime())) {
      return {
        weeksLived: 0,
        totalWeeks: totalWeeksVal,
        percentLived: 0,
        currentAge: 0,
        yearCompletion: 0,
        dayCompletion: 0,
        currentYearDay: 0,
        currentHourTime: '',
      };
    }

    // 1. Calculate Weeks Lived
    const diffMs = now.getTime() - birthDateObj.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    const weeksLivedVal = Math.max(0, Math.floor(diffDays / 7));
    const percentLivedVal = Math.min(100, (weeksLivedVal / totalWeeksVal) * 100);
    const currentAgeVal = Math.floor(diffDays / 365.25);

    // 2. Year Progress
    const startOfYear = new Date(now.getFullYear(), 0, 1);
    const diffYearMs = now.getTime() - startOfYear.getTime();
    const currentYearDayVal = Math.floor(diffYearMs / (1000 * 60 * 60 * 24)) + 1;
    const yearCompletionVal = (currentYearDayVal / 365) * 100;

    // 3. Day Progress
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDayMs = now.getTime() - startOfDay.getTime();
    const dayCompletionVal = (diffDayMs / (1000 * 60 * 60 * 24)) * 100;

    const hours = now.getHours().toString().padStart(2, '0');
    const minutes = now.getMinutes().toString().padStart(2, '0');

    return {
      weeksLived: weeksLivedVal,
      totalWeeks: totalWeeksVal,
      percentLived: percentLivedVal,
      currentAge: currentAgeVal,
      yearCompletion: yearCompletionVal,
      dayCompletion: dayCompletionVal,
      currentYearDay: currentYearDayVal,
      currentHourTime: `${hours}:${minutes}`,
    };
  }, [birthdate]);

  const handleCellHover = useCallback((colIndex: number, rowIndex: number) => {
    const age = colIndex;
    const birthYear = new Date(birthdate).getFullYear();
    const year = birthYear + colIndex;
    const epochIdx = EPOCH_LOOKUP[age];
    const epochName = EPOCHS[epochIdx].name;
    setHoveredWeek({ age, week: rowIndex + 1, year, epochName });
  }, [birthdate]);

  const handleCellLeave = useCallback(() => {
    setHoveredWeek(null);
  }, []);

  // Calculate epoch-wise completion metrics
  const epochMetrics = useMemo(() => {
    return EPOCHS.map(epoch => {
      const epochStartWeek = epoch.startAge * 52;
      const epochEndWeek = epoch.endAge * 52;
      const totalEpochWeeks = epochEndWeek - epochStartWeek;
      
      const livedInEpoch = Math.max(0, Math.min(totalEpochWeeks, weeksLived - epochStartWeek));
      const percent = (livedInEpoch / totalEpochWeeks) * 100;
      
      return {
        ...epoch,
        weeksTotal: totalEpochWeeks,
        weeksLived: livedInEpoch,
        percent: Math.min(100, Math.max(0, percent))
      };
    });
  }, [weeksLived]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>SANDS OF LIFE</h1>
        <p className={styles.subtitle}>Tempus Fugit — Inspect the physical distribution of your temporal resources across lifetime epochs</p>
      </div>

      {/* METRICS ROW */}
      <div className="dashboard-grid">
        {/* BIRTHDATE SETTING CARD */}
        <div 
          className={`parchment-card ${styles.configCard}`}
          onClick={() => {
            const currentDate = new Date(birthdate);
            if (!isNaN(currentDate.getTime())) {
              setSelectedYear(currentDate.getFullYear());
              setSelectedDay(currentDate.getDate());
              setSelectedMonth(currentDate.getMonth());
            }
            setWizardStep(1);
            setShowDobModal(true);
          }}
          style={{ cursor: 'pointer' }}
        >
          <img src="/skeleton_config.png" className="theme-skeleton-overlay animate-skeleton-float" alt="" />
          <div className={styles.configHeader}>
            <User size={18} className={styles.icon} />
            <h3>Configure Horizon</h3>
          </div>
          <p className={styles.cardText}>
            Enter your date of birth to calibrate the Sands of Life Grid to your specific temporal epoch.
          </p>
          <div className={styles.inputGroup}>
            <Calendar size={16} className={styles.inputIcon} />
            <input
              type="date"
              value={birthdate}
              readOnly
              className={styles.birthdateInput}
            />
          </div>
          <div className={styles.statsSummary}>
            <div className={styles.statBox}>
              <span className={styles.statLabel}>AGE</span>
              <span className={styles.statValue}>{currentAge} yrs</span>
            </div>
            <div className={styles.statBox}>
              <span className={styles.statLabel}>ALLOCATED WEEKS</span>
              <span className={styles.statValue}>{weeksLived} / {totalWeeks}</span>
            </div>
            <div className={styles.statBox}>
              <span className={styles.statLabel}>LIFE CONSUMED</span>
              <span className={styles.statValue}>{percentLived.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        {/* PROGRESS METERS CARD */}
        <div className={`parchment-card ${styles.progressCard}`}>
          <div className={styles.configHeader}>
            <Activity size={18} className={styles.icon} />
            <h3>Diurnal & Solar Milestones</h3>
          </div>
          <p className={styles.cardText}>Calibrate your active progression inside the current solar year and the present day loop.</p>

          <div className={styles.metersColumn}>
            {/* Year completion */}
            <div className={styles.meterContainer}>
              <div className={styles.meterLabelRow}>
                <span>Current Year Progress</span>
                <span className={styles.percentText}>{yearCompletion.toFixed(1)}%</span>
              </div>
              <div className={styles.progressBarBg}>
                <div 
                  className={styles.progressBarFillYear} 
                  style={{ width: `${yearCompletion}%` }}
                />
              </div>
              <span className={styles.meterSubtext}>Day {currentYearDay} of 365 solar days</span>
            </div>

            {/* Day completion */}
            <div className={styles.meterContainer}>
              <div className={styles.meterLabelRow}>
                <span>Current Day Progress</span>
                <span className={styles.percentText}>{dayCompletion.toFixed(1)}%</span>
              </div>
              <div className={styles.progressBarBg}>
                <div 
                  className={styles.progressBarFillDay} 
                  style={{ width: `${dayCompletion}%` }}
                />
              </div>
              <span className={styles.meterSubtext}>Synced at {currentHourTime} local time</span>
            </div>
          </div>
        </div>
      </div>

      {/* EPOCHS DASHBOARD CARD */}
      <div className={`parchment-card ${styles.epochsCard}`}>
        <div className={styles.epochsCardHeader}>
          <div className={styles.gridTitleWrapper}>
            <BookOpen size={18} className={styles.gridIcon} />
            <h3>Your Lifespan Epochs</h3>
          </div>
          <span className={styles.dashboardSubtitle}>Hover over any epoch card to isolate those years in the grid below</span>
        </div>
        
        <div className={styles.epochsGrid}>
          {epochMetrics.map((epoch, index) => {
            const isLived = epoch.percent >= 100;
            const isActive = epoch.percent > 0 && epoch.percent < 100;
            
            return (
              <div
                key={epoch.name}
                className={`${styles.epochCard} ${isActive ? styles.epochActive : ''} ${isLived ? styles.epochLived : ''} ${hoveredEpochIndex === index ? styles.epochHovered : ''}`}
                onMouseEnter={() => setHoveredEpochIndex(index)}
                onMouseLeave={() => setHoveredEpochIndex(null)}
                style={{ '--epoch-color': `var(--color-epoch-${index})`, '--epoch-bg': `var(--color-epoch-bg-${index})` } as React.CSSProperties}
              >
                <div className={styles.epochMeta}>
                  <span className={styles.epochTag}>{epoch.tag}</span>
                  <span className={styles.epochProgressVal}>{epoch.percent.toFixed(0)}%</span>
                </div>
                <h4 className={styles.epochTitle}>{epoch.name}</h4>
                <p className={styles.epochDesc}>{epoch.desc}</p>
                <div className={styles.epochBarBg}>
                  <div 
                    className={styles.epochBarFill} 
                    style={{ width: `${epoch.percent}%`, backgroundColor: `var(--color-epoch-${index})` }}
                  />
                </div>
                <span className={styles.epochWeeksCount}>
                  {epoch.weeksLived} lived / {epoch.weeksTotal} total weeks
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* LIFE GRID CONTAINER */}
      <div className={`parchment-card ${styles.gridCard}`}>
        <img src="/skeleton_life.png" className="theme-skeleton-overlay animate-skeleton-skate" alt="" />
        <div className={styles.gridHeader}>
          <div className={styles.gridTitleWrapper}>
            <Compass size={18} className={styles.gridIcon} />
            <h3>The Lifespan Dune Matrix (80 Years x 52 Weeks)</h3>
          </div>
          {hoveredWeek ? (
            <div className={styles.tooltipGlow} style={{ borderColor: `var(--color-epoch-${EPOCH_LOOKUP[hoveredWeek.age]})`, boxShadow: `0 0 10px var(--color-epoch-bg-${EPOCH_LOOKUP[hoveredWeek.age]})` }}>
              <span className={styles.tooltipLabel}>INSPECTING:</span>
              <span className={styles.tooltipText} style={{ color: `var(--color-epoch-${EPOCH_LOOKUP[hoveredWeek.age]})` }}>
                Age {hoveredWeek.age} • Wk {hoveredWeek.week} • Yr {hoveredWeek.year} ({hoveredWeek.epochName})
              </span>
            </div>
          ) : (
            <div className={styles.tooltipHint}>
              <HelpCircle size={14} />
              <span>Hover over grains of sand to inspect specific coordinates</span>
            </div>
          )}
        </div>

        {/* THE CORE GRID VIEWPORT — Now a single canvas instead of 4160 DOM elements */}
        <div className={styles.gridWrapper}>
          <div className={styles.gridLabelsY}>
            <span>Wk 1</span>
            <span>Wk 26</span>
            <span>Wk 52</span>
          </div>

          <div className={styles.gridAndLabelX}>
            <LifeCanvasGrid
              weeksLived={weeksLived}
              hoveredEpochIndex={hoveredEpochIndex}
              onCellHover={handleCellHover}
              onCellLeave={handleCellLeave}
            />

            <div className={styles.gridLabelsX}>
              {Array.from({ length: COLUMNS }).map((_, colIdx) => {
                const isDecadeBoundary = colIdx > 0 && colIdx % 10 === 0;
                return (
                  <React.Fragment key={colIdx}>
                    {isDecadeBoundary && (
                      <div className={styles.decadeSpacerLabel} />
                    )}
                    <div className={styles.labelCol}>
                      {colIdx % 10 === 0 && (
                        <span>Year {colIdx}</span>
                      )}
                      {colIdx === 79 && (
                        <span className={styles.lastYearLabel}>Year 80</span>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        {/* Dynamic Legend based on Epochs */}
        <div className={styles.legend}>
          <div className={styles.legendTitle}>EPOCHS MAP:</div>
          <div className={styles.legendGrid}>
            {EPOCHS.map((epoch, index) => (
              <div 
                key={epoch.name} 
                className={`${styles.legendItem} ${hoveredEpochIndex === index ? styles.legendItemHovered : ''}`}
                onMouseEnter={() => setHoveredEpochIndex(index)}
                onMouseLeave={() => setHoveredEpochIndex(null)}
              >
                <div 
                  className={styles.legendBox} 
                  style={{ backgroundColor: `var(--color-epoch-${index})`, borderColor: `var(--color-epoch-${index})` }}
                />
                <span className={styles.legendLabelText}>{epoch.name} ({epoch.tag})</span>
              </div>
            ))}
            <div className={styles.legendItem}>
              <div className={`${styles.legendBox} ${styles.cellCurrent}`} style={{ backgroundColor: 'var(--color-clay)' }} />
              <span className={styles.legendLabelText}>Active Week (Living Spark)</span>
            </div>
          </div>
        </div>
      </div>

      {/* POPUP MODAL FOR DOB CALIBRATION */}
      {showDobModal && (
        <div className={styles.modalOverlay} onClick={() => setShowDobModal(false)}>
          <div 
            className={styles.modalContent} 
            onClick={(e) => e.stopPropagation()}
          >
            <button 
              className={styles.modalCloseBtn} 
              onClick={() => setShowDobModal(false)}
              aria-label="Close modal"
            >
              <X size={18} />
            </button>
            
            <div className={styles.modalHeader}>
              <div className={styles.modalIconWrapper}>
                <Compass className={`${styles.modalIcon} animate-spin-slow`} />
              </div>
              <h2 className={styles.modalTitle}>Calibrate Timeline</h2>
              
              {/* Progress Bar */}
              <div className={styles.wizardProgress}>
                <div className={`${styles.wizardStepIndicator} ${wizardStep >= 1 ? styles.wizardStepActive : ''}`} />
                <div className={`${styles.wizardStepIndicator} ${wizardStep >= 2 ? styles.wizardStepActive : ''}`} />
                <div className={`${styles.wizardStepIndicator} ${wizardStep >= 3 ? styles.wizardStepActive : ''}`} />
              </div>
            </div>

            {/* Selection Summary Display */}
            <div className={styles.wizardSelectionSummary}>
              <span>Year: <span className={styles.wizardSelectionPart}>{selectedYear}</span></span>
              <span>Month: <span className={styles.wizardSelectionPart}>{wizardStep > 1 ? MONTH_NAMES[selectedMonth] : '—'}</span></span>
              <span>Day: <span className={styles.wizardSelectionPart}>{wizardStep > 2 ? selectedDay : '—'}</span></span>
            </div>

            {/* STEP 1: YEAR SELECTOR */}
            {wizardStep === 1 && (
              <div className={styles.modalBody}>
                <p className={styles.modalDesc}>Step 1: Select your year of birth:</p>
                <div className={styles.wizardGridScrollable}>
                  {Array.from({ length: 2026 - 1940 + 1 }, (_, i) => 2026 - i).map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      className={`${styles.wizardItemBtn} ${selectedYear === yr ? styles.wizardItemActive : ''}`}
                      onClick={() => {
                        setSelectedYear(yr);
                        setWizardStep(2);
                      }}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 2: MONTH SELECTOR */}
            {wizardStep === 2 && (
              <div className={styles.modalBody}>
                <p className={styles.modalDesc}>Step 2: Select your month of birth:</p>
                <div className={styles.monthsGrid}>
                  {MONTH_NAMES.map((mName, idx) => (
                    <button
                      key={mName}
                      type="button"
                      className={`${styles.wizardItemBtn} ${selectedMonth === idx ? styles.wizardItemActive : ''}`}
                      onClick={() => {
                        setSelectedMonth(idx);
                        // Dynamic day clamping check: e.g. switching to Feb when selectedDay was 31
                        const maxDays = new Date(selectedYear, idx + 1, 0).getDate();
                        if (selectedDay > maxDays) {
                          setSelectedDay(maxDays);
                        }
                        setWizardStep(3);
                      }}
                    >
                      {mName.substring(0, 3)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* STEP 3: DAY SELECTOR */}
            {wizardStep === 3 && (
              <div className={styles.modalBody}>
                <p className={styles.modalDesc}>Step 3: Select your day of birth:</p>
                <div className={styles.daysGrid}>
                  {Array.from({ length: new Date(selectedYear, selectedMonth + 1, 0).getDate() }, (_, i) => i + 1).map((day) => (
                    <button
                      key={day}
                      type="button"
                      className={`${styles.wizardItemBtn} ${selectedDay === day ? styles.wizardItemActive : ''}`}
                      onClick={() => {
                        setSelectedDay(day);
                      }}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.wizardNavRow}>
              {wizardStep > 1 ? (
                <button
                  type="button"
                  className={styles.wizardBackBtn}
                  onClick={() => setWizardStep((wizardStep - 1) as 1 | 2 | 3)}
                >
                  ← Back to Step {wizardStep - 1}
                </button>
              ) : (
                <button 
                  type="button"
                  className={styles.wizardBackBtn}
                  onClick={() => setShowDobModal(false)}
                >
                  Dismiss
                </button>
              )}

              {wizardStep === 3 && (
                <button 
                  type="button"
                  className={styles.modalBtnPrimary}
                  onClick={() => {
                    const formattedMonth = (selectedMonth + 1).toString().padStart(2, '0');
                    const formattedDay = selectedDay.toString().padStart(2, '0');
                    const finalDateStr = `${selectedYear}-${formattedMonth}-${formattedDay}`;
                    setBirthdate(finalDateStr);
                    localStorage.setItem('aeon-birthdate', finalDateStr);
                    setShowDobModal(false);
                  }}
                  style={{ flex: 'none', width: 'auto', padding: '10px 24px', margin: 0 }}
                >
                  Calibrate Timeline
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

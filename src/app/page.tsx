'use client';

import React, { useState, useEffect } from 'react';
import { 
  Hourglass, 
  Clock, 
  Wind, 
  Calendar, 
  Sun, 
  Menu, 
  X,
  Compass
} from 'lucide-react';
import styles from './page.module.css';
import SandTransition from '@/components/SandTransition';
import ParticleTypography from '@/components/ParticleTypography';

import dynamic from 'next/dynamic';

// Dynamically import views with ssr: false to prevent hydration mismatches
const ChronometerView = dynamic(() => import('@/components/views/ChronometerView'), { ssr: false });
const OasisView = dynamic(() => import('@/components/views/OasisView'), { ssr: false });
const LifeGridView = dynamic(() => import('@/components/views/LifeGridView'), { ssr: false });
const AstroHorizonView = dynamic(() => import('@/components/views/AstroHorizonView'), { ssr: false });


type TabType = 'chronometer' | 'focus' | 'life' | 'astro';

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>('chronometer');
  const [triggerTab, setTriggerTab] = useState<TabType>('chronometer');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Mouse hover glow coordinates listener for every .parchment-card
  useEffect(() => {
    let rafId: number | null = null;

    const handleMouseMove = (e: MouseEvent) => {
      if (rafId !== null) return;
      
      rafId = requestAnimationFrame(() => {
        rafId = null;
        const cards = document.querySelectorAll('.parchment-card');
        cards.forEach((card) => {
          const rect = card.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          (card as HTMLElement).style.setProperty('--mouse-x', `${x}px`);
          (card as HTMLElement).style.setProperty('--mouse-y', `${y}px`);
        });
      });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, []);

  const handleTabChange = (tab: TabType) => {
    if (tab === activeTab) return;
    setTriggerTab(tab);
    setMobileMenuOpen(false);
  };

  const renderActiveView = () => {
    switch (activeTab) {
      case 'chronometer':
        return <ChronometerView />;
      case 'focus':
        return <OasisView />;
      case 'life':
        return <LifeGridView />;
      case 'astro':
        return <AstroHorizonView />;

      default:
        return <ChronometerView />;
    }
  };

  return (
    <main className={`${styles.main} theme-${activeTab}`}>
      {/* Dynamic Sand Dune Transition Overlay */}
      <SandTransition
        trigger={triggerTab}
        onMidpoint={(newTab) => setActiveTab(newTab as TabType)}
      />

      {/* Sidebar Navigation */}
      <aside className={`${styles.sidebar} ${mobileMenuOpen ? styles.sidebarOpen : ''}`}>
        <div className={styles.sidebarHeader}>
          <div className={styles.logoContainer}>
            <Compass className={`${styles.logoIcon} animate-spin-slow`} style={{ flexShrink: 0 }} />
            <span className={styles.logoText}>AEON</span>
          </div>
          <p className={styles.logoSubtitle}>Sands of Time</p>
        </div>

        <nav className={styles.nav}>
          <button
            onClick={() => handleTabChange('chronometer')}
            className={`${styles.navButton} ${triggerTab === 'chronometer' ? styles.active : ''}`}
          >
            <Clock size={20} />
            <span>Chronometer</span>
          </button>
          <button
            onClick={() => handleTabChange('focus')}
            className={`${styles.navButton} ${triggerTab === 'focus' ? styles.active : ''}`}
          >
            <Wind size={20} />
            <span>Temporal Oasis</span>
          </button>
          <button
            onClick={() => handleTabChange('life')}
            className={`${styles.navButton} ${triggerTab === 'life' ? styles.active : ''}`}
          >
            <Calendar size={20} />
            <span>Sands of Life</span>
          </button>
          <button
            onClick={() => handleTabChange('astro')}
            className={`${styles.navButton} ${triggerTab === 'astro' ? styles.active : ''}`}
          >
            <Sun size={20} />
            <span>Astro-Horizon</span>
          </button>

        </nav>

        {/* Decorative Sidebar Hourglass */}
        <div className={styles.decorHourglassContainer}>
          <div className={styles.decorHourglass}>
            <Hourglass className={styles.decorHourglassIcon} />
            <div className={styles.decorTickingSand} />
          </div>
          <p className={styles.decorLabel}>Time is slipping away...</p>
        </div>
      </aside>

      {/* Mobile Toggle Button */}
      <button 
        className={styles.mobileToggle}
        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        aria-label="Toggle Menu"
      >
        {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Overlay to close menu on click */}
      {mobileMenuOpen && (
        <div 
          className={styles.sidebarOverlay} 
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Main Content Workspace Area */}
      <section className={styles.contentArea}>
        <div className={styles.contentScrollContainer}>
          {renderActiveView()}
        </div>
      </section>
    </main>
  );
}

'use client';

import React, { useEffect, useRef, useState } from 'react';

interface ParticleTypographyProps {
  text: string;
  fontSize?: number;
  fontFamily?: string;
  className?: string;
  particleColorVar?: string; // CSS Variable name, e.g. '--color-clay'
  gap?: number; // Pixel sampling gap (lower = higher density)
}

class Particle {
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  vx: number;
  vy: number;
  size: number;
  density: number;
  color: string;

  constructor(x: number, y: number, color: string) {
    // Start at a slightly random position near target to create organic flow on mount
    this.x = x + (Math.random() - 0.5) * 50;
    this.y = y + (Math.random() - 0.5) * 50;
    this.baseX = x;
    this.baseY = y;
    this.vx = 0;
    this.vy = 0;
    this.size = 1.0 + Math.random() * 1.5; // Sand grain sizes
    this.density = (Math.random() * 30) + 15; // Speed factor
    this.color = color;
  }

  update(mouseX: number, mouseY: number, radius: number, isMouseOver: boolean) {
    let dx = mouseX - this.x;
    let dy = mouseY - this.y;
    let distance = Math.sqrt(dx * dx + dy * dy);

    // Spring forces (return to home position)
    let forceDirectionX = this.baseX - this.x;
    let forceDirectionY = this.baseY - this.y;
    
    // spring strength and damping factors
    const springStrength = 0.08;
    const damping = 0.88;

    let ax = forceDirectionX * springStrength;
    let ay = forceDirectionY * springStrength;

    // Repulsion from mouse (only if mouse is in range)
    if (isMouseOver && distance < radius) {
      const force = (radius - distance) / radius; // 0 (far) to 1 (near)
      const angle = Math.atan2(this.y - mouseY, this.x - mouseX);
      const pushForce = force * 6.5; // push strength factor

      // Add push force
      ax += Math.cos(angle) * pushForce;
      ay += Math.sin(angle) * pushForce;
    }

    // Apply acceleration and velocity
    this.vx = (this.vx + ax) * damping;
    this.vy = (this.vy + ay) * damping;

    this.x += this.vx;
    this.y += this.vy;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

export default function ParticleTypography({
  text,
  fontSize = 32,
  fontFamily = "var(--font-serif), 'Cinzel', serif",
  className = '',
  particleColorVar = '--color-clay',
  gap = 4
}: ParticleTypographyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particles = useRef<Particle[]>([]);
  const mouse = useRef({ x: 0, y: 0, radius: 60, active: false });
  const containerRef = useRef<HTMLDivElement | null>(null);

  const isIdleRef = useRef(false);
  const loopRunningRef = useRef(false);
  const animationFrameIdRef = useRef<number | null>(null);
  const renderRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    let lastWidth = 0;
    let lastHeight = 0;

    const initParticles = (w: number, h: number) => {
      // Round sizes and cap to safe limits to prevent massive allocations and out-of-memory issues
      const width = Math.min(Math.round(w), 800);
      const height = Math.min(Math.round(h), 150);

      // Skip initialization if size is 0 or hasn't changed
      if (width === 0 || height === 0) return;
      if (width === lastWidth && height === lastHeight) return;

      lastWidth = width;
      lastHeight = height;

      // Account for high-DPI displays
      const dpr = window.devicePixelRatio || 1;
      
      // We set canvas internal resolution
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);

      // Clear canvas
      ctx.clearRect(0, 0, width, height);

      // Get color value from CSS variable dynamically
      const style = getComputedStyle(canvas);
      const activeColor = style.getPropertyValue(particleColorVar).trim() || 'hsl(18, 55%, 52%)';

      // 1. Offscreen rendering to capture pixel coordinates
      const offscreen = document.createElement('canvas');
      offscreen.width = width;
      offscreen.height = height;
      const octx = offscreen.getContext('2d');
      if (!octx) return;

      // Set typography styling
      octx.fillStyle = '#fff';
      octx.font = `600 ${fontSize}px ${fontFamily}`;
      octx.textAlign = 'left';
      octx.textBaseline = 'middle';
      
      // Draw centered or left aligned text based on layout
      const textWidth = octx.measureText(text).width;
      const startX = Math.max(0, (width - textWidth) / 2);
      const startY = height / 2;
      
      octx.fillText(text, startX, startY);

      // Scan pixel array
      const imgData = octx.getImageData(0, 0, width, height);
      const data = imgData.data;

      // Rebuild particles list
      const newParticles: Particle[] = [];

      // Sample pixels
      for (let y = 0; y < height; y += gap) {
        for (let x = 0; x < width; x += gap) {
          const index = (y * width + x) * 4;
          const alpha = data[index + 3];

          // If the pixel is opaque, spawn a particle
          if (alpha > 128) {
            newParticles.push(new Particle(x, y, activeColor));
          }
        }
      }

      particles.current = newParticles;

      // Wake up render loop to draw new particles
      if (isIdleRef.current || !loopRunningRef.current) {
        isIdleRef.current = false;
        if (!loopRunningRef.current && renderRef.current) {
          loopRunningRef.current = true;
          animationFrameIdRef.current = requestAnimationFrame(renderRef.current);
        }
      }
    };

    // Use ResizeObserver to detect container dimensions dynamically (covers flexbox, mounts, updates)
    const container = containerRef.current;
    let resizeObserver: ResizeObserver | null = null;

    if (container) {
      resizeObserver = new ResizeObserver((entries) => {
        for (let entry of entries) {
          const { width, height } = entry.contentRect;
          if (width > 0 && height > 0) {
            initParticles(width, height);
          }
        }
      });
      resizeObserver.observe(container);
    } else {
      initParticles(130, 40);
    }

    // Animation Loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      let maxVelSq = 0;
      // Update and draw each particle
      particles.current.forEach((p) => {
        p.update(mouse.current.x, mouse.current.y, mouse.current.radius, mouse.current.active);
        p.draw(ctx);
        
        const velSq = p.vx * p.vx + p.vy * p.vy;
        if (velSq > maxVelSq) {
          maxVelSq = velSq;
        }
      });

      // If particles have settled and mouse is not active, stop the animation loop
      if (maxVelSq < 0.001 && !mouse.current.active) {
        loopRunningRef.current = false;
        animationFrameIdRef.current = null;
        isIdleRef.current = true;
        return; // Stop scheduling new frames
      }

      animationFrameIdRef.current = requestAnimationFrame(render);
    };

    renderRef.current = render;
    loopRunningRef.current = true;
    isIdleRef.current = false;
    render();

    return () => {
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
    };
  }, [text, fontSize, fontFamily, particleColorVar, gap]);

  // Mouse event handlers
  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    mouse.current.x = e.clientX - rect.left;
    mouse.current.y = e.clientY - rect.top;
    mouse.current.active = true;

    if (isIdleRef.current || !loopRunningRef.current) {
      isIdleRef.current = false;
      if (!loopRunningRef.current && renderRef.current) {
        loopRunningRef.current = true;
        animationFrameIdRef.current = requestAnimationFrame(renderRef.current);
      }
    }
  };

  const handleMouseLeave = () => {
    mouse.current.active = false;
  };

  return (
    <div
      ref={containerRef}
      className={`relative select-none pointer-events-auto ${className}`}
      style={{ minHeight: `${fontSize * 1.5}px`, width: '100%' }}
    >
      <canvas
        ref={canvasRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className="absolute top-0 left-0 w-full h-full block cursor-default"
      />
    </div>
  );
}

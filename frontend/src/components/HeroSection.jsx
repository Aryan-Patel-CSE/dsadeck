import React, { useEffect, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { ArrowRight, Search, Globe } from 'lucide-react';
import { InteractiveGraphCanvas } from './InteractiveGraphCanvas.jsx';
import { BRAND, SHORTCUT_KBD } from '../utils/brand.js';

export const HeroSection = ({
  sheetCount = 6,
  totalSolved,
  totalProblems,
  streakDays,
  isLive = false,
  onJumpToWorkspace,
  onOpenSearch,
}) => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const heroRef = useRef(null);
  const heroCopyRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && heroCopyRef.current) {
      animate(heroCopyRef.current.querySelectorAll('.hero-reveal'), {
        translateY: [20, 0],
        opacity: [0, 1],
        duration: 640,
        delay: stagger(80, { start: 60 }),
        ease: 'outExpo',
      });
    }
  }, []);

  useEffect(() => {
    let raf = 0;
    const handleScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        const max = Math.max(420, window.innerHeight * 0.72);
        setScrollProgress(Math.max(0, Math.min(1, y / max)));
      });
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const titleScale = 1 - scrollProgress * 0.06;
  const titleShift = scrollProgress * 14;

  return (
    <section className="hero hero-centered" id="overview" ref={heroRef}>
      <InteractiveGraphCanvas containerRef={heroRef} scrollProgress={scrollProgress} />

      <div className="container">
        <div className="hero-center-stack" ref={heroCopyRef}>
          <h1
            className="hero-title hero-reveal"
            style={{
              transform: `translateY(${titleShift.toFixed(1)}px) scale(${titleScale.toFixed(3)})`,
              transformOrigin: 'center top',
            }}
          >
            <span className="hero-line-mask">
              <span className="hero-line-inner">DECODE ALGORITHMS.</span>
            </span>
            <span className="hero-line-mask">
              <span className="hero-line-inner hero-title-accent">MASTER EVERY SHEET.</span>
            </span>
          </h1>

          <p className="hero-lead hero-reveal" style={{ marginInline: 'auto', maxWidth: '58ch' }}>
            Move your cursor across the graph or click to send a pulse.
            Pick one curated roadmap — Striver 180, NeetCode 150, Blind 75, Striver A2Z,
            Kunal Kushwaha, or Apna College 375.
          </p>

          <div className="hero-actions hero-reveal" style={{ justifyContent: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={onJumpToWorkspace}>
              Choose your sheet
              <ArrowRight size={16} strokeWidth={2} />
            </button>
            <button type="button" className="btn btn-secondary" onClick={onOpenSearch || onJumpToWorkspace}>
              <Search size={16} strokeWidth={1.8} />
              Quick search ({SHORTCUT_KBD})
            </button>
          </div>

          <div className="hero-meta-row hero-meta-centered hero-reveal">
            <div className="hero-meta-item">
              <span className="hero-meta-value">
                {totalSolved} / {totalProblems}
              </span>
              <span className="hero-meta-label">
                {isLive ? 'Tracked problems' : 'Preview problems'}
              </span>
            </div>
            <div className="hero-meta-item">
              <span className="hero-meta-value">{streakDays} days</span>
              <span className="hero-meta-label">
                {isLive ? 'Active daily streak' : 'Sample daily streak'}
              </span>
            </div>
            <div className="hero-meta-item">
              <span className="hero-meta-value" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Globe size={16} style={{ color: 'var(--accent)' }} />
                {BRAND.domain}
              </span>
              <span className="hero-meta-label">{sheetCount} curated DSA tracks</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

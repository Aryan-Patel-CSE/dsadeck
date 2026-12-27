import React, { useEffect, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { ArrowRight, BookOpen, ShieldCheck } from 'lucide-react';
import { TreeLabyrinth } from './TreeLabyrinth.jsx';

export const HeroSection = ({
  totalSolved,
  totalProblems,
  streakDays,
  onJumpToWorkspace,
  onJumpToSheets,
}) => {
  const [scrollProgress, setScrollProgress] = useState(0);
  const heroCopyRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reduced && heroCopyRef.current) {
      animate(heroCopyRef.current.querySelectorAll('.hero-reveal'), {
        translateY: [22, 0],
        opacity: [0, 1],
        duration: 680,
        delay: stagger(90, { start: 80 }),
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

  const titleScale = 1 - scrollProgress * 0.08;
  const titleShift = scrollProgress * 12;

  return (
    <section className="hero" id="overview">
      <div className="container">
        <div className="hero-grid">
          <div ref={heroCopyRef}>
            <h1
              className="hero-title hero-reveal"
              style={{
                transform: `translateY(${titleShift.toFixed(1)}px) scale(${titleScale.toFixed(3)})`,
              }}
            >
              DECODE ALGORITHMS.
              <br />
              <span className="hero-title-accent">MASTER EVERY SHEET.</span>
            </h1>

            <p className="hero-lead hero-reveal">
              Choose one curated roadmap — Kunal Kushwaha Java DSA, Striver A2Z, NeetCode 150,
              Blind 75, or Apna College 375 — and master every topic inside a dedicated, distraction-free workspace.
            </p>

            <div className="hero-actions hero-reveal">
              <button type="button" className="btn btn-primary" onClick={onJumpToWorkspace}>
                Choose your sheet
                <ArrowRight size={16} strokeWidth={2} />
              </button>
              <button type="button" className="btn btn-secondary" onClick={onJumpToSheets}>
                <BookOpen size={16} strokeWidth={1.8} />
                View all 5 sheets
              </button>
            </div>

            <div className="hero-meta-row hero-reveal">
              <div className="hero-meta-item">
                <span className="hero-meta-value">
                  {totalSolved} / {totalProblems}
                </span>
                <span className="hero-meta-label">Tracked problems</span>
              </div>
              <div className="hero-meta-item">
                <span className="hero-meta-value">{streakDays} days</span>
                <span className="hero-meta-label">Active daily streak</span>
              </div>
              <div className="hero-meta-item">
                <span className="hero-meta-value" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={16} style={{ color: 'var(--accent)' }} />
                  dsadeck.dev
                </span>
                <span className="hero-meta-label">5 curated DSA tracks</span>
              </div>
            </div>
          </div>

          <TreeLabyrinth scrollProgress={scrollProgress} />
        </div>
      </div>
    </section>
  );
};

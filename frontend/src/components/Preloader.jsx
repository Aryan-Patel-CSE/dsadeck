import React, { useEffect, useRef } from 'react';
import { animate, stagger } from 'animejs';
import { DSADeckEmblem } from './ui/Icons.jsx';

export const Preloader = ({ onDone }) => {
  const overlayRef = useRef(null);
  const svgRef = useRef(null);
  const wordRef = useRef(null);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seen = false;
    try {
      seen = sessionStorage.getItem('dsadeck-preloader-seen') === '1';
      sessionStorage.setItem('dsadeck-preloader-seen', '1');
    } catch {
      // ignore storage errors
    }

    if (reduced || seen) {
      onDone();
      return;
    }

    const svgEl = svgRef.current;
    const overlayEl = overlayRef.current;
    if (!svgEl || !overlayEl) return;

    const paths = svgEl.querySelectorAll('.emblem-path');
    paths.forEach((p, idx) => {
      const len = p.getTotalLength();
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
      animate(p, {
        strokeDashoffset: [len, 0],
        duration: 320,
        delay: idx * 45,
        ease: 'outExpo',
      });
    });

    const nodes = svgEl.querySelectorAll('.emblem-node');
    nodes.forEach((n) => {
      n.style.opacity = '0';
      n.style.transformOrigin = 'center';
    });

    animate(nodes, {
      opacity: [0, 1],
      scale: [0.4, 1],
      duration: 220,
      delay: stagger(40, { start: 120 }),
      ease: 'outBack',
    });

    if (wordRef.current) {
      animate(wordRef.current, {
        opacity: [0, 1],
        translateY: [6, 0],
        duration: 240,
        delay: 100,
        ease: 'outExpo',
      });
    }

    const timer = window.setTimeout(() => {
      animate(overlayEl, {
        opacity: [1, 0],
        duration: 180,
        ease: 'outExpo',
        onComplete: () => onDone(),
      });
    }, 240);

    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <div className="preloader" ref={overlayRef} role="status" aria-label="Loading DSADeck">
      <DSADeckEmblem size={68} svgRef={svgRef} />
      <div className="preloader-wordmark" ref={wordRef} style={{ opacity: 0 }}>
        DSADeck
      </div>
      <button type="button" className="preloader-skip" onClick={onDone}>
        Skip intro
      </button>
    </div>
  );
};

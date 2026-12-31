import React, { useEffect, useRef } from 'react';
import { animate } from 'animejs';
import { Layers } from 'lucide-react';

export const TopicMasteryRings = ({ metrics, sheetKey }) => {
  const svgRef = useRef(null);
  const radii = [86, 68, 50, 32];
  const opacities = [1, 0.78, 0.56, 0.38];

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const circles = svgEl.querySelectorAll('.ring-progress');

    circles.forEach((circle, idx) => {
      const r = radii[idx] ?? 32;
      const circumference = 2 * Math.PI * r;
      const pct = Math.max(0, Math.min(100, metrics[idx]?.percentage ?? 0));
      const targetOffset = circumference * (1 - pct / 100);

      circle.style.strokeDasharray = `${circumference}`;
      if (reduced) {
        circle.style.strokeDashoffset = `${targetOffset}`;
      } else {
        circle.style.strokeDashoffset = `${circumference}`;
        animate(circle, {
          strokeDashoffset: [circumference, targetOffset],
          duration: 760,
          delay: idx * 80,
          ease: 'outExpo',
        });
      }
    });
  }, [metrics, sheetKey]);

  return (
    <div className="analytics-panel">
      <div className="analytics-panel-header">
        <h3 style={{ fontSize: '1.2rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Layers size={18} style={{ color: 'var(--accent)' }} />
          Topic Mastery Rings
        </h3>
      </div>

      <div className="rings-layout">
        <svg
          ref={svgRef}
          viewBox="0 0 210 210"
          width="196"
          height="196"
          fill="none"
          aria-label="Concentric topic mastery rings"
        >
          {metrics.slice(0, 4).map((metric, idx) => {
            const r = radii[idx];
            return (
              <g key={metric.id}>
                <circle
                  cx="105"
                  cy="105"
                  r={r}
                  stroke="var(--bg-subtle)"
                  strokeWidth="9"
                  strokeDasharray="2 4"
                />
                <circle
                  className="ring-progress"
                  cx="105"
                  cy="105"
                  r={r}
                  stroke="var(--accent)"
                  strokeOpacity={opacities[idx]}
                  strokeWidth="9"
                  strokeLinecap="round"
                  transform="rotate(-90 105 105)"
                />
              </g>
            );
          })}
          <text
            x="105"
            y="102"
            textAnchor="middle"
            fill="var(--text-primary)"
            fontFamily="var(--font-mono)"
            fontSize="16"
            fontWeight="600"
          >
            {Math.round(
              metrics.reduce((s, m) => s + m.percentage, 0) / Math.max(1, metrics.length)
            )}
            %
          </text>
          <text
            x="105"
            y="118"
            textAnchor="middle"
            fill="var(--text-tertiary)"
            fontSize="9"
            fontFamily="var(--font-mono)"
          >
            AVG MASTERY
          </text>
        </svg>

        <div className="rings-list">
          {metrics.slice(0, 4).map((metric, idx) => (
            <div className="rings-list-item" key={metric.id}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--text-primary)' }}>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 2,
                    background: 'var(--accent)',
                    opacity: opacities[idx],
                  }}
                />
                {metric.label}
              </span>
              <span className="mono" style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-xs)' }}>
                {metric.solved}/{metric.total} · {metric.percentage}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

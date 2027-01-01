import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate } from 'animejs';
import { TrendingUp, Award } from 'lucide-react';

export const VelocityChart = ({ heatmapDays = [], fallbackData = [], isLive = false }) => {
  const pathRef = useRef(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const weeklyData = useMemo(() => {
    if (Array.isArray(heatmapDays) && heatmapDays.length >= 56) {
      const recent = heatmapDays.slice(-56);
      const weeks = [];
      for (let i = 0; i < 8; i++) {
        const chunk = recent.slice(i * 7, i * 7 + 7);
        const solved = chunk.reduce((sum, d) => sum + (d.count || 0), 0);
        const start = chunk[0]?.date?.slice(5) || '';
        const end = chunk[chunk.length - 1]?.date?.slice(5) || '';
        weeks.push({
          week: `W${i + 1}`,
          range: `${start} – ${end}`,
          solved,
        });
      }
      return weeks;
    }
    return fallbackData.map((d) => ({ ...d, range: d.week }));
  }, [heatmapDays, fallbackData]);

  const { pathD, areaD, points, peakVal } = useMemo(() => {
    const w = 640;
    const h = 156;
    const padX = 28;
    const padY = 20;
    const peak = Math.max(8, ...weeklyData.map((d) => d.solved));
    const maxVal = peak * 1.18;

    const pts = weeklyData.map((d, i) => ({
      x: padX + (i / Math.max(1, weeklyData.length - 1)) * (w - padX * 2),
      y: h - padY - (d.solved / maxVal) * (h - padY * 2),
      label: d.week,
      range: d.range,
      solved: d.solved,
    }));

    let dStr = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      dStr += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }

    const areaStr = `${dStr} L ${pts[pts.length - 1].x} ${h - padY} L ${pts[0].x} ${h - padY} Z`;
    return { pathD: dStr, areaD: areaStr, points: pts, peakVal: peak };
  }, [weeklyData]);

  useEffect(() => {
    const el = pathRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const len = el.getTotalLength();
    el.style.strokeDasharray = `${len}`;
    el.style.strokeDashoffset = `${len}`;
    animate(el, {
      strokeDashoffset: [len, 0],
      duration: 850,
      ease: 'outExpo',
    });
  }, [pathD]);

  const latest = weeklyData[weeklyData.length - 1]?.solved ?? 0;
  const previous = weeklyData[weeklyData.length - 2]?.solved ?? 0;
  const diff = latest - previous;
  const diffLabel = diff >= 0 ? `+${diff} vs last week` : `${diff} vs last week`;
  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="analytics-panel velocity-wrap" style={{ position: 'relative' }}>
      <div className="analytics-panel-header">
        <div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <TrendingUp size={18} style={{ color: 'var(--accent)' }} />
            Solving Velocity
          </h3>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginTop: 4 }}>
            {isLive ? 'Live' : 'Sample'} 8-week pace computed from your {isLive ? 'synced' : 'preview'} activity calendar
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <span className="badge badge-accent mono">{latest} this week</span>
          <span className="badge" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>
            <Award size={12} />
            {diffLabel}
          </span>
        </div>
      </div>

      <svg
        viewBox="0 0 640 176"
        width="100%"
        fill="none"
        role="img"
        aria-label="Weekly solving velocity spline chart"
        style={{ display: 'block', width: '100%', height: 'auto', maxWidth: '100%' }}
        onMouseLeave={() => setHoveredIdx(null)}
      >
        <defs>
          <linearGradient id="velocityArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.22" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {[
          { y: 30, label: peakVal },
          { y: 74, label: Math.round(peakVal / 2) },
          { y: 118, label: 0 },
        ].map(({ y, label }) => (
          <g key={y}>
            <line
              x1="28"
              y1={y}
              x2="612"
              y2={y}
              stroke="var(--border-hairline)"
              strokeDasharray="3 5"
            />
            <text
              x="22"
              y={y + 3}
              textAnchor="end"
              fill="var(--text-tertiary)"
              fontFamily="var(--font-mono)"
              fontSize="9"
            >
              {label}
            </text>
          </g>
        ))}

        <path d={areaD} fill="url(#velocityArea)" />
        <path
          ref={pathRef}
          d={pathD}
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {points.map((pt, idx) => (
          <g
            key={pt.label}
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHoveredIdx(idx)}
            onFocus={() => setHoveredIdx(idx)}
            onBlur={() => setHoveredIdx(null)}
            tabIndex={0}
            role="img"
            aria-label={`${pt.label} (${pt.range}): ${pt.solved} solved`}
          >
            {/* Larger invisible hit target */}
            <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredIdx === idx ? 6 : 4}
              fill={hoveredIdx === idx ? 'var(--accent)' : 'var(--bg-surface)'}
              stroke="var(--accent)"
              strokeWidth="2"
            />
            <text
              x={pt.x}
              y="164"
              textAnchor="middle"
              fill={hoveredIdx === idx ? 'var(--text-primary)' : 'var(--text-tertiary)'}
              fontSize="10"
              fontFamily="var(--font-mono)"
            >
              {pt.label}
            </text>
          </g>
        ))}
      </svg>

      {hovered && (
        <div
          className="heatmap-tooltip"
          style={{
            position: 'absolute',
            left: `clamp(12px, ${(hovered.x / 640) * 100}%, calc(100% - 196px))`,
            top: `max(64px, calc(${(hovered.y / 176) * 100}% - 12px))`,
            right: 'auto',
            pointerEvents: 'none',
          }}
        >
          <div className="mono" style={{ fontWeight: 600 }}>
            {hovered.label} · {hovered.range}
          </div>
          <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
            <strong style={{ color: 'var(--accent)' }}>{hovered.solved}</strong> problems solved
          </div>
        </div>
      )}
    </div>
  );
};

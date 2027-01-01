import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate } from 'animejs';
import { ArrowRight, Layers, Target } from 'lucide-react';

const RADII = [86, 68, 50, 32];
const OPACITIES = [1, 0.78, 0.56, 0.38];

function buildAllTopicMetrics(problems = []) {
  const map = new Map();
  problems.forEach((p) => {
    const label = p.topic || 'General';
    const cur = map.get(label) || {
      id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      label,
      solved: 0,
      total: 0,
      easySolved: 0,
      easyTotal: 0,
      medSolved: 0,
      medTotal: 0,
      hardSolved: 0,
      hardTotal: 0,
      topics: [label],
    };
    cur.total += 1;
    if (p.difficulty === 'EASY') {
      cur.easyTotal += 1;
      if (p.solved) cur.easySolved += 1;
    } else if (p.difficulty === 'MEDIUM') {
      cur.medTotal += 1;
      if (p.solved) cur.medSolved += 1;
    } else if (p.difficulty === 'HARD') {
      cur.hardTotal += 1;
      if (p.solved) cur.hardSolved += 1;
    }
    if (p.solved) cur.solved += 1;
    map.set(label, cur);
  });

  return Array.from(map.values()).map((item) => ({
    ...item,
    remaining: Math.max(0, item.total - item.solved),
    percentage: Math.round((item.solved / Math.max(1, item.total)) * 100),
  }));
}

function buildCoreFourMetrics(problems = [], allTopics = []) {
  const definitions = [
    { id: 'arrays', label: 'Arrays & Search', match: (t) => t.includes('array') || t.includes('search') || t.includes('two pointer') || t.includes('sliding') },
    { id: 'trees', label: 'Trees & BST', match: (t) => t.includes('tree') || t.includes('bst') || t.includes('trie') },
    { id: 'dp', label: 'Dynamic Prog.', match: (t) => t.includes('dynamic') || t === 'dp' || t.includes('memo') },
    { id: 'graphs', label: 'Graphs', match: (t) => t.includes('graph') || t.includes('bfs') || t.includes('dfs') },
  ];

  const coveredTopics = new Set();
  const buckets = definitions.map((def) => {
    const matched = new Set();
    const acc = {
      id: def.id,
      label: def.label,
      solved: 0,
      total: 0,
      easySolved: 0,
      easyTotal: 0,
      medSolved: 0,
      medTotal: 0,
      hardSolved: 0,
      hardTotal: 0,
    };

    problems.forEach((p) => {
      if (!def.match((p.topic || '').toLowerCase())) return;
      matched.add(p.topic);
      coveredTopics.add(p.topic);
      acc.total += 1;
      if (p.difficulty === 'EASY') {
        acc.easyTotal += 1;
        if (p.solved) acc.easySolved += 1;
      } else if (p.difficulty === 'MEDIUM') {
        acc.medTotal += 1;
        if (p.solved) acc.medSolved += 1;
      } else if (p.difficulty === 'HARD') {
        acc.hardTotal += 1;
        if (p.solved) acc.hardSolved += 1;
      }
      if (p.solved) acc.solved += 1;
    });

    return {
      ...acc,
      topics: Array.from(matched),
      remaining: Math.max(0, acc.total - acc.solved),
      percentage: Math.round((acc.solved / Math.max(1, acc.total)) * 100),
    };
  }).filter((b) => b.total > 0);

  // Fill remaining ring slots with the sheet's largest uncovered topics so we always show 4 distinct fields
  if (buckets.length < 4 && allTopics.length > 0) {
    const extras = [...allTopics]
      .filter((t) => !coveredTopics.has(t.label))
      .sort((a, b) => b.total - a.total);
    for (const extra of extras) {
      if (buckets.length >= 4) break;
      buckets.push(extra);
    }
  }

  return buckets.slice(0, 4);
}

export const TopicMasteryRings = ({
  problems = [],
  metrics: fallbackMetrics = [],
  sheetKey,
  onSelectTopic,
}) => {
  const svgRef = useRef(null);
  const [scope, setScope] = useState('CORE'); // 'CORE' | 'ALL' | 'WEAKEST' | 'STRONGEST'
  const [activeId, setActiveId] = useState(null);

  const allTopics = useMemo(() => buildAllTopicMetrics(problems), [problems]);
  const coreFour = useMemo(() => buildCoreFourMetrics(problems, allTopics), [problems, allTopics]);

  const sortedAllTopics = useMemo(
    () => [...allTopics].sort((a, b) => b.total - a.total),
    [allTopics]
  );

  // The 4 items drawn as concentric SVG rings
  const ringMetrics = useMemo(() => {
    if (allTopics.length === 0) return fallbackMetrics.slice(0, 4);

    if (scope === 'CORE') {
      return coreFour.length > 0 ? coreFour : sortedAllTopics.slice(0, 4);
    }

    if (scope === 'ALL') {
      return sortedAllTopics.slice(0, 4);
    }

    if (scope === 'WEAKEST') {
      return [...allTopics]
        .filter((t) => t.total > 0)
        .sort((a, b) => a.percentage - b.percentage || b.remaining - a.remaining)
        .slice(0, 4);
    }

    return [...allTopics]
      .filter((t) => t.total > 0)
      .sort((a, b) => b.percentage - a.percentage || b.solved - a.solved)
      .slice(0, 4);
  }, [allTopics, coreFour, fallbackMetrics, scope, sortedAllTopics]);

  // The interactive rows rendered below the SVG rings
  const listMetrics = useMemo(() => {
    if (scope === 'ALL') {
      return sortedAllTopics.length > 0 ? sortedAllTopics : ringMetrics;
    }
    return ringMetrics;
  }, [scope, sortedAllTopics, ringMetrics]);

  const weakestTopic = useMemo(() => {
    if (allTopics.length === 0) return ringMetrics[0] || null;
    const unfinished = allTopics.filter((t) => t.remaining > 0);
    const pool = unfinished.length > 0 ? unfinished : allTopics;
    return [...pool].sort((a, b) => a.percentage - b.percentage || b.remaining - a.remaining)[0] || null;
  }, [allTopics, ringMetrics]);

  useEffect(() => {
    setActiveId(null);
  }, [scope, sheetKey]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const circles = svgEl.querySelectorAll('.ring-progress');

    circles.forEach((circle, idx) => {
      const r = RADII[idx] ?? 32;
      const circumference = 2 * Math.PI * r;
      const pct = Math.max(0, Math.min(100, ringMetrics[idx]?.percentage ?? 0));
      const targetOffset = circumference * (1 - pct / 100);

      circle.style.strokeDasharray = `${circumference}`;
      if (reduced) {
        circle.style.strokeDashoffset = `${targetOffset}`;
      } else {
        circle.style.strokeDashoffset = `${circumference}`;
        animate(circle, {
          strokeDashoffset: [circumference, targetOffset],
          duration: 640,
          delay: idx * 65,
          ease: 'outExpo',
        });
      }
    });
  }, [ringMetrics, sheetKey, scope]);

  const activeMetric =
    (activeId ? listMetrics.find((m) => m.id === activeId) || ringMetrics.find((m) => m.id === activeId) : null) ||
    listMetrics[0] ||
    ringMetrics[0] ||
    null;
  const centerMetric = activeId
    ? ringMetrics.find((m) => m.id === activeId) || listMetrics.find((m) => m.id === activeId) || null
    : null;
  const avgPct = Math.round(
    (scope === 'ALL' ? allTopics : ringMetrics).reduce((s, m) => s + m.percentage, 0) /
      Math.max(1, (scope === 'ALL' ? allTopics : ringMetrics).length)
  );

  const handleOpenMetric = (metric) => {
    if (!onSelectTopic || !metric) return;
    const targetTopic = metric.topics?.[0] || metric.label;
    onSelectTopic(targetTopic);
  };

  if (ringMetrics.length === 0) return null;

  const topicCount = allTopics.length || ringMetrics.length;

  return (
    <div className="analytics-panel mastery-panel">
      <div className="analytics-panel-header" style={{ marginBottom: 'var(--space-4)' }}>
        <div>
          <h3 style={{ fontSize: 'var(--text-h3)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={18} style={{ color: 'var(--accent)' }} />
            Topic Mastery
          </h3>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginTop: 4 }}>
            {topicCount} {topicCount === 1 ? 'topic' : 'topics'} · Click any ring or topic to open problems
          </p>
        </div>
      </div>

      {/* Scope Switcher */}
      <div className="mastery-scope-tabs" role="tablist" aria-label="Topic mastery ranking">
        {[
          { id: 'CORE', label: 'Core' },
          { id: 'WEAKEST', label: 'Weakest' },
          { id: 'STRONGEST', label: 'Strongest' },
          { id: 'ALL', label: `All (${topicCount})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={scope === tab.id}
            className={`mastery-scope-btn ${scope === tab.id ? 'active' : ''}`}
            onClick={() => setScope(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="rings-layout">
        <svg
          ref={svgRef}
          viewBox="0 0 210 210"
          width="196"
          height="196"
          fill="none"
          role="group"
          aria-label="Interactive concentric topic mastery rings"
          onMouseLeave={() => setActiveId(null)}
        >
          {ringMetrics.map((metric, idx) => {
            const r = RADII[idx] ?? 32;
            const isActive = activeId === metric.id;
            const isDimmed = activeId !== null && !isActive && ringMetrics.some((m) => m.id === activeId);
            return (
              <g
                key={metric.id}
                role="button"
                tabIndex={0}
                aria-label={`${metric.label}: ${metric.solved} of ${metric.total} solved (${metric.percentage}%). Click to open problems.`}
                style={{ cursor: 'pointer', transition: 'opacity 160ms ease', opacity: isDimmed ? 0.28 : 1 }}
                onMouseEnter={() => setActiveId(metric.id)}
                onFocus={() => setActiveId(metric.id)}
                onBlur={() => setActiveId(null)}
                onClick={() => handleOpenMetric(metric)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenMetric(metric);
                  }
                }}
              >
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
                  strokeOpacity={isActive ? 1 : OPACITIES[idx]}
                  strokeWidth={isActive ? '11' : '9'}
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
            fontWeight="700"
          >
            {centerMetric ? centerMetric.percentage : avgPct}%
          </text>
          <text
            x="105"
            y="118"
            textAnchor="middle"
            fill="var(--text-tertiary)"
            fontSize="8.5"
            fontFamily="var(--font-mono)"
          >
            {centerMetric
              ? centerMetric.label.slice(0, 12).toUpperCase()
              : scope === 'ALL'
              ? 'SHEET AVG'
              : 'AVG MASTERY'}
          </text>
        </svg>

        <div className={`rings-list ${scope === 'ALL' ? 'rings-list-scrollable' : ''}`}>
          {listMetrics.map((metric, idx) => {
            const ringIdx = ringMetrics.findIndex((r) => r.id === metric.id);
            const dotOpacity = ringIdx !== -1 ? OPACITIES[ringIdx] : 0.45;
            const isActive = activeId === metric.id;
            return (
              <button
                type="button"
                className={`rings-list-item rings-list-btn ${isActive ? 'active' : ''}`}
                key={metric.id}
                onMouseEnter={() => setActiveId(metric.id)}
                onMouseLeave={() => setActiveId(null)}
                onFocus={() => setActiveId(metric.id)}
                onBlur={() => setActiveId(null)}
                onClick={() => handleOpenMetric(metric)}
              >
                <span className="rings-item-main">
                  <span className="rings-item-row">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--text-primary)', minWidth: 0 }}>
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: 3,
                          background: 'var(--accent)',
                          opacity: isActive ? 1 : dotOpacity,
                          flexShrink: 0,
                        }}
                      />
                      <span className="rings-item-label">{metric.label}</span>
                    </span>
                    <span className="mono" style={{ color: 'var(--text-secondary)', fontSize: 'var(--text-xs)', display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      {metric.solved}/{metric.total} · {metric.percentage}%
                      <ArrowRight size={12} className="rings-item-arrow" aria-hidden="true" />
                    </span>
                  </span>
                  {scope === 'ALL' && (
                    <span className="rings-mini-track" aria-hidden="true">
                      <span
                        className="rings-mini-fill"
                        style={{ width: `${metric.percentage}%`, opacity: isActive ? 1 : 0.72 }}
                      />
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Selected Topic Breakdown */}
      {activeMetric && activeMetric.easyTotal !== undefined && (
        <div className="mastery-detail-strip">
          <div className="mastery-detail-top">
            <span style={{ fontWeight: 600, fontSize: 'var(--text-xs)', color: 'var(--text-primary)' }}>
              {activeMetric.label}
            </span>
            <span className="mono" style={{ fontSize: 'var(--text-xs)', color: activeMetric.remaining === 0 ? 'var(--accent)' : 'var(--text-tertiary)' }}>
              {activeMetric.remaining === 0 ? 'Mastered' : `${activeMetric.remaining} left`}
            </span>
          </div>
          <div className="mastery-diff-row mono">
            <span style={{ color: 'var(--diff-easy)' }}>Easy {activeMetric.easySolved}/{activeMetric.easyTotal}</span>
            <span style={{ color: 'var(--diff-medium)' }}>Medium {activeMetric.medSolved}/{activeMetric.medTotal}</span>
            <span style={{ color: 'var(--diff-hard)' }}>Hard {activeMetric.hardSolved}/{activeMetric.hardTotal}</span>
          </div>
        </div>
      )}

      {/* Actionable Weakest-Topic CTA */}
      {weakestTopic && weakestTopic.remaining > 0 && onSelectTopic && (
        <button
          type="button"
          className="btn btn-secondary mastery-cta"
          onClick={() => handleOpenMetric(weakestTopic)}
        >
          <Target size={14} style={{ color: 'var(--accent)' }} />
          <span>Focus weakest: <strong>{weakestTopic.label}</strong> ({weakestTopic.remaining} left)</span>
          <ArrowRight size={14} style={{ marginLeft: 'auto' }} />
        </button>
      )}
    </div>
  );
};

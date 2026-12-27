import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { ArrowLeft, AlertTriangle, Flame, Info, Share2, Zap, Trophy } from 'lucide-react';
import { ActivityHeatmap } from '../components/ActivityHeatmap.jsx';
import { TopicMasteryRings } from '../components/TopicMasteryRings.jsx';
import { VelocityChart } from '../components/VelocityChart.jsx';
import { ProblemWorkspace } from '../components/ProblemWorkspace.jsx';
import { DashboardSkeleton } from '../components/LoadingSkeleton.jsx';
import { MilestonesRow } from '../components/MilestonesRow.jsx';
import { ShareProgressModal, computeRank, computeSheetXP } from '../components/ShareProgressModal.jsx';

export const SheetDetailPage = ({
  sheet,
  heatmapDays,
  velocityData,
  streakDays,
  isLive,
  isHydrating,
  showSafeguard,
  userName,
  focusedProblemId,
  onClearFocusedProblem,
  onDismissSafeguard,
  onBackToSheets,
  onToggleSolved,
  onSetStatus,
  onSaveNote,
}) => {
  const headerRef = useRef(null);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !headerRef.current) return;

    animate(headerRef.current.querySelectorAll('.sheet-page-reveal'), {
      translateY: [16, 0],
      opacity: [0, 1],
      duration: 540,
      delay: stagger(65),
      ease: 'outExpo',
    });
  }, [sheet.slug]);

  const pct = Math.round(
    (sheet.reportedSolved / Math.max(1, sheet.reportedTotal)) * 100
  );

  const ringMetrics = useMemo(() => {
    const groups = new Map();
    sheet.problems.forEach((p) => {
      const t = p.topic.toLowerCase();
      const key =
        t.includes('array') || t.includes('search')
          ? 'Arrays'
          : t.includes('tree') || t.includes('bst')
          ? 'Trees'
          : t.includes('dynamic') || t === 'dp'
          ? 'DP'
          : t.includes('graph')
          ? 'Graphs'
          : null;

      if (!key) return;
      const cur = groups.get(key) || { solved: 0, total: 0 };
      cur.total += 1;
      if (p.solved) cur.solved += 1;
      groups.set(key, cur);
    });

    const ordered = ['Arrays', 'Trees', 'DP', 'Graphs'];
    return ordered.map((label) => {
      const entry = groups.get(label) || { solved: 0, total: 1 };
      return {
        id: label.toLowerCase(),
        label,
        solved: entry.solved,
        total: entry.total,
        percentage: Math.round((entry.solved / Math.max(1, entry.total)) * 100),
      };
    });
  }, [sheet.problems]);

  const diffCounts = useMemo(() => {
    const counts = { EASY: 0, MEDIUM: 0, HARD: 0 };
    sheet.problems.forEach((p) => {
      if (p.solved && p.difficulty in counts) counts[p.difficulty] += 1;
    });
    return counts;
  }, [sheet.problems]);

  const xp = useMemo(() => computeSheetXP(sheet), [sheet]);
  const rank = useMemo(() => computeRank(xp), [xp]);

  return (
    <main>
      {/* Dedicated Sheet Hero Header */}
      <section className="section" style={{ paddingTop: 'var(--space-8)', paddingBottom: 'var(--space-8)' }}>
        <div className="container" ref={headerRef}>
          <div className="sheet-page-reveal" style={{ marginBottom: 'var(--space-5)' }}>
            <button type="button" className="btn btn-ghost" onClick={onBackToSheets} style={{ paddingLeft: 0 }}>
              <ArrowLeft size={16} />
              All sheets
            </button>
          </div>

          {showSafeguard && (
            <div className="safeguard-banner sheet-page-reveal" role="alert">
              <div className="safeguard-content">
                <AlertTriangle size={18} strokeWidth={1.9} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                <span>
                  <strong>Streak safeguard active:</strong> Solve at least one problem today
                  to maintain your <span className="mono">{streakDays}-day</span> streak.
                </span>
              </div>
              <button type="button" className="btn btn-secondary" onClick={onDismissSafeguard}>
                Got it
              </button>
            </div>
          )}

          <div
            className="sheet-page-reveal"
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              gap: 'var(--space-6)',
            }}
          >
            <div>
              <h1 style={{ fontSize: 'clamp(2rem, 3.8vw, 3.1rem)', fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.06 }}>
                {sheet.title}
              </h1>
              <p className="section-subtitle">{sheet.description}</p>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-3)' }}>
              <span className="streak-chip">
                <Flame size={14} strokeWidth={2} />
                {streakDays}-Day Streak
              </span>
              <span className="badge" style={{ background: 'var(--bg-subtle)', color: 'var(--text-primary)' }}>
                <Trophy size={12} style={{ color: 'var(--accent)' }} />
                {rank.title} · <span className="mono">{xp} XP</span>
              </span>
              <span
                className="badge"
                style={{
                  background: isLive ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                  color: isLive ? 'var(--accent)' : 'var(--text-secondary)',
                }}
              >
                <Info size={12} />
                {isLive ? 'Cloud synced' : 'Preview mode'}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShareOpen(true)}
              >
                <Share2 size={15} />
                Share progress
              </button>
            </div>
          </div>

          {/* Focused Progress Bar & Breakdown */}
          <div className="sheet-summary-strip sheet-page-reveal">
            <div style={{ flex: 1, minWidth: 240 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 'var(--text-sm)' }}>
                <span style={{ fontWeight: 600 }}>Overall sheet completion</span>
                <span className="mono" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                  {sheet.reportedSolved} / {sheet.reportedTotal} · {pct}%
                </span>
              </div>
              <div className="progress-track" style={{ height: 8 }}>
                <div className="progress-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>

            <div className="sheet-diff-stats">
              <span>
                <span className="mono" style={{ color: 'var(--diff-easy)', fontWeight: 600 }}>{diffCounts.EASY}</span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-xs)' }}>Easy</span>
              </span>
              <span>
                <span className="mono" style={{ color: 'var(--diff-medium)', fontWeight: 600 }}>{diffCounts.MEDIUM}</span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-xs)' }}>Medium</span>
              </span>
              <span>
                <span className="mono" style={{ color: 'var(--diff-hard)', fontWeight: 600 }}>{diffCounts.HARD}</span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-xs)' }}>Hard</span>
              </span>
              <span>
                <span className="mono" style={{ color: 'var(--accent)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                  <Zap size={12} />
                  {xp}
                </span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-xs)' }}>XP</span>
              </span>
            </div>
          </div>

          <MilestonesRow sheet={sheet} streakDays={streakDays} />
        </div>
      </section>

      {/* Sheet Analytics Suite */}
      <section className="section" id="analytics">
        <div className="container">
          <div className="analytics-grid">
            <div>
              <ActivityHeatmap days={heatmapDays} streakDays={streakDays} isLive={isLive} />
              <VelocityChart heatmapDays={heatmapDays} fallbackData={velocityData} />
            </div>
            <TopicMasteryRings metrics={ringMetrics} sheetKey={sheet.id} />
          </div>
        </div>
      </section>

      {/* Full Interactive Problem Workspace */}
      {isHydrating ? (
        <DashboardSkeleton />
      ) : (
        <ProblemWorkspace
          sheet={sheet}
          focusedProblemId={focusedProblemId}
          onClearFocusedProblem={onClearFocusedProblem}
          onToggleSolved={onToggleSolved}
          onSetStatus={onSetStatus}
          onSaveNote={onSaveNote}
        />
      )}

      <ShareProgressModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        sheet={sheet}
        streakDays={streakDays}
        userName={userName}
      />
    </main>
  );
};

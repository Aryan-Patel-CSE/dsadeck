import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { ArrowLeft, AlertTriangle, Flame, Info, Share2, Zap, Trophy } from 'lucide-react';
import { ActivityHeatmap } from '../components/ActivityHeatmap.jsx';
import { TopicMasteryRings } from '../components/TopicMasteryRings.jsx';
import { VelocityChart } from '../components/VelocityChart.jsx';
import { ProblemWorkspace } from '../components/ProblemWorkspace.jsx';
import { AnalyticsSkeleton, DashboardSkeleton } from '../components/LoadingSkeleton.jsx';
import { MilestonesRow } from '../components/MilestonesRow.jsx';
import { ShareProgressModal, computeRank, computeSheetXP } from '../components/ShareProgressModal.jsx';
import { SelectDropdown } from '../components/ui/SelectDropdown.jsx';

export const SheetDetailPage = ({
  sheet,
  sheets = [],
  onOpenSheet,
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
  onNotify,
}) => {
  const headerRef = useRef(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [pageTab, setPageTab] = useState('PROBLEMS'); // 'PROBLEMS' | 'ANALYTICS'
  const [requestedTopic, setRequestedTopic] = useState(null);

  const handleSelectMasteryTopic = (topicName) => {
    setPageTab('PROBLEMS');
    setRequestedTopic({ topic: topicName, ts: Date.now() });
  };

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
    const buckets = ordered
      .filter((label) => (groups.get(label)?.total || 0) > 0)
      .map((label) => {
        const entry = groups.get(label);
        return {
          id: label.toLowerCase(),
          label,
          solved: entry.solved,
          total: entry.total,
          percentage: Math.round((entry.solved / entry.total) * 100),
        };
      });

    if (buckets.length > 0) return buckets;

    // Fallback: top 4 largest topics in the active sheet
    const topicTotals = new Map();
    sheet.problems.forEach((p) => {
      const cur = topicTotals.get(p.topic) || { solved: 0, total: 0 };
      cur.total += 1;
      if (p.solved) cur.solved += 1;
      topicTotals.set(p.topic, cur);
    });
    return Array.from(topicTotals.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 4)
      .map(([label, entry]) => ({
        id: label.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        label,
        solved: entry.solved,
        total: entry.total,
        percentage: Math.round((entry.solved / Math.max(1, entry.total)) * 100),
      }));
  }, [sheet.problems]);

  const countsPending = isHydrating || (sheet.problems.length === 0 && sheet.reportedSolved > 0);

  const solvedToday = useMemo(() => {
    if (!Array.isArray(heatmapDays) || heatmapDays.length === 0) return 0;
    const todayKey = new Date().toISOString().slice(0, 10);
    const todayEntry = heatmapDays.find((d) => d?.date === todayKey);
    return Number(todayEntry?.count) || 0;
  }, [heatmapDays]);

  const shouldShowSafeguard = showSafeguard && streakDays > 0 && solvedToday === 0;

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
      <section className="section" style={{ paddingTop: 'var(--space-5)', paddingBottom: 'var(--space-5)' }}>
        <div className="container" ref={headerRef}>
          <div className="sheet-page-reveal sheet-top-bar" style={{ marginBottom: 'var(--space-5)' }}>
            <button type="button" className="btn btn-ghost" onClick={onBackToSheets} style={{ paddingLeft: 0 }}>
              <ArrowLeft size={16} />
              All sheets
            </button>
            {sheets.length > 1 && onOpenSheet && (
              <SelectDropdown
                className="sheet-mobile-switcher"
                ariaLabel="Switch DSA sheet"
                value={sheet.slug}
                onChange={onOpenSheet}
                align="right"
                compact
                options={sheets.map((s) => ({
                  value: s.slug,
                  label: s.shortTitle || s.title,
                }))}
              />
            )}
          </div>

          {shouldShowSafeguard && (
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
              <span className="sheet-sync-meta">
                <Info size={12} aria-hidden="true" />
                {isLive ? 'Cloud synced' : 'Preview mode'}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-3)' }}>
              <span className="streak-chip">
                <Flame size={14} strokeWidth={2} />
                {streakDays}-Day {isLive ? 'Streak' : 'Sample Streak'}
              </span>
              <span
                className="badge"
                style={{ background: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
                title="XP rewards: Easy 10 XP · Medium 25 XP · Hard 50 XP"
              >
                <Trophy size={12} style={{ color: 'var(--accent)' }} />
                {countsPending ? '—' : `${rank.title} · `}
                <span className="mono">{countsPending ? '— XP' : `${xp} XP`}</span>
              </span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShareOpen(true)}
                disabled={countsPending}
                title={countsPending ? 'Loading sheet counts…' : 'Share your sheet progress'}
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
                <span className="mono" style={{ color: 'var(--diff-easy)', fontWeight: 600 }}>{countsPending ? '—' : diffCounts.EASY}</span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-xs)' }}>Easy</span>
              </span>
              <span>
                <span className="mono" style={{ color: 'var(--diff-medium)', fontWeight: 600 }}>{countsPending ? '—' : diffCounts.MEDIUM}</span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-xs)' }}>Medium</span>
              </span>
              <span>
                <span className="mono" style={{ color: 'var(--diff-hard)', fontWeight: 600 }}>{countsPending ? '—' : diffCounts.HARD}</span>
                <span style={{ color: 'var(--text-tertiary)', fontSize: 'var(--text-xs)' }}>Hard</span>
              </span>
            </div>
          </div>

          <div className="ws-tabs sheet-page-reveal" role="tablist" aria-label="Sheet view" style={{ marginTop: 'var(--space-6)', marginBottom: 0 }}>
            <button
              type="button"
              role="tab"
              aria-selected={pageTab === 'PROBLEMS'}
              className={`ws-tab ${pageTab === 'PROBLEMS' ? 'active' : ''}`}
              onClick={() => setPageTab('PROBLEMS')}
            >
              Problems
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={pageTab === 'ANALYTICS'}
              className={`ws-tab ${pageTab === 'ANALYTICS' ? 'active' : ''}`}
              onClick={() => setPageTab('ANALYTICS')}
            >
              Analytics &amp; Milestones
            </button>
          </div>
        </div>
      </section>

      {pageTab === 'ANALYTICS' ? (
        isHydrating ? (
          <AnalyticsSkeleton />
        ) : (
        <section className="section content-reveal" id="analytics" style={{ paddingTop: 'var(--space-6)' }}>
          <div className="container">
            <div className="analytics-grid" style={ringMetrics.length === 0 ? { gridTemplateColumns: '1fr' } : undefined}>
              <div>
                <ActivityHeatmap days={heatmapDays} streakDays={streakDays} isLive={isLive} />
                <VelocityChart heatmapDays={heatmapDays} fallbackData={velocityData} isLive={isLive} />
              </div>
              {ringMetrics.length > 0 && (
                <TopicMasteryRings
                  problems={sheet.problems}
                  metrics={ringMetrics}
                  sheetKey={sheet.id}
                  onSelectTopic={handleSelectMasteryTopic}
                />
              )}
            </div>
            <MilestonesRow sheet={sheet} streakDays={streakDays} />
          </div>
        </section>
        )
      ) : isHydrating ? (
        <DashboardSkeleton />
      ) : (
        <div className="content-reveal">
          <ProblemWorkspace
            sheet={sheet}
            focusedProblemId={focusedProblemId}
            requestedTopic={requestedTopic}
            onClearFocusedProblem={onClearFocusedProblem}
            onClearRequestedTopic={() => setRequestedTopic(null)}
            onToggleSolved={onToggleSolved}
            onSetStatus={onSetStatus}
            onSaveNote={onSaveNote}
            onNotify={onNotify}
          />
        </div>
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

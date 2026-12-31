import React, { useMemo } from 'react';
import { Award, Flame, Target, CheckCircle2, Trophy, Zap } from 'lucide-react';

export const MilestonesRow = ({ sheet, streakDays }) => {
  const milestones = useMemo(() => {
    const pct = Math.round(
      (sheet.reportedSolved / Math.max(1, sheet.reportedTotal)) * 100
    );

    const topics = new Map();
    sheet.problems.forEach((p) => {
      const entry = topics.get(p.topic) || { solved: 0, total: 0 };
      entry.total += 1;
      if (p.solved) entry.solved += 1;
      topics.set(p.topic, entry);
    });
    const hasMasteredTopic = Array.from(topics.values()).some(
      (t) => t.total > 0 && t.solved === t.total
    );

    return [
      { id: 'first', label: 'First Solve', detail: 'Start the sheet', icon: Zap, unlocked: sheet.reportedSolved >= 1 },
      { id: 'streak7', label: '7-Day Streak', detail: 'Show up daily', icon: Flame, unlocked: streakDays >= 7 },
      { id: 'quarter', label: '25% Complete', detail: 'Strong momentum', icon: Target, unlocked: pct >= 25 },
      { id: 'half', label: 'Halfway Mark', detail: '50% conquered', icon: Award, unlocked: pct >= 50 },
      { id: 'topic', label: 'Topic Master', detail: 'Finish 1 topic', icon: CheckCircle2, unlocked: hasMasteredTopic },
      { id: 'complete', label: 'Sheet Legend', detail: '100% solved', icon: Trophy, unlocked: pct >= 100 },
    ];
  }, [sheet, streakDays]);

  const unlockedCount = milestones.filter((m) => m.unlocked).length;

  return (
    <div style={{ marginTop: 'var(--space-6)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
        <span style={{ fontSize: 'var(--text-sm)', fontWeight: 600, color: 'var(--text-primary)' }}>
          Milestones
        </span>
        <span className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
          {unlockedCount} / {milestones.length} unlocked
        </span>
      </div>

      <div className="milestone-grid">
        {milestones.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.id}
              className={`milestone-chip ${m.unlocked ? 'unlocked' : ''}`}
              title={`${m.label} — ${m.detail}`}
            >
              <Icon size={15} strokeWidth={1.9} style={{ color: m.unlocked ? 'var(--accent)' : 'var(--text-tertiary)', flexShrink: 0 }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: m.unlocked ? 'var(--text-primary)' : 'var(--text-tertiary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {m.label}
                </div>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                  {m.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

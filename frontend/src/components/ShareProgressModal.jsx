import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import {
  X,
  Copy,
  Download,
  Check,
  Flame,
  Trophy,
  Zap,
  Share2,
} from 'lucide-react';
import { DSADeckEmblem } from './ui/Icons.jsx';

export function computeRank(xp) {
  if (xp >= 1000) return { title: 'Algorithm Architect', level: 5 };
  if (xp >= 500) return { title: 'Graph Navigator', level: 4 };
  if (xp >= 250) return { title: 'Pattern Builder', level: 3 };
  if (xp >= 80) return { title: 'Problem Solver', level: 2 };
  return { title: 'Apprentice', level: 1 };
}

export function computeSheetXP(sheet) {
  let xp = 0;
  sheet.problems.forEach((p) => {
    if (!p.solved) return;
    if (p.difficulty === 'EASY') xp += 10;
    else if (p.difficulty === 'MEDIUM') xp += 25;
    else if (p.difficulty === 'HARD') xp += 50;
  });
  return xp;
}

export const ShareProgressModal = ({ isOpen, onClose, sheet, streakDays, userName }) => {
  const [copiedType, setCopiedType] = useState(null);
  const cardRef = useRef(null);

  const stats = useMemo(() => {
    const pct = Math.round(
      (sheet.reportedSolved / Math.max(1, sheet.reportedTotal)) * 100
    );
    const easy = sheet.problems.filter((p) => p.solved && p.difficulty === 'EASY').length;
    const medium = sheet.problems.filter((p) => p.solved && p.difficulty === 'MEDIUM').length;
    const hard = sheet.problems.filter((p) => p.solved && p.difficulty === 'HARD').length;
    const xp = computeSheetXP(sheet);
    const rank = computeRank(xp);
    return { pct, easy, medium, hard, xp, rank };
  }, [sheet]);

  useEffect(() => {
    if (!isOpen || !cardRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animate(cardRef.current.querySelectorAll('.share-anim'), {
      translateY: [14, 0],
      opacity: [0, 1],
      duration: 460,
      delay: stagger(60),
      ease: 'outExpo',
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const shareText = `${userName ? `${userName} is ` : 'I am '}at ${stats.pct}% on ${sheet.title} (${sheet.reportedSolved}/${sheet.reportedTotal} solved) · ${streakDays}-day streak · ${stats.rank.title} (${stats.xp} XP). Track yours at https://dsadeck.dev/sheets/${sheet.slug}`;

  const copyText = async (text, type) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2200);
    } catch {
      setCopiedType(null);
    }
  };

  const downloadPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0B0F0E';
    ctx.fillRect(0, 0, 1200, 630);

    const grad = ctx.createRadialGradient(1020, 120, 20, 1020, 120, 420);
    grad.addColorStop(0, 'rgba(45, 212, 191, 0.20)');
    grad.addColorStop(1, 'rgba(45, 212, 191, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    ctx.strokeStyle = 'rgba(236, 244, 242, 0.14)';
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 1104, 534);

    ctx.fillStyle = '#2DD4BF';
    ctx.font = '700 26px sans-serif';
    ctx.fillText('DSADeck  ·  dsadeck.dev', 96, 120);

    ctx.fillStyle = '#ECF4F2';
    ctx.font = '800 50px sans-serif';
    ctx.fillText(sheet.title, 96, 210);

    ctx.fillStyle = '#9CB0AB';
    ctx.font = '500 26px sans-serif';
    ctx.fillText(
      `${stats.rank.title}  ·  Level ${stats.rank.level}  ·  ${stats.xp} XP`,
      96,
      264
    );

    ctx.fillStyle = '#18211F';
    ctx.fillRect(96, 330, 1008, 22);
    ctx.fillStyle = '#2DD4BF';
    ctx.fillRect(96, 330, Math.max(18, (1008 * stats.pct) / 100), 22);

    ctx.fillStyle = '#ECF4F2';
    ctx.font = '700 62px monospace';
    ctx.fillText(`${stats.pct}%`, 96, 455);
    ctx.fillText(`${streakDays}d`, 390, 455);
    ctx.fillText(`${sheet.reportedSolved}/${sheet.reportedTotal}`, 640, 455);

    ctx.fillStyle = '#6E827D';
    ctx.font = '500 20px sans-serif';
    ctx.fillText('COMPLETED', 96, 492);
    ctx.fillText('DAILY STREAK', 390, 492);
    ctx.fillText('PROBLEMS SOLVED', 640, 492);

    ctx.fillStyle = '#4ADE80';
    ctx.font = '600 22px monospace';
    ctx.fillText(`Easy: ${stats.easy}`, 96, 548);
    ctx.fillStyle = '#FBBF24';
    ctx.fillText(`Medium: ${stats.medium}`, 250, 548);
    ctx.fillStyle = '#F87171';
    ctx.fillText(`Hard: ${stats.hard}`, 440, 548);

    const link = document.createElement('a');
    link.download = `dsadeck-${sheet.slug}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Share your sheet progress"
      style={{ alignItems: 'center', justifyContent: 'center', padding: 'var(--space-4)' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={cardRef}
        style={{
          width: 'min(540px, 100%)',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius)',
          padding: 'var(--space-6)',
          boxShadow: 'var(--shadow-md)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-5)',
        }}
      >
        <div className="share-anim" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.15rem' }}>
            <Share2 size={18} style={{ color: 'var(--accent)' }} />
            Share progress card
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close share dialog">
            <X size={16} />
          </button>
        </div>

        {/* Live Share Card Preview */}
        <div className="share-card-preview share-anim">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div className="brand-link" style={{ fontSize: '0.92rem' }}>
              <DSADeckEmblem size={22} />
              <span>DSADeck</span>
            </div>
            <span className="badge badge-accent mono">LVL {stats.rank.level}</span>
          </div>

          <div style={{ marginTop: 'var(--space-4)' }}>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 700 }}>{sheet.title}</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 4, fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Trophy size={13} style={{ color: 'var(--accent)' }} />
                {stats.rank.title}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Zap size={13} style={{ color: 'var(--accent)' }} />
                <span className="mono">{stats.xp} XP</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <Flame size={13} style={{ color: 'var(--accent)' }} />
                <span className="mono">{streakDays}d streak</span>
              </span>
            </div>
          </div>

          <div style={{ marginTop: 'var(--space-5)' }}>
            <div className="progress-track" style={{ height: 8 }}>
              <div className="progress-fill" style={{ width: `${stats.pct}%` }} />
            </div>
            <div className="sheet-card-footer">
              <span>{sheet.reportedSolved} / {sheet.reportedTotal} solved ({stats.pct}%)</span>
              <span style={{ display: 'inline-flex', gap: 8 }}>
                <span style={{ color: 'var(--diff-easy)' }}>E:{stats.easy}</span>
                <span style={{ color: 'var(--diff-medium)' }}>M:{stats.medium}</span>
                <span style={{ color: 'var(--diff-hard)' }}>H:{stats.hard}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Share Actions */}
        <div className="share-anim" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => copyText(shareText, 'summary')}
          >
            {copiedType === 'summary' ? <Check size={15} /> : <Copy size={15} />}
            {copiedType === 'summary' ? 'Copied summary' : 'Copy summary'}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={downloadPng}
          >
            <Download size={15} />
            Download PNG card
          </button>
        </div>
      </div>
    </div>
  );
};

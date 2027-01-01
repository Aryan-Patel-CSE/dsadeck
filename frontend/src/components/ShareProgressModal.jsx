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
import { useModalBehavior } from '../utils/useModalBehavior.js';
import { BRAND } from '../utils/brand.js';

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
  const [copyError, setCopyError] = useState('');
  const cardRef = useRef(null);

  useModalBehavior(isOpen, onClose, cardRef);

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

  const shareText = `${userName ? `${userName} is ` : 'I am '}at ${stats.pct}% on ${sheet.title} (${sheet.reportedSolved}/${sheet.reportedTotal} solved) · ${streakDays}-day streak · ${stats.rank.title} (${stats.xp} XP). Track yours at ${BRAND.url}sheets/${sheet.slug}`;

  const copyText = async (text, type) => {
    setCopyError('');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      window.setTimeout(() => setCopiedType(null), 2200);
    } catch {
      setCopiedType(null);
      setCopyError('Clipboard access denied. Copy the summary manually below.');
    }
  };

  const downloadPng = async () => {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => {});
    }
    const styles = getComputedStyle(document.documentElement);
    const tok = (name, fallback) => styles.getPropertyValue(name).trim() || fallback;
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';

    const bgCanvas = tok('--bg-canvas', isLight ? '#F5F7FA' : '#090C12');
    const bgSubtle = tok('--bg-subtle', isLight ? '#E8EDF4' : '#161E2E');
    const borderStrong = tok('--border-strong', isLight ? 'rgba(15,23,42,0.18)' : 'rgba(238,242,248,0.14)');
    const textPrimary = tok('--text-primary', isLight ? '#0F172A' : '#EEF2F8');
    const textSecondary = tok('--text-secondary', isLight ? '#415069' : '#98A6BD');
    const textTertiary = tok('--text-tertiary', isLight ? '#536480' : '#8496B2');
    const accent = tok('--accent', isLight ? '#2656C4' : '#5B8DEF');
    const accentGlow = tok('--accent-soft', 'rgba(91, 141, 239, 0.20)');
    const diffEasy = tok('--diff-easy', '#4ADE80');
    const diffMed = tok('--diff-medium', '#FBBF24');
    const diffHard = tok('--diff-hard', '#F87171');

    const canvas = document.createElement('canvas');
    canvas.width = 1200;
    canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = bgCanvas;
    ctx.fillRect(0, 0, 1200, 630);

    const grad = ctx.createRadialGradient(1020, 120, 20, 1020, 120, 420);
    grad.addColorStop(0, accentGlow);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1200, 630);

    ctx.strokeStyle = borderStrong;
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 1104, 534);

    ctx.fillStyle = accent;
    ctx.font = '700 26px "Bricolage Grotesque", sans-serif';
    ctx.fillText(`DSADeck  ·  ${BRAND.domain}`, 96, 120);

    ctx.fillStyle = textPrimary;
    ctx.font = '800 50px "Bricolage Grotesque", sans-serif';
    ctx.fillText(sheet.title, 96, 210, 1008);

    ctx.fillStyle = textSecondary;
    ctx.font = '500 26px "Manrope", sans-serif';
    ctx.fillText(
      `${stats.rank.title}  ·  Level ${stats.rank.level}  ·  ${stats.xp} XP`,
      96,
      264
    );

    ctx.fillStyle = bgSubtle;
    ctx.fillRect(96, 330, 1008, 22);
    ctx.fillStyle = accent;
    ctx.fillRect(96, 330, Math.max(18, (1008 * stats.pct) / 100), 22);

    ctx.fillStyle = textPrimary;
    ctx.font = '700 62px "JetBrains Mono", monospace';
    ctx.fillText(`${stats.pct}%`, 96, 455);
    ctx.fillText(`${streakDays}d`, 390, 455);
    ctx.fillText(`${sheet.reportedSolved}/${sheet.reportedTotal}`, 640, 455);

    ctx.fillStyle = textTertiary;
    ctx.font = '500 20px "Manrope", sans-serif';
    ctx.fillText('COMPLETED', 96, 492);
    ctx.fillText('DAILY STREAK', 390, 492);
    ctx.fillText('PROBLEMS SOLVED', 640, 492);

    ctx.fillStyle = diffEasy;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText(`Easy: ${stats.easy}`, 96, 548);
    ctx.fillStyle = diffMed;
    ctx.fillText(`Med: ${stats.medium}`, 260, 548);
    ctx.fillStyle = diffHard;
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
                <span style={{ color: 'var(--diff-easy)' }}>Easy {stats.easy}</span>
                <span style={{ color: 'var(--diff-medium)' }}>Med {stats.medium}</span>
                <span style={{ color: 'var(--diff-hard)' }}>Hard {stats.hard}</span>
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

        {copyError && (
          <div className="lc-status lc-status-error share-anim" role="alert" style={{ flexDirection: 'column', gap: 6 }}>
            <span>{copyError}</span>
            <input
              type="text"
              readOnly
              className="input mono"
              value={shareText}
              onFocus={(e) => e.currentTarget.select()}
              aria-label="Share summary text"
            />
          </div>
        )}
      </div>
    </div>
  );
};

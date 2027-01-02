import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate } from 'animejs';
import {
  ChevronRight,
  ExternalLink,
  FileText,
  Search,
  RotateCcw,
  CheckCircle2,
  X,
  Bookmark,
  Shuffle,
  Timer,
  Pause,
  Play,
  BookOpen,
  Edit3,
  Clock,
  HelpCircle,
} from 'lucide-react';
import { triggerTopicBurst } from '../utils/burst.js';
import { useModalBehavior } from '../utils/useModalBehavior.js';
import { SHORTCUT_KBD, getSafeExternalUrl, readStorageWithLegacy, writeStorage } from '../utils/brand.js';
import { SelectDropdown } from './ui/SelectDropdown.jsx';
import { BigOCheatSheetPopover } from './BigOCheatSheetPopover.jsx';

const DIFFICULTY_OPTIONS = [
  { value: 'ALL', label: 'All levels' },
  { value: 'EASY', label: 'Easy', dot: 'var(--diff-easy)' },
  { value: 'MEDIUM', label: 'Medium', dot: 'var(--diff-medium)' },
  { value: 'HARD', label: 'Hard', dot: 'var(--diff-hard)' },
];

const STATUS_OPTIONS = [
  { value: 'ALL', label: 'All statuses' },
  { value: 'TODO', label: 'Unsolved', dot: 'var(--text-tertiary)' },
  { value: 'REVISIT', label: 'Revisit', dot: 'var(--diff-medium)' },
  { value: 'SOLVED', label: 'Solved', dot: 'var(--diff-easy)' },
];

const DIFF_LABELS = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
};

const NOTE_PREFIX = '__afnote__:';
const REVISIT_STORAGE_KEY = 'dsadeck-revisit-schedule-v1';
const LEGACY_REVISIT_STORAGE_KEY = 'algoflow-revisit-schedule-v1';
const TIMER_STORAGE_KEY = 'dsadeck-interview-timer-v1';

function parseStructuredNote(raw = '') {
  if (typeof raw === 'string' && raw.startsWith(NOTE_PREFIX)) {
    try {
      const parsed = JSON.parse(raw.slice(NOTE_PREFIX.length));
      return {
        intuition: parsed.intuition || '',
        edgeCases: parsed.edgeCases || '',
        timeComplexity: parsed.timeComplexity || '',
        spaceComplexity: parsed.spaceComplexity || '',
        code: parsed.code || '',
      };
    } catch {
      // Fallback to plain text
    }
  }
  return {
    intuition: raw || '',
    edgeCases: '',
    timeComplexity: '',
    spaceComplexity: '',
    code: '',
  };
}

function serializeStructuredNote(fields) {
  const cleaned = {
    intuition: (fields.intuition || '').trim(),
    edgeCases: (fields.edgeCases || '').trim(),
    timeComplexity: (fields.timeComplexity || '').trim(),
    spaceComplexity: (fields.spaceComplexity || '').trim(),
    code: (fields.code || '').replace(/\s+$/, ''),
  };
  const hasAny = Object.values(cleaned).some(Boolean);
  if (!hasAny) return '';
  return `${NOTE_PREFIX}${JSON.stringify(cleaned)}`;
}

function hasNoteContent(raw) {
  if (!raw) return false;
  const f = parseStructuredNote(raw);
  return Object.values(f).some((v) => v.trim().length > 0);
}

function loadRevisitSchedule() {
  try {
    const raw = readStorageWithLegacy(REVISIT_STORAGE_KEY, LEGACY_REVISIT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function loadTimerState() {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.problemId) return null;
    if (parsed.running && parsed.endAt) {
      const remaining = Math.max(0, Math.ceil((parsed.endAt - Date.now()) / 1000));
      return { ...parsed, remaining, running: remaining > 0 };
    }
    return parsed;
  } catch {
    return null;
  }
}

function formatTimer(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

const CheckIcon = ({ checked }) => {
  const pathRef = useRef(null);

  useEffect(() => {
    const el = pathRef.current;
    if (!el) return;
    if (!checked) {
      el.style.strokeDashoffset = '18';
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.style.strokeDashoffset = '0';
      return;
    }
    animate(el, {
      strokeDashoffset: [18, 0],
      duration: 280,
      ease: 'outExpo',
    });
  }, [checked]);

  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        ref={pathRef}
        d="M2.5 7.3L5.6 10.4L11.5 3.6"
        stroke="var(--accent-contrast)"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ strokeDasharray: 18, strokeDashoffset: checked ? 0 : 18 }}
      />
    </svg>
  );
};

export const ProblemWorkspace = ({
  sheet,
  focusedProblemId,
  requestedTopic,
  onClearFocusedProblem,
  onClearRequestedTopic,
  onToggleSolved,
  onSetStatus,
  onSaveNote,
  onNotify,
}) => {
  const [viewMode, setViewMode] = useState('TOPICS'); // 'TOPICS' | 'REVISIT'
  const [query, setQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [openTopics, setOpenTopics] = useState({});

  // Keep all topic accordions collapsed by default when opening or switching sheets
  useEffect(() => {
    setOpenTopics({});
  }, [sheet.id]);
  const [highlightedId, setHighlightedId] = useState(null);

  const [activeNote, setActiveNote] = useState(null);
  const [noteFields, setNoteFields] = useState(() => parseStructuredNote(''));
  const [initialNoteSerialized, setInitialNoteSerialized] = useState('');
  const [confirmDiscardNote, setConfirmDiscardNote] = useState(false);
  const [revisionReadMode, setRevisionReadMode] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const [revisitMap, setRevisitMap] = useState(loadRevisitSchedule);
  const [timer, setTimer] = useState(loadTimerState);
  const [pendingTimerReplace, setPendingTimerReplace] = useState(null);

  const searchInputRef = useRef(null);
  const noteDrawerRef = useRef(null);
  const pickScrollTimerRef = useRef(null);
  const pickHighlightTimerRef = useRef(null);
  const timerNotifiedRef = useRef(null);

  const isNoteDirty = useMemo(() => {
    if (!activeNote) return false;
    return serializeStructuredNote(noteFields) !== initialNoteSerialized;
  }, [activeNote, noteFields, initialNoteSerialized]);

  const requestCloseNote = () => {
    if (isNoteDirty) {
      setConfirmDiscardNote(true);
      return;
    }
    setConfirmDiscardNote(false);
    setActiveNote(null);
  };

  useModalBehavior(Boolean(activeNote), requestCloseNote, noteDrawerRef);

  useEffect(() => {
    writeStorage(REVISIT_STORAGE_KEY, JSON.stringify(revisitMap));
  }, [revisitMap]);

  useEffect(() => {
    try {
      if (timer) localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(timer));
      else localStorage.removeItem(TIMER_STORAGE_KEY);
    } catch {
      // Ignore storage quota errors
    }
  }, [timer]);

  useEffect(() => {
    return () => {
      if (pickScrollTimerRef.current) window.clearTimeout(pickScrollTimerRef.current);
      if (pickHighlightTimerRef.current) window.clearTimeout(pickHighlightTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      const target = e.target;
      const isTyping =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);
      if (isTyping || activeNote || e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === '/') {
        e.preventDefault();
        setViewMode('TOPICS');
        window.setTimeout(() => searchInputRef.current?.focus(), 20);
      } else if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeNote]);

  useEffect(() => {
    if (!timer || !timer.running) return;
    const id = window.setInterval(() => {
      setTimer((prev) => {
        if (!prev || !prev.running) return prev;
        const remaining = prev.endAt
          ? Math.max(0, Math.ceil((prev.endAt - Date.now()) / 1000))
          : Math.max(0, prev.remaining - 1);
        if (remaining <= 0) {
          if (timerNotifiedRef.current !== prev.problemId) {
            timerNotifiedRef.current = prev.problemId;
            if (onNotify) onNotify(`Time is up for "${prev.title}" (${prev.minutes}m).`);
          }
          return { ...prev, remaining: 0, running: false, endAt: null };
        }
        return { ...prev, remaining };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timer?.running, onNotify]);

  // Handle jump-to-topic from Topic Mastery Rings
  useEffect(() => {
    if (!requestedTopic?.topic) return;
    const topicName = requestedTopic.topic;
    setViewMode('TOPICS');
    setQuery('');
    setDifficultyFilter('ALL');
    setStatusFilter('ALL');
    setOpenTopics((prev) => ({ ...prev, [topicName]: true }));

    const tId = window.setTimeout(() => {
      const slugId = `topic-acc-${topicName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
      document.getElementById(slugId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (onClearRequestedTopic) onClearRequestedTopic();
    }, 90);
    return () => window.clearTimeout(tId);
  }, [requestedTopic, onClearRequestedTopic]);

  // Handle jump-to-problem from Command Palette
  useEffect(() => {
    if (!focusedProblemId) return;
    const target = sheet.problems.find((p) => p.id === focusedProblemId);
    if (!target) return;

    setViewMode('TOPICS');
    setQuery('');
    setDifficultyFilter('ALL');
    setStatusFilter('ALL');
    setOpenTopics((prev) => ({ ...prev, [target.topic]: true }));
    setHighlightedId(target.id);

    window.setTimeout(() => {
      const el = document.getElementById(`prob-row-${target.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);

    const clearId = window.setTimeout(() => {
      setHighlightedId((prev) => (prev === target.id ? null : prev));
      if (onClearFocusedProblem) onClearFocusedProblem();
    }, 3200);
    return () => window.clearTimeout(clearId);
  }, [focusedProblemId, sheet.problems, onClearFocusedProblem]);

  const getStatus = (p) => p.status || (p.solved ? 'SOLVED' : 'UNSOLVED');

  const revisitProblems = useMemo(() => {
    const now = Date.now();
    return sheet.problems
      .filter((p) => getStatus(p) === 'REVISIT')
      .map((p) => {
        const meta = revisitMap[p.id] || { intervalDays: 3, nextReviewAt: now };
        const dueDiffDays = Math.ceil((meta.nextReviewAt - now) / 86400000);
        return {
          ...p,
          intervalDays: meta.intervalDays,
          nextReviewAt: meta.nextReviewAt,
          dueDiffDays,
          isDue: meta.nextReviewAt <= now,
        };
      })
      .sort((a, b) => a.nextReviewAt - b.nextReviewAt);
  }, [sheet.problems, revisitMap]);

  const groupedTopics = useMemo(() => {
    const q = query.trim().toLowerCase();
    const map = new Map();

    sheet.problems.forEach((p) => {
      const st = getStatus(p);
      if (difficultyFilter !== 'ALL' && p.difficulty !== difficultyFilter) return;
      if (statusFilter === 'SOLVED' && st !== 'SOLVED') return;
      if (statusFilter === 'TODO' && st === 'SOLVED') return;
      if (statusFilter === 'REVISIT' && st !== 'REVISIT') return;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.topic.toLowerCase().includes(q) &&
        !p.companyTags.some((c) => c.toLowerCase().includes(q))
      ) {
        return;
      }

      const list = map.get(p.topic) || [];
      list.push(p);
      map.set(p.topic, list);
    });

    return Array.from(map.entries());
  }, [sheet.problems, query, difficultyFilter, statusFilter]);

  const toggleTopic = (topic) => {
    setOpenTopics((prev) => ({
      ...prev,
      [topic]: !prev[topic],
    }));
  };

  const allTopicsExpanded =
    groupedTopics.length > 0 &&
    groupedTopics.every(([topic]) => Boolean(openTopics[topic]));

  const handleToggleAllTopics = () => {
    if (allTopicsExpanded) {
      setOpenTopics({});
    } else {
      const next = {};
      groupedTopics.forEach(([topic]) => {
        next[topic] = true;
      });
      setOpenTopics(next);
    }
  };

  const resetFilters = () => {
    setQuery('');
    setDifficultyFilter('ALL');
    setStatusFilter('ALL');
  };

  const handleToggle = (e, problem) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nextSolved = !problem.solved;
    const topicProblems = sheet.problems.filter((p) => p.topic === problem.topic);
    const wouldCompleteTopic =
      nextSolved &&
      topicProblems.every((p) => (p.id === problem.id ? true : p.solved));

    if (wouldCompleteTopic) {
      triggerTopicBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
    }

    const prevRevisit = revisitMap[problem.id];
    const restoreRevisit = prevRevisit
      ? () => setRevisitMap((prev) => ({ ...prev, [problem.id]: prevRevisit }))
      : undefined;

    if (nextSolved && prevRevisit) {
      setRevisitMap((prev) => {
        const next = { ...prev };
        delete next[problem.id];
        return next;
      });
    }

    onToggleSolved(
      sheet.id,
      problem.id,
      wouldCompleteTopic,
      restoreRevisit ? { onUndo: restoreRevisit } : undefined
    );
  };

  const handleToggleRevisit = (problem, intervalDays = 3) => {
    const currentlyRevisit = getStatus(problem) === 'REVISIT';
    if (currentlyRevisit) {
      const prevRevisit = revisitMap[problem.id];
      const restoreRevisit = prevRevisit
        ? () => setRevisitMap((prev) => ({ ...prev, [problem.id]: prevRevisit }))
        : undefined;
      setRevisitMap((prev) => {
        const next = { ...prev };
        delete next[problem.id];
        return next;
      });
      if (onSetStatus) {
        onSetStatus(
          sheet.id,
          problem.id,
          'UNSOLVED',
          false,
          restoreRevisit ? { onUndo: restoreRevisit } : undefined
        );
      } else {
        onToggleSolved(sheet.id, problem.id, false);
      }
      return;
    }

    setRevisitMap((prev) => ({
      ...prev,
      [problem.id]: {
        intervalDays,
        nextReviewAt: Date.now() + intervalDays * 86400000,
      },
    }));

    if (onSetStatus) {
      onSetStatus(sheet.id, problem.id, 'REVISIT');
    }
  };

  const handleSnoozeRevisit = (problemId, intervalDays) => {
    setRevisitMap((prev) => ({
      ...prev,
      [problemId]: {
        intervalDays,
        nextReviewAt: Date.now() + intervalDays * 86400000,
      },
    }));
  };

  const handlePickRandom = () => {
    const candidates = sheet.problems.filter((p) => {
      const st = getStatus(p);
      if (st === 'SOLVED') return false;
      if (difficultyFilter !== 'ALL' && p.difficulty !== difficultyFilter) return false;
      return true;
    });

    if (candidates.length === 0) return;

    // Prioritize weakest topic (lowest completion ratio)
    const topicRatios = new Map();
    sheet.problems.forEach((p) => {
      const cur = topicRatios.get(p.topic) || { solved: 0, total: 0 };
      cur.total += 1;
      if (p.solved) cur.solved += 1;
      topicRatios.set(p.topic, cur);
    });

    let lowestRatio = Infinity;
    candidates.forEach((p) => {
      const stats = topicRatios.get(p.topic);
      const ratio = stats ? stats.solved / Math.max(1, stats.total) : 0;
      if (ratio < lowestRatio) lowestRatio = ratio;
    });

    const weakestPool = candidates.filter((p) => {
      const stats = topicRatios.get(p.topic);
      const ratio = stats ? stats.solved / Math.max(1, stats.total) : 0;
      return Math.abs(ratio - lowestRatio) < 0.001;
    });

    const pool = weakestPool.length > 0 ? weakestPool : candidates;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const pickedStats = topicRatios.get(picked.topic) || { solved: 0, total: 1 };

    setViewMode('TOPICS');
    setQuery('');
    setStatusFilter('ALL');
    setOpenTopics((prev) => ({ ...prev, [picked.topic]: true }));
    setHighlightedId(picked.id);
    onNotify?.(`Picked "${picked.title}" · ${picked.topic} (${pickedStats.solved}/${pickedStats.total} solved)`);

    if (pickScrollTimerRef.current) window.clearTimeout(pickScrollTimerRef.current);
    if (pickHighlightTimerRef.current) window.clearTimeout(pickHighlightTimerRef.current);

    pickScrollTimerRef.current = window.setTimeout(() => {
      const el = document.getElementById(`prob-row-${picked.id}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);

    pickHighlightTimerRef.current = window.setTimeout(() => {
      setHighlightedId((prev) => (prev === picked.id ? null : prev));
    }, 3500);
  };

  const applyInterviewTimer = (problem, minutes = 25) => {
    timerNotifiedRef.current = null;
    const remaining = minutes * 60;
    setTimer({
      problemId: problem.id,
      title: problem.title,
      minutes,
      remaining,
      endAt: Date.now() + remaining * 1000,
      running: true,
    });
    setPendingTimerReplace(null);
  };

  const startInterviewTimer = (problem, minutes = 25) => {
    if (timer && timer.running && timer.problemId !== problem.id) {
      setPendingTimerReplace({ problem, minutes });
      return;
    }
    applyInterviewTimer(problem, minutes);
  };

  const openNoteDrawer = (problem, readOnly = false) => {
    const parsed = parseStructuredNote(problem.note || '');
    setActiveNote(problem);
    setNoteFields(parsed);
    setInitialNoteSerialized(serializeStructuredNote(parsed));
    setConfirmDiscardNote(false);
    setRevisionReadMode(readOnly);
  };

  const saveAndCloseNote = () => {
    if (!activeNote) return;
    const serialized = serializeStructuredNote(noteFields);
    onSaveNote(sheet.id, activeNote.id, serialized);
    setConfirmDiscardNote(false);
    setActiveNote(null);
  };

  const hasActiveFilters =
    query.trim().length > 0 || difficultyFilter !== 'ALL' || statusFilter !== 'ALL';

  const unsolvedCount = sheet.problems.filter((p) => getStatus(p) !== 'SOLVED').length;

  return (
    <section className="section" id="workspace">
      <div className="container">
        <div className="section-header">
          <div>
            <h2 className="section-title">{sheet.shortTitle} Workspace</h2>
            <p className="section-subtitle">
              Track patterns by topic, queue revisits with spaced repetition, time your solves, and log complexity notes.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-2)' }}>
            {unsolvedCount > 0 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePickRandom}
                title="Picks an unsolved question from your lowest-completion topic"
              >
                <Shuffle size={15} />
                Pick weakest topic
              </button>
            )}
            <BigOCheatSheetPopover sheetSlug={sheet.slug} />
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowShortcuts((prev) => !prev)}
              aria-expanded={showShortcuts}
              aria-label="Toggle keyboard shortcuts guide"
              title="Keyboard shortcuts (?)"
              style={{ fontSize: 'var(--text-xs)' }}
            >
              <HelpCircle size={15} />
              Shortcuts
            </button>
            <span className="badge badge-accent mono">
              {sheet.problems.filter((p) => p.solved).length} / {sheet.problems.length} solved
            </span>
          </div>
        </div>

        <div
          className="shortcuts-collapse"
          data-open={showShortcuts ? 'true' : 'false'}
          aria-hidden={!showShortcuts}
        >
          <div className="accordion-collapse-inner" inert={!showShortcuts || undefined}>
            <div className="analytics-panel" style={{ marginBottom: 'var(--space-5)', padding: 'var(--space-4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-3)' }}>
                <strong style={{ fontSize: 'var(--text-sm)' }}>Workspace shortcuts</strong>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setShowShortcuts(false)}
                  aria-label="Close shortcuts guide"
                  style={{ padding: 4 }}
                >
                  <X size={14} />
                </button>
              </div>
              <div className="shortcuts-grid">
                <div className="shortcut-row"><span>Focus problem search</span><kbd className="cmd-kbd">/</kbd></div>
                <div className="shortcut-row"><span>Open command palette</span><kbd className="cmd-kbd">{SHORTCUT_KBD}</kbd></div>
                <div className="shortcut-row"><span>Close dialog or drawer</span><kbd className="cmd-kbd">Esc</kbd></div>
                <div className="shortcut-row"><span>Toggle this guide</span><kbd className="cmd-kbd">?</kbd></div>
              </div>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginTop: 'var(--space-3)' }}>
                Revisit Queue uses 3, 7, and 14-day spaced repetition intervals. Pick weakest topic selects an unsolved problem from the topic with the lowest completion ratio.
              </p>
            </div>
          </div>
        </div>

        {/* Workspace View Switcher: All Topics | Revisit Queue */}
        <div className="ws-tabs" role="tablist" aria-label="Workspace view">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'TOPICS'}
            className={`ws-tab ${viewMode === 'TOPICS' ? 'active' : ''}`}
            onClick={() => setViewMode('TOPICS')}
          >
            All Topics
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'REVISIT'}
            className={`ws-tab ${viewMode === 'REVISIT' ? 'active' : ''}`}
            onClick={() => setViewMode('REVISIT')}
          >
            <Bookmark size={14} />
            Revisit Queue
            {revisitProblems.length > 0 && (
              <span className="ws-tab-badge mono">{revisitProblems.length}</span>
            )}
          </button>
        </div>

        {viewMode === 'REVISIT' ? (
          revisitProblems.length === 0 ? (
            <div className="state-panel">
              <div className="state-icon-box">
                <Bookmark size={22} strokeWidth={1.8} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: 6 }}>
                  Your Revisit Queue is empty
                </h3>
                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', maxWidth: '48ch', marginInline: 'auto' }}>
                  Click the bookmark icon on any tricky problem to schedule it for spaced-repetition review in 3, 7, or 14 days.
                </p>
              </div>
              <button type="button" className="btn btn-secondary" onClick={() => setViewMode('TOPICS')}>
                Browse topics
              </button>
            </div>
          ) : (
            <div className="revisit-list">
              {revisitProblems.map((problem) => (
                <div
                  key={problem.id}
                  className={`revisit-card ${problem.isDue ? 'due' : ''}`}
                >
                  <div className="revisit-card-main">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <a
                          className="problem-title problem-title-link"
                          href={getSafeExternalUrl(problem.platformUrl)}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${problem.title} on ${problem.platformLabel}`}
                        >
                          {problem.title}
                        </a>
                        <span
                          className={`badge ${
                            problem.difficulty === 'EASY'
                              ? 'badge-easy'
                              : problem.difficulty === 'MEDIUM'
                              ? 'badge-medium'
                              : 'badge-hard'
                          }`}
                        >
                          {DIFF_LABELS[problem.difficulty]}
                        </span>
                        <span className={`badge mono ${problem.isDue ? 'badge-hard' : 'badge-accent'}`}>
                          <Clock size={11} />
                          {problem.isDue
                            ? 'Due now'
                            : `In ${problem.dueDiffDays}d`}
                        </span>
                      </div>
                      <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)', marginTop: 4 }}>
                        {problem.topic} · Interval: {problem.intervalDays}d (local schedule)
                      </p>
                    </div>

                    <div className="revisit-actions">
                      <div className="filter-group" role="group" aria-label="Set spaced repetition interval">
                        {[3, 7, 14].map((d) => (
                          <button
                            key={d}
                            type="button"
                            className={`filter-pill ${problem.intervalDays === d ? 'active' : ''}`}
                            onClick={() => handleSnoozeRevisit(problem.id, d)}
                          >
                            {d}d
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={() => openNoteDrawer(problem, true)}
                      >
                        <BookOpen size={14} />
                        Revision notes
                      </button>

                      <a
                        href={getSafeExternalUrl(problem.platformUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-ghost"
                        aria-label={`Open ${problem.title} on ${problem.platformLabel}`}
                      >
                        <span>{problem.platformLabel}</span>
                        <ExternalLink size={14} />
                      </a>

                      <button
                        type="button"
                        className="btn btn-primary"
                        onClick={(e) => handleToggle(e, problem)}
                      >
                        <CheckCircle2 size={14} />
                        Mark solved
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <>
            <div className="workspace-toolbar">
              <div className="search-input-wrap">
                <Search size={16} className="search-icon" />
                <input
                  ref={searchInputRef}
                  type="search"
                  className="input input-with-icon"
                  placeholder="Search problem, topic, or company (press /)"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  aria-label="Search problems"
                />
              </div>

              <SelectDropdown
                className="toolbar-select"
                value={difficultyFilter}
                onChange={setDifficultyFilter}
                ariaLabel="Filter by difficulty"
                options={DIFFICULTY_OPTIONS}
              />

              <SelectDropdown
                className="toolbar-select"
                value={statusFilter}
                onChange={setStatusFilter}
                ariaLabel="Filter by status"
                options={STATUS_OPTIONS}
              />

              {groupedTopics.length > 0 && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={handleToggleAllTopics}
                  style={{ fontSize: 'var(--text-xs)' }}
                >
                  {allTopicsExpanded ? 'Collapse all' : 'Expand all'}
                </button>
              )}
            </div>

            {groupedTopics.length === 0 ? (
              <div className="state-panel">
                <div className="state-icon-box">
                  <Search size={22} strokeWidth={1.8} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 6 }}>
                    No problems match your current filters
                  </h3>
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginInline: 'auto' }}>
                    Try broadening your search keyword or clearing the difficulty and status filters
                    to see all problems in {sheet.shortTitle}.
                  </p>
                </div>
                {hasActiveFilters && (
                  <button type="button" className="btn btn-secondary" onClick={resetFilters}>
                    <RotateCcw size={15} />
                    Reset all filters
                  </button>
                )}
              </div>
            ) : (
              <div className="accordion-list">
                {groupedTopics.map(([topic, problems]) => {
                  const allTopicProblems = sheet.problems.filter((p) => p.topic === topic);
                  const solvedCount = allTopicProblems.filter((p) => p.solved).length;
                  const pct = Math.round((solvedCount / Math.max(1, allTopicProblems.length)) * 100);
                  const isOpen = hasActiveFilters ? true : Boolean(openTopics[topic]);

                  return (
                    <div
                      className="accordion-item"
                      key={topic}
                      id={`topic-acc-${topic.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                      data-open={isOpen ? 'true' : 'false'}
                    >
                      <button
                        type="button"
                        className="accordion-trigger"
                        onClick={() => toggleTopic(topic)}
                        aria-expanded={isOpen}
                      >
                        <div className="accordion-title-group">
                          <ChevronRight
                            size={18}
                            className="accordion-chevron"
                            aria-hidden="true"
                          />
                          <span className="accordion-title">{topic}</span>
                          {pct === 100 && (
                            <span className="badge badge-accent">
                              <CheckCircle2 size={12} />
                              Mastered
                            </span>
                          )}
                        </div>

                        <div className="accordion-meta">
                          <span className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)' }}>
                            {solvedCount}/{allTopicProblems.length} Solved
                          </span>
                          <div className="accordion-progress-bar">
                            <div className="progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </button>

                      <div
                        className="accordion-collapse"
                        data-open={isOpen ? 'true' : 'false'}
                        aria-hidden={!isOpen}
                      >
                        <div className="accordion-collapse-inner" inert={!isOpen || undefined}>
                          <div className="problem-rows">
                          {problems.map((problem) => {
                            const st = getStatus(problem);
                            const isRevisit = st === 'REVISIT';
                            const isHighlighted = highlightedId === problem.id;
                            const isTimerActive = timer?.problemId === problem.id;
                            const hasNote = hasNoteContent(problem.note);

                            return (
                              <div
                                id={`prob-row-${problem.id}`}
                                className={`problem-row ${problem.solved ? 'solved' : ''} ${isRevisit ? 'revisit' : ''} ${isHighlighted ? 'highlighted' : ''}`}
                                key={problem.id}
                              >
                                <button
                                  type="button"
                                  className={`check-btn ${problem.solved ? 'checked' : ''}`}
                                  onClick={(e) => handleToggle(e, problem)}
                                  aria-label={`Mark ${problem.title} as ${problem.solved ? 'unsolved' : 'solved'}`}
                                  aria-pressed={problem.solved}
                                >
                                  <CheckIcon checked={problem.solved} />
                                </button>

                                <div className="problem-title-wrap">
                                  <a
                                    className="problem-title problem-title-link"
                                    href={getSafeExternalUrl(problem.platformUrl)}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`Open ${problem.title} on ${problem.platformLabel}`}
                                  >
                                    <span>{problem.title}</span>
                                    <ExternalLink size={12} className="problem-title-ext" aria-hidden="true" />
                                  </a>
                                  {problem.companyTags.length > 0 && (
                                    <div className="company-tags">
                                      {problem.companyTags.map((company) => (
                                        <span className="company-tag" key={company}>
                                          {company}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                <span
                                  className={`badge ${
                                    problem.difficulty === 'EASY'
                                      ? 'badge-easy'
                                      : problem.difficulty === 'MEDIUM'
                                      ? 'badge-medium'
                                      : 'badge-hard'
                                  }`}
                                >
                                  {DIFF_LABELS[problem.difficulty]}
                                </span>

                                <div className="problem-row-extra" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <button
                                    type="button"
                                    className={`btn btn-ghost row-icon-btn ${isRevisit ? 'revisit-active' : ''}`}
                                    onClick={() => handleToggleRevisit(problem)}
                                    title={isRevisit ? 'Remove from Revisit Queue' : 'Add to Revisit Queue (3d)'}
                                    aria-label={isRevisit ? `Remove ${problem.title} from revisit queue` : `Mark ${problem.title} for revisit`}
                                  >
                                    <Bookmark size={14} fill={isRevisit ? 'currentColor' : 'none'} />
                                    <span className="row-action-label">{isRevisit ? 'Queued' : 'Revisit'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    className={`btn btn-ghost row-icon-btn ${isTimerActive ? 'timer-active' : ''}`}
                                    onClick={() => startInterviewTimer(problem, 25)}
                                    title="Start 25m interview timer"
                                    aria-label={`Start interview timer for ${problem.title}`}
                                  >
                                    <Timer size={14} />
                                    <span className="row-action-label">Timer</span>
                                  </button>

                                  <button
                                    type="button"
                                    className="btn btn-ghost"
                                    onClick={() => openNoteDrawer(problem, false)}
                                    aria-label={`Edit note for ${problem.title}`}
                                    style={{
                                      color: hasNote ? 'var(--accent)' : 'var(--text-secondary)',
                                    }}
                                  >
                                    <FileText size={15} />
                                    <span>{hasNote ? 'Note' : 'Add note'}</span>
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Timer Replace Confirmation Modal (F7 — centered near attention) */}
      {pendingTimerReplace && (
        <div
          className="drawer-backdrop"
          style={{ justifyContent: 'center', alignItems: 'center', padding: 'var(--space-4)' }}
          role="alertdialog"
          aria-modal="true"
          aria-label="Replace active interview timer"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingTimerReplace(null);
          }}
        >
          <div className="cmd-card" style={{ maxWidth: 420, padding: 'var(--space-5)' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: 'var(--space-2)' }}>
              Replace active timer?
            </h3>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-5)' }}>
              Stop the timer for <strong>{timer?.title}</strong> and start a {pendingTimerReplace.minutes}-minute session for{' '}
              <strong>{pendingTimerReplace.problem.title}</strong>?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
              <button type="button" className="btn btn-ghost" onClick={() => setPendingTimerReplace(null)}>
                Keep current
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => applyInterviewTimer(pendingTimerReplace.problem, pendingTimerReplace.minutes)}
              >
                Replace timer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Interview Timer Pill */}
      {timer && (
        <div
          className={`interview-timer-pill ${timer.remaining <= 300 ? 'warning' : ''} ${timer.remaining === 0 ? 'done' : ''}`}
          role="timer"
          aria-live="polite"
        >
          <Timer size={16} />
          <div className="interview-timer-meta">
            <span className="interview-timer-title">{timer.title}</span>
            <span className="interview-timer-clock mono">{formatTimer(timer.remaining)}</span>
          </div>

          <div className="interview-timer-controls">
            <button
              type="button"
              className="timer-mini-btn"
              onClick={() =>
                setTimer((prev) => {
                  if (!prev) return prev;
                  const nextRunning = !prev.running;
                  return {
                    ...prev,
                    running: nextRunning,
                    endAt: nextRunning ? Date.now() + prev.remaining * 1000 : null,
                  };
                })
              }
              aria-label={timer.running ? 'Pause timer' : 'Resume timer'}
            >
              {timer.running ? <Pause size={13} /> : <Play size={13} />}
            </button>
            <button
              type="button"
              className="timer-mini-btn mono"
              onClick={() =>
                setTimer((prev) => {
                  if (!prev) return prev;
                  const nextMinutes = prev.minutes === 25 ? 45 : 25;
                  const remaining = nextMinutes * 60;
                  timerNotifiedRef.current = null;
                  return {
                    ...prev,
                    minutes: nextMinutes,
                    remaining,
                    endAt: Date.now() + remaining * 1000,
                    running: true,
                  };
                })
              }
              title="Switch between 25m and 45m"
            >
              {timer.minutes === 25 ? '45m' : '25m'}
            </button>
            <button
              type="button"
              className="timer-mini-btn"
              onClick={() =>
                setTimer((prev) => {
                  if (!prev) return prev;
                  timerNotifiedRef.current = null;
                  return { ...prev, remaining: prev.minutes * 60, endAt: null, running: false };
                })
              }
              aria-label="Reset timer"
            >
              <RotateCcw size={13} />
            </button>
            <button
              type="button"
              className="timer-mini-btn"
              onClick={() => setTimer(null)}
              aria-label="Close timer"
            >
              <X size={13} />
            </button>
          </div>
        </div>
      )}

      {/* Structured Personal Notes & Complexity Log Drawer */}
      {activeNote && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="note-drawer-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) requestCloseNote();
          }}
        >
          <div
            className="drawer-panel drawer-panel-wide note-drawer"
            ref={noteDrawerRef}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's' && !revisionReadMode) {
                e.preventDefault();
                saveAndCloseNote();
              }
            }}
          >
            <div className="note-drawer-header">
              <div className="note-drawer-heading">
                <h3 id="note-drawer-title" className="note-drawer-title">
                  <span>{activeNote.title}</span>
                  {isNoteDirty && (
                    <span className="badge badge-medium">Unsaved</span>
                  )}
                </h3>
                <p className="note-drawer-subtitle">
                  {activeNote.topic} · Personal complexity &amp; revision log
                </p>
              </div>
              <div className="note-drawer-actions">
                <button
                  type="button"
                  className="btn btn-secondary note-mode-btn"
                  onClick={() => setRevisionReadMode((prev) => !prev)}
                >
                  {revisionReadMode ? <Edit3 size={13} /> : <BookOpen size={13} />}
                  {revisionReadMode ? 'Edit' : 'Revision view'}
                </button>
                <button
                  type="button"
                  className="btn btn-icon"
                  onClick={requestCloseNote}
                  aria-label="Close notes drawer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="note-drawer-body">
              {revisionReadMode ? (
                <div className="revision-card">
                  <div className="revision-complexity-row">
                    <div className="revision-pill">
                      <span>Time</span>
                      <strong className="mono">{noteFields.timeComplexity || '—'}</strong>
                    </div>
                    <div className="revision-pill">
                      <span>Space</span>
                      <strong className="mono">{noteFields.spaceComplexity || '—'}</strong>
                    </div>
                  </div>

                  <div>
                    <h4 className="revision-heading">Intuition &amp; Approach</h4>
                    <p className={`revision-body ${!noteFields.intuition ? 'revision-empty' : ''}`}>
                      {noteFields.intuition || 'No approach saved yet. Switch to Edit to add one.'}
                    </p>
                  </div>

                  {noteFields.edgeCases && (
                    <div>
                      <h4 className="revision-heading">Edge Cases</h4>
                      <p className="revision-body">{noteFields.edgeCases}</p>
                    </div>
                  )}

                  {noteFields.code && (
                    <div>
                      <h4 className="revision-heading">Code Snippet</h4>
                      <pre className="revision-code mono">{noteFields.code}</pre>
                    </div>
                  )}
                </div>
              ) : (
                <div className="note-form-grid">
                  <label className="note-field">
                    <span>Intuition / Approach</span>
                    <textarea
                      data-autofocus
                      className="textarea note-textarea"
                      placeholder="Key pattern, invariant, or why this approach works..."
                      value={noteFields.intuition}
                      onChange={(e) =>
                        setNoteFields((prev) => ({ ...prev, intuition: e.target.value }))
                      }
                    />
                  </label>

                  <div className="note-complexity-grid">
                    <label className="note-field">
                      <span>Time Complexity</span>
                      <input
                        type="text"
                        className="input note-input mono"
                        placeholder="e.g. O(n log n)"
                        value={noteFields.timeComplexity}
                        onChange={(e) =>
                          setNoteFields((prev) => ({ ...prev, timeComplexity: e.target.value }))
                        }
                      />
                    </label>
                    <label className="note-field">
                      <span>Space Complexity</span>
                      <input
                        type="text"
                        className="input note-input mono"
                        placeholder="e.g. O(1)"
                        value={noteFields.spaceComplexity}
                        onChange={(e) =>
                          setNoteFields((prev) => ({ ...prev, spaceComplexity: e.target.value }))
                        }
                      />
                    </label>
                  </div>

                  <label className="note-field">
                    <span>Edge Cases</span>
                    <input
                      type="text"
                      className="input note-input"
                      placeholder="Empty array, duplicates, negative values, integer overflow..."
                      value={noteFields.edgeCases}
                      onChange={(e) =>
                        setNoteFields((prev) => ({ ...prev, edgeCases: e.target.value }))
                      }
                    />
                  </label>

                  <label className="note-field">
                    <span>Code Snippet <em className="note-optional">(optional)</em></span>
                    <textarea
                      className="textarea note-textarea note-textarea-code mono"
                      placeholder={'// Paste your clean final solution snippet here...'}
                      spellCheck={false}
                      value={noteFields.code}
                      onChange={(e) =>
                        setNoteFields((prev) => ({ ...prev, code: e.target.value }))
                      }
                    />
                  </label>
                </div>
              )}
            </div>

            {confirmDiscardNote && (
              <div className="dirty-confirm-bar" role="alert">
                <span>Discard unsaved changes to your notes?</span>
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ fontSize: 'var(--text-xs)' }}
                    onClick={() => setConfirmDiscardNote(false)}
                  >
                    Keep editing
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: 'var(--text-xs)', borderColor: 'var(--diff-hard)', color: 'var(--diff-hard)' }}
                    onClick={() => {
                      setConfirmDiscardNote(false);
                      setActiveNote(null);
                    }}
                  >
                    Discard
                  </button>
                </div>
              </div>
            )}

            <div className="note-drawer-footer">
              <button type="button" className="btn btn-secondary" onClick={requestCloseNote}>
                Close
              </button>
              {!revisionReadMode && (
                <button type="button" className="btn btn-primary" onClick={saveAndCloseNote}>
                  Save notes
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

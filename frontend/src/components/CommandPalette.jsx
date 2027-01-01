import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Layers,
  Sun,
  Moon,
  Link2,
  Home,
  Code2,
  CornerDownLeft,
  Bookmark,
} from 'lucide-react';
import { useModalBehavior } from '../utils/useModalBehavior.js';
import { SHORTCUT_KBD } from '../utils/brand.js';

export const CommandPalette = ({
  isOpen,
  onClose,
  sheets,
  theme,
  user,
  onNavigate,
  onOpenSheet,
  onToggleTheme,
  onOpenLeetCode,
  onJumpToProblem,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);
  const cardRef = useRef(null);

  useModalBehavior(isOpen, onClose, cardRef);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = [];

    // Quick Actions
    const actions = [
      {
        id: 'act-home',
        group: 'Actions',
        label: 'Go to Sheets Hub',
        hint: 'Home',
        icon: Home,
        run: () => onNavigate('/'),
      },
      {
        id: 'act-theme',
        group: 'Actions',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        hint: 'Theme',
        icon: theme === 'dark' ? Sun : Moon,
        run: () => onToggleTheme(),
      },
    ];

    if (user) {
      actions.push({
        id: 'act-lc',
        group: 'Actions',
        label: user.leetcodeUsername
          ? `LeetCode Sync (@${user.leetcodeUsername})`
          : 'Connect LeetCode ID',
        hint: 'Sync',
        icon: Link2,
        run: () => onOpenLeetCode(),
      });
    }

    actions.forEach((a) => {
      if (!q || a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)) {
        list.push(a);
      }
    });

    // Sheets
    sheets.forEach((s) => {
      if (!q || s.title.toLowerCase().includes(q) || s.shortTitle.toLowerCase().includes(q)) {
        list.push({
          id: `sheet-${s.id}`,
          group: 'Sheets',
          label: s.title,
          hint: `${s.reportedSolved}/${s.reportedTotal}`,
          icon: Layers,
          run: () => onOpenSheet(s.slug),
        });
      }
    });

    // Problems (only search loaded problems, cap at 12 for snappy UX)
    let probCount = 0;
    let unloadedCount = 0;
    for (const s of sheets) {
      if (!s.problems || s.problems.length === 0) {
        unloadedCount += 1;
        continue;
      }
      for (const p of s.problems) {
        if (probCount >= 12) break;
        const matches =
          q &&
          (p.title.toLowerCase().includes(q) ||
            p.topic.toLowerCase().includes(q) ||
            (p.companyTags || []).some((c) => c.toLowerCase().includes(q)));
        if (matches) {
          probCount += 1;
          list.push({
            id: `prob-${s.id}-${p.id}`,
            group: 'Problems',
            label: p.title,
            hint: `${s.shortTitle} · ${p.topic}`,
            icon: p.status === 'REVISIT' ? Bookmark : Code2,
            run: () => onJumpToProblem(s.slug, p),
          });
        }
      }
    }

    if (q && probCount === 0 && unloadedCount > 0) {
      list.push({
        id: 'search-hint-unloaded',
        group: 'Tip',
        label: `Open a sheet first to search its problems`,
        hint: `${unloadedCount} sheet${unloadedCount > 1 ? 's' : ''} not yet loaded`,
        icon: Layers,
        run: () => onNavigate('/'),
      });
    }

    return list;
  }, [query, sheets, theme, user, onNavigate, onOpenSheet, onToggleTheme, onOpenLeetCode, onJumpToProblem]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!isOpen) return;
    const activeEl = cardRef.current?.querySelector('[role="option"][aria-selected="true"]');
    if (activeEl instanceof HTMLElement) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        items[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, items, activeIndex, onClose]);

  if (!isOpen) return null;

  let lastGroup = null;

  return (
    <div
      className="cmd-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmd-card" ref={cardRef}>
        <div className="cmd-input-row">
          <Search size={17} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
          <input
            ref={inputRef}
            type="text"
            className="cmd-input"
            placeholder={
              sheets.some((s) => !s.problems || s.problems.length === 0)
                ? 'Search commands, sheets & opened problems...'
                : 'Jump to a sheet, problem, or action...'
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search commands, sheets, and problems"
          />
          <kbd className="cmd-kbd">ESC</kbd>
        </div>

        <div className="cmd-list" role="listbox">
          {items.length === 0 ? (
            <div className="cmd-empty">
              <div>No matching commands, sheets, or problems for &ldquo;{query}&rdquo;.</div>
              {sheets.some((s) => !s.problems || s.problems.length === 0) && (
                <div style={{ marginTop: 6, fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                  Searching opened sheets only — open a sheet to index all of its problems.
                </div>
              )}
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              const isSelected = idx === activeIndex;

              return (
                <React.Fragment key={item.id}>
                  {showGroup && <div className="cmd-group-label">{item.group}</div>}
                  <button
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`cmd-item ${isSelected ? 'active' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      item.run();
                      onClose();
                    }}
                  >
                    <Icon size={15} className="cmd-item-icon" />
                    <span className="cmd-item-label">{item.label}</span>
                    <span className="cmd-item-hint mono">{item.hint}</span>
                    {isSelected && <CornerDownLeft size={13} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="cmd-footer">
          <span>
            <kbd className="cmd-kbd">↑↓</kbd> navigate
          </span>
          <span>
            <kbd className="cmd-kbd">↵</kbd> select
          </span>
          <span>
            <kbd className="cmd-kbd">{SHORTCUT_KBD}</kbd> toggle
          </span>
        </div>
      </div>
    </div>
  );
};

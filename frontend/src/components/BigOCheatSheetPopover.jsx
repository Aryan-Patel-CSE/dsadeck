import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { BookOpen, ExternalLink, X } from 'lucide-react';

function getCreatorPreference(sheetSlug = '') {
  if (sheetSlug.includes('kunal')) return { name: 'Kunal Kushwaha', query: 'kunal kushwaha' };
  if (sheetSlug.includes('neetcode') || sheetSlug.includes('blind')) return { name: 'NeetCode', query: 'neetcode' };
  if (sheetSlug.includes('striver')) return { name: 'Striver', query: 'striver takeuforward' };
  if (sheetSlug.includes('apna')) return { name: 'Apna College', query: 'apna college dsa' };
  return { name: 'Striver', query: 'striver takeuforward' };
}

function buildLectureUrl(topicQuery, creatorQuery) {
  const full = `${creatorQuery} ${topicQuery} lecture`.trim();
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(full)}`;
}

const PATTERNS = [
  {
    name: 'Two pointers',
    time: 'O(n)',
    space: 'O(1)',
    cue: 'Sorted array, pair/triplet sum, or in-place partitioning',
    lectureQuery: 'two pointers',
  },
  {
    name: 'Sliding window',
    time: 'O(n)',
    space: 'O(k)',
    cue: 'Contiguous subarray or substring with a length or sum rule',
    lectureQuery: 'sliding window',
  },
  {
    name: 'Binary search',
    time: 'O(log n)',
    space: 'O(1)',
    cue: 'Sorted data or monotonic answer space ("min/max feasible")',
    lectureQuery: 'binary search',
  },
  {
    name: 'Prefix sum + hash map',
    time: 'O(n)',
    space: 'O(n)',
    cue: 'Subarray count or target sum with negative numbers',
    lectureQuery: 'prefix sum hashmap subarray',
  },
  {
    name: 'Monotonic stack',
    time: 'O(n)',
    space: 'O(n)',
    cue: 'Next greater/smaller element, span, or histogram area',
    lectureQuery: 'monotonic stack next greater element',
  },
  {
    name: 'BFS / DFS (graph & tree)',
    time: 'O(V + E)',
    space: 'O(V)',
    cue: 'Shortest unweighted path (BFS) or reachability / cycles (DFS)',
    lectureQuery: 'bfs dfs graph traversal',
  },
  {
    name: 'Heap / priority queue',
    time: 'O(n log k)',
    space: 'O(k)',
    cue: 'Top-K items, merging sorted streams, or running median',
    lectureQuery: 'heap priority queue',
  },
  {
    name: 'Dynamic programming',
    time: 'O(states × trans)',
    space: 'O(states)',
    cue: 'Overlapping subproblems with optimal substructure',
    lectureQuery: 'dynamic programming playlist',
  },
  {
    name: 'Union-Find (DSU)',
    time: 'O(α(n))',
    space: 'O(n)',
    cue: 'Dynamic connected components or Kruskal MST cycles',
    lectureQuery: 'disjoint set union by rank',
  },
  {
    name: 'Backtracking',
    time: 'O(b^d)',
    space: 'O(d)',
    cue: 'Enumerate subsets, permutations, or constraint search',
    lectureQuery: 'recursion backtracking',
  },
];

const COMPLEXITIES = [
  { notation: 'O(1)', label: 'Constant', limit: 'any n', fill: 8, example: 'Hash lookup, array index' },
  { notation: 'O(log n)', label: 'Logarithmic', limit: 'n ≤ 10¹⁸', fill: 18, example: 'Binary search, heap push' },
  { notation: 'O(n)', label: 'Linear', limit: 'n ≤ 10⁷', fill: 34, example: 'Single scan, two pointers' },
  { notation: 'O(n log n)', label: 'Linearithmic', limit: 'n ≤ 10⁵', fill: 52, example: 'Merge sort, Dijkstra' },
  { notation: 'O(n²)', label: 'Quadratic', limit: 'n ≤ 3×10³', fill: 72, example: 'Nested loop, 2D grid DP' },
  { notation: 'O(2ⁿ)', label: 'Exponential', limit: 'n ≤ 20', fill: 88, example: 'Subsets, naive recursion' },
  { notation: 'O(n!)', label: 'Factorial', limit: 'n ≤ 10', fill: 100, example: 'All permutations' },
];

export const BigOCheatSheetPopover = ({ sheetSlug = '' }) => {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('PATTERNS'); // 'PATTERNS' | 'BIGO'
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const panelId = useId();

  const creator = useMemo(() => getCreatorPreference(sheetSlug), [sheetSlug]);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div className="cheatsheet-wrap" ref={rootRef} data-open={open ? 'true' : 'false'}>
      <button
        ref={triggerRef}
        type="button"
        className="btn btn-ghost cheatsheet-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={panelId}
        title="Quick Big-O and DSA pattern reference"
      >
        <BookOpen size={15} />
        Cheat sheet
      </button>

      {open && (
        <div
          id={panelId}
          className="cheatsheet-popover"
          role="dialog"
          aria-label="Big-O and pattern cheat sheet"
        >
          <div className="cheatsheet-header">
            <div className="cheatsheet-tabs" role="tablist" aria-label="Cheat sheet sections">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'PATTERNS'}
                className={`cheatsheet-tab ${tab === 'PATTERNS' ? 'active' : ''}`}
                onClick={() => setTab('PATTERNS')}
              >
                Patterns
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'BIGO'}
                className={`cheatsheet-tab ${tab === 'BIGO' ? 'active' : ''}`}
                onClick={() => setTab('BIGO')}
              >
                Big-O guide
              </button>
            </div>

            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label="Close cheat sheet"
              style={{ padding: 4 }}
            >
              <X size={14} />
            </button>
          </div>

          <div className="cheatsheet-body">
            {tab === 'PATTERNS' ? (
              <div className="cheatsheet-list" role="tabpanel" aria-label="DSA patterns">
                {PATTERNS.map((item) => (
                  <div className="cheatsheet-pattern-row" key={item.name}>
                    <div className="cheatsheet-pattern-top">
                      <span className="cheatsheet-pattern-name">{item.name}</span>
                      <span className="cheatsheet-complexity mono">
                        {item.time}
                        <span className="cheatsheet-sep" aria-hidden="true">/</span>
                        <span className="cheatsheet-space">{item.space}</span>
                      </span>
                    </div>
                    <div className="cheatsheet-pattern-bottom">
                      <p className="cheatsheet-pattern-cue">{item.cue}</p>
                      <a
                        href={buildLectureUrl(item.lectureQuery, creator.query)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cheatsheet-lecture-link"
                        title={`Open ${creator.name} lectures for ${item.name} on YouTube`}
                      >
                        Lecture
                        <ExternalLink size={11} strokeWidth={2} aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="cheatsheet-list" role="tabpanel" aria-label="Big-O growth rates">
                <div className="cheatsheet-bigo-head mono">
                  <span>Order</span>
                  <span>Safe input</span>
                </div>
                {COMPLEXITIES.map((row) => (
                  <div className="cheatsheet-bigo-row" key={row.notation}>
                    <div className="cheatsheet-bigo-top">
                      <span className="cheatsheet-bigo-notation mono">{row.notation}</span>
                      <span className="cheatsheet-bigo-limit mono">{row.limit}</span>
                    </div>
                    <div className="cheatsheet-bar-track" aria-hidden="true">
                      <div
                        className="cheatsheet-bar-fill"
                        style={{
                          width: `${row.fill}%`,
                          opacity: 0.25 + (row.fill / 100) * 0.75,
                        }}
                      />
                    </div>
                    <div className="cheatsheet-bigo-meta">
                      <span>{row.label}</span>
                      <span>{row.example}</span>
                    </div>
                  </div>
                ))}
                <div className="cheatsheet-footer-link-row">
                  <span>Time &amp; space complexity ({creator.name})</span>
                  <a
                    href={buildLectureUrl('time and space complexity big o', creator.query)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cheatsheet-lecture-link"
                  >
                    Watch lecture
                    <ExternalLink size={11} strokeWidth={2} aria-hidden="true" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

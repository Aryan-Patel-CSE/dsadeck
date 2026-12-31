import React, { useMemo } from 'react';
import { GitBranch, ArrowDown } from 'lucide-react';

const NODES = [
  { id: 'n0', label: 'ROOT', x: 200, y: 42, depth: 0 },
  { id: 'n1', label: 'L', x: 112, y: 116, depth: 1 },
  { id: 'n2', label: 'R', x: 288, y: 116, depth: 1 },
  { id: 'n3', label: 'LL', x: 64, y: 196, depth: 2 },
  { id: 'n4', label: 'LR', x: 158, y: 196, depth: 2 },
  { id: 'n5', label: 'RL', x: 242, y: 196, depth: 2 },
  { id: 'n6', label: 'RR', x: 336, y: 196, depth: 2 },
  { id: 'n7', label: 'DP', x: 122, y: 268, depth: 3 },
  { id: 'n8', label: 'BFS', x: 196, y: 268, depth: 3 },
  { id: 'n9', label: 'DFS', x: 284, y: 268, depth: 3 },
];

const EDGES = [
  ['n0', 'n1'],
  ['n0', 'n2'],
  ['n1', 'n3'],
  ['n1', 'n4'],
  ['n2', 'n5'],
  ['n2', 'n6'],
  ['n4', 'n7'],
  ['n4', 'n8'],
  ['n5', 'n9'],
];

const ACTIVE_PATH = ['n0', 'n2', 'n5', 'n9'];

export const TreeLabyrinth = ({ scrollProgress }) => {
  const clamped = Math.max(0, Math.min(1, scrollProgress));

  const nodeMap = useMemo(() => {
    const m = new Map();
    NODES.forEach((n) => m.set(n.id, n));
    return m;
  }, []);

  const traveler = useMemo(() => {
    const segments = ACTIVE_PATH.length - 1;
    const scaled = clamped * segments;
    const segIndex = Math.min(segments - 1, Math.floor(scaled));
    const localT = Math.min(1, Math.max(0, scaled - segIndex));

    const from = nodeMap.get(ACTIVE_PATH[segIndex]);
    const to = nodeMap.get(ACTIVE_PATH[segIndex + 1]);
    const stepIndex = segIndex + (localT > 0.5 ? 1 : 0);
    return {
      x: from.x + (to.x - from.x) * localT,
      y: from.y + (to.y - from.y) * localT,
      stepIndex,
      activeNode: nodeMap.get(ACTIVE_PATH[stepIndex]),
      segIndex,
      localT,
    };
  }, [clamped, nodeMap]);

  const rotateY = -8 + clamped * 18;
  const rotateX = 6 - clamped * 10;

  return (
    <div className="labyrinth-stage" aria-label="Interactive 3D binary tree traversal visualization">
      <div
        className="labyrinth-card"
        style={{
          transform: `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`,
        }}
      >
        {/* Back architectural plane */}
        <div className="labyrinth-plane-back" aria-hidden="true" />

        {/* Front floating glass telemetry badge */}
        <div className="labyrinth-telemetry-pill" aria-hidden="true">
          <span className="status-dot" />
          <span>{traveler.activeNode?.label}</span>
          <span style={{ opacity: 0.6 }}>·</span>
          <span>O(h)</span>
        </div>

        <div className="labyrinth-header">
          <span className="labyrinth-status">
            <span className="status-dot" />
            <GitBranch size={13} strokeWidth={1.8} />
            <span>DFS TRAVERSAL</span>
          </span>
          <span>DEPTH {traveler.stepIndex} / 3</span>
        </div>

        <div className="labyrinth-svg-wrap">
          <svg
            viewBox="0 0 400 305"
            width="100%"
            height="100%"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <line x1="24" y1="42" x2="376" y2="42" stroke="var(--border-hairline)" strokeDasharray="3 5" />
            <line x1="24" y1="116" x2="376" y2="116" stroke="var(--border-hairline)" strokeDasharray="3 5" />
            <line x1="24" y1="196" x2="376" y2="196" stroke="var(--border-hairline)" strokeDasharray="3 5" />
            <line x1="24" y1="268" x2="376" y2="268" stroke="var(--border-hairline)" strokeDasharray="3 5" />

            {EDGES.map(([a, b]) => {
              const from = nodeMap.get(a);
              const to = nodeMap.get(b);
              const aIdx = ACTIVE_PATH.indexOf(a);
              const bIdx = ACTIVE_PATH.indexOf(b);
              const onPath = aIdx !== -1 && bIdx === aIdx + 1;
              const edgeProgress = !onPath
                ? 0
                : aIdx < traveler.segIndex
                ? 1
                : aIdx === traveler.segIndex
                ? traveler.localT
                : 0;

              return (
                <g key={`${a}-${b}`}>
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={onPath ? 'var(--accent-border)' : 'var(--border-strong)'}
                    strokeWidth="1.25"
                  />
                  {onPath && edgeProgress > 0 && (
                    <line
                      x1={from.x}
                      y1={from.y}
                      x2={from.x + (to.x - from.x) * edgeProgress}
                      y2={from.y + (to.y - from.y) * edgeProgress}
                      stroke="var(--accent)"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                  )}
                </g>
              );
            })}

            {/* Orbiting glow halo behind node labels so text stays crisp */}
            <circle
              cx={traveler.x}
              cy={traveler.y}
              r="21"
              fill="var(--accent-glow)"
              pointerEvents="none"
            />
            <circle
              cx={traveler.x}
              cy={traveler.y}
              r="18"
              fill="none"
              stroke="var(--accent)"
              strokeWidth="1.6"
              strokeDasharray="4 3"
              pointerEvents="none"
            />

            {NODES.map((node) => {
              const pathIdx = ACTIVE_PATH.indexOf(node.id);
              const visited = pathIdx !== -1 && pathIdx <= traveler.stepIndex;
              return (
                <g key={node.id}>
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={visited ? 16 : 13}
                    fill={visited ? 'var(--accent-soft)' : 'var(--bg-surface)'}
                    stroke={visited ? 'var(--accent)' : 'var(--border-strong)'}
                    strokeWidth={visited ? 1.8 : 1.2}
                  />
                  <text
                    x={node.x}
                    y={node.y + 3.5}
                    textAnchor="middle"
                    fill={visited ? 'var(--accent)' : 'var(--text-secondary)'}
                    fontSize="8.5"
                    fontFamily="var(--font-mono)"
                    fontWeight="600"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="labyrinth-footer">
          <span>
            PATH: {ACTIVE_PATH.slice(0, traveler.stepIndex + 1).map((id) => nodeMap.get(id)?.label).join(' → ')}
          </span>
          <span className="labyrinth-scroll-cue" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ArrowDown size={12} />
            Scroll
          </span>
        </div>
      </div>
    </div>
  );
};

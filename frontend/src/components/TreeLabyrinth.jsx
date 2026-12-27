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

const ACTIVE_PATH = ['n0', 'n1', 'n4', 'n8'];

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
    return {
      x: from.x + (to.x - from.x) * localT,
      y: from.y + (to.y - from.y) * localT,
      stepIndex: segIndex + (localT > 0.5 ? 1 : 0),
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
              const active = onPath && aIdx < traveler.stepIndex;

              return (
                <line
                  key={`${a}-${b}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={active ? 'var(--accent)' : onPath ? 'var(--accent-border)' : 'var(--border-strong)'}
                  strokeWidth={active ? 2.4 : 1.25}
                />
              );
            })}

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

            <circle
              cx={traveler.x}
              cy={traveler.y}
              r="14"
              fill="var(--accent-glow)"
            />
            <circle
              cx={traveler.x}
              cy={traveler.y}
              r="5.5"
              fill="var(--accent)"
              stroke="var(--bg-surface)"
              strokeWidth="2"
            />
          </svg>
        </div>

        <div className="labyrinth-footer">
          <span>PATH: {ACTIVE_PATH.slice(0, traveler.stepIndex + 1).map((id) => nodeMap.get(id)?.label).join(' → ')}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <ArrowDown size={12} />
            Scroll
          </span>
        </div>
      </div>
    </div>
  );
};

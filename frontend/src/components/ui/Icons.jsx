import React from 'react';

export const DSADeckEmblem = ({ size = 28, className, svgRef }) => (
  <svg
    ref={svgRef}
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Outer architectural badge frame */}
    <rect
      x="1.5"
      y="1.5"
      width="37"
      height="37"
      rx="8"
      fill="var(--bg-surface)"
      stroke="var(--border-strong)"
      strokeWidth="1.5"
    />
    {/* Stacked Deck Back Layer */}
    <path
      className="emblem-path"
      d="M15 9.5H23.2C28.4 9.5 32 13.2 32 18.5C32 23.8 28.4 27.5 23.2 27.5"
      stroke="var(--accent)"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeOpacity="0.72"
    />
    {/* Front Architectural 'D' Sheet Frame */}
    <path
      className="emblem-path"
      d="M10.5 12.5H18.5C23.7 12.5 27.3 16.2 27.3 21.5C27.3 26.8 23.7 30.5 18.5 30.5H10.5V12.5Z"
      stroke="var(--text-primary)"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    {/* Active Cobalt Node */}
    <circle className="emblem-node" cx="17.5" cy="21.5" r="3" fill="var(--accent)" />
  </svg>
);

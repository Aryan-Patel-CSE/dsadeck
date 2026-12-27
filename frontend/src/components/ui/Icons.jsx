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
    <path
      className="emblem-path"
      d="M20 5L6 29H34L20 5Z"
      stroke="var(--accent)"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      className="emblem-path"
      d="M20 5V19M20 19L12.5 34M20 19L27.5 34"
      stroke="var(--text-primary)"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle className="emblem-node" cx="20" cy="5" r="2.8" fill="var(--accent)" />
    <circle className="emblem-node" cx="20" cy="19" r="2.4" fill="var(--accent)" />
    <circle className="emblem-node" cx="12.5" cy="34" r="2.4" fill="var(--text-primary)" />
    <circle className="emblem-node" cx="27.5" cy="34" r="2.4" fill="var(--text-primary)" />
  </svg>
);

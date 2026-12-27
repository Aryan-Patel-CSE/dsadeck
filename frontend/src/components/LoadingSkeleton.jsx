import React from 'react';

export const DashboardSkeleton = () => (
  <div className="container" style={{ paddingBlock: 'var(--space-10)' }} aria-busy="true" aria-label="Loading workspace">
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-5)', marginBottom: 'var(--space-8)' }}>
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          style={{
            padding: 'var(--space-6)',
            borderRadius: 'var(--radius)',
            border: '1px solid var(--border-hairline)',
            background: 'var(--bg-surface)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)',
          }}
        >
          <div className="skeleton" style={{ width: 92, height: 22 }} />
          <div className="skeleton" style={{ width: '78%', height: 26 }} />
          <div className="skeleton" style={{ width: '100%', height: 40 }} />
          <div className="skeleton" style={{ width: '100%', height: 6 }} />
        </div>
      ))}
    </div>
    <div className="skeleton" style={{ width: '100%', height: 220 }} />
  </div>
);

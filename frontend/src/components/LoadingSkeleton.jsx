import React from 'react';

export const WorkspaceSkeleton = () => (
  <section className="section" aria-busy="true" aria-label="Loading workspace">
    <div className="container">
      {/* Toolbar skeleton */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 'var(--space-3)',
          marginBottom: 'var(--space-6)',
        }}
      >
        <div className="skeleton" style={{ flex: '1 1 260px', height: 42, borderRadius: 'var(--radius)' }} />
        <div className="skeleton" style={{ width: 150, height: 42, borderRadius: 'var(--radius)' }} />
        <div className="skeleton" style={{ width: 150, height: 42, borderRadius: 'var(--radius)' }} />
        <div className="skeleton" style={{ width: 110, height: 42, borderRadius: 'var(--radius)' }} />
      </div>

      {/* Collapsed topic accordion rows skeleton */}
      <div className="accordion-list">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            style={{
              padding: 'var(--space-4) var(--space-5)',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--border-hairline)',
              background: 'var(--bg-surface)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 'var(--space-4)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flex: 1 }}>
              <div className="skeleton" style={{ width: 18, height: 18, borderRadius: 'var(--radius)' }} />
              <div className="skeleton" style={{ width: `${30 + (i % 3) * 12}%`, height: 18 }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <div className="skeleton" style={{ width: 68, height: 14 }} />
              <div className="skeleton" style={{ width: 96, height: 6 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

export const DashboardSkeleton = WorkspaceSkeleton;

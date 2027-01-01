import React from 'react';

const Bone = ({ className = '', style }) => (
  <div className={`skeleton ${className}`.trim()} style={style} aria-hidden="true" />
);

/* 1. Home page sheet-groups skeleton (matches .sheet-groups / .sheet-grid / .sheet-card) */
export const HomePageSkeleton = () => (
  <div className="sheet-groups skeleton-shell" aria-busy="true" aria-label="Loading DSA sheets">
    {['Interview Sprints', 'Full Foundations'].map((group, gIdx) => (
      <div key={group} className="sheet-group-block">
        <div className="sheet-group-header">
          <Bone style={{ width: gIdx === 0 ? 156 : 148, height: 22 }} />
          <Bone style={{ width: gIdx === 0 ? 270 : 220, height: 14 }} />
        </div>
        <div className="sheet-grid">
          {[0, 1, 2].map((i) => (
            <div key={i} className="sheet-card skeleton-card" aria-hidden="true">
              <div>
                <div className="sheet-card-top">
                  <Bone style={{ width: 92, height: 22, borderRadius: 999 }} />
                  <Bone style={{ width: 84, height: 14 }} />
                </div>
                <Bone style={{ width: `${62 + ((i + gIdx) % 3) * 12}%`, height: 22, marginTop: 'var(--space-4)' }} />
                <Bone style={{ width: '96%', height: 13, marginTop: 'var(--space-3)' }} />
                <Bone style={{ width: '78%', height: 13, marginTop: 'var(--space-2)' }} />
              </div>
              <div>
                <Bone style={{ width: '100%', height: 6, borderRadius: 999 }} />
                <div className="sheet-card-footer" style={{ marginTop: 'var(--space-3)' }}>
                  <Bone style={{ width: 96, height: 13 }} />
                  <Bone style={{ width: 86, height: 13 }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    ))}
  </div>
);

/* 2. Problem workspace skeleton (matches toolbar + tabs + collapsed topic accordion rows) */
export const WorkspaceSkeleton = () => (
  <section className="section skeleton-shell" aria-busy="true" aria-label="Loading problem workspace">
    <div className="container">
      {/* Toolbar skeleton */}
      <div className="skeleton-toolbar">
        <Bone style={{ flex: '1 1 260px', height: 42 }} />
        <Bone style={{ width: 148, height: 42 }} />
        <Bone style={{ width: 148, height: 42 }} />
        <Bone style={{ width: 112, height: 42 }} />
        <Bone style={{ width: 108, height: 42 }} />
      </div>

      {/* Collapsed topic accordion rows skeleton */}
      <div className="accordion-list">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="skeleton-accordion-row">
            <div className="skeleton-row-left">
              <Bone style={{ width: 18, height: 18 }} />
              <Bone style={{ width: `${28 + (i % 3) * 12}%`, height: 17 }} />
              <Bone style={{ width: 52, height: 20, borderRadius: 999 }} />
            </div>
            <div className="skeleton-row-right">
              <Bone style={{ width: 64, height: 14 }} />
              <Bone style={{ width: 96, height: 6, borderRadius: 999 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  </section>
);

/* 3. Analytics & Milestones skeleton (matches heatmap + velocity chart + mastery rings + milestones) */
export const AnalyticsSkeleton = () => (
  <section
    className="section skeleton-shell"
    style={{ paddingTop: 'var(--space-6)' }}
    aria-busy="true"
    aria-label="Loading analytics and milestones"
  >
    <div className="container">
      <div className="analytics-grid">
        <div>
          {/* Activity heatmap card */}
          <div className="analytics-panel skeleton-card">
            <div className="skeleton-between" style={{ marginBottom: 'var(--space-4)' }}>
              <Bone style={{ width: 168, height: 18 }} />
              <Bone style={{ width: 120, height: 14 }} />
            </div>
            <Bone style={{ width: '100%', height: 126 }} />
            <div className="skeleton-between" style={{ marginTop: 'var(--space-3)' }}>
              <Bone style={{ width: 140, height: 12 }} />
              <Bone style={{ width: 112, height: 12 }} />
            </div>
          </div>

          {/* Velocity chart card */}
          <div className="analytics-panel skeleton-card" style={{ marginTop: 'var(--space-5)' }}>
            <div className="skeleton-between" style={{ marginBottom: 'var(--space-4)' }}>
              <Bone style={{ width: 144, height: 18 }} />
              <Bone style={{ width: 96, height: 14 }} />
            </div>
            <div className="skeleton-bars">
              {[42, 68, 54, 86, 62, 74, 48, 92, 58, 70, 80, 50].map((h, i) => (
                <Bone key={i} style={{ flex: 1, height: `${h}%`, borderRadius: 4 }} />
              ))}
            </div>
          </div>
        </div>

        {/* Topic mastery rings card */}
        <div className="analytics-panel skeleton-card">
          <div className="skeleton-between" style={{ marginBottom: 'var(--space-5)' }}>
            <Bone style={{ width: 152, height: 18 }} />
            <Bone style={{ width: 64, height: 14 }} />
          </div>
          <div className="skeleton-rings-grid">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton-ring-item">
                <Bone className="skeleton-circle" style={{ width: 92, height: 92 }} />
                <Bone style={{ width: 72, height: 14, marginTop: 'var(--space-3)' }} />
                <Bone style={{ width: 48, height: 12, marginTop: 'var(--space-1)' }} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Milestones row */}
      <div style={{ marginTop: 'var(--space-6)' }}>
        <div className="skeleton-between" style={{ marginBottom: 'var(--space-3)' }}>
          <Bone style={{ width: 92, height: 16 }} />
          <Bone style={{ width: 88, height: 13 }} />
        </div>
        <div className="milestone-grid">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="milestone-chip skeleton-card">
              <Bone style={{ width: 18, height: 18, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <Bone style={{ width: '78%', height: 12 }} />
                <Bone style={{ width: '58%', height: 11, marginTop: 6 }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  </section>
);

/* 4. Full sheet detail page skeleton (lazy-load fallback for /sheets/:slug) */
export const SheetDetailSkeleton = () => (
  <main className="skeleton-shell" aria-busy="true" aria-label="Loading sheet">
    <section className="section" style={{ paddingTop: 'var(--space-5)', paddingBottom: 'var(--space-5)' }}>
      <div className="container">
        <Bone style={{ width: 104, height: 22, marginBottom: 'var(--space-5)' }} />

        <div className="skeleton-between" style={{ alignItems: 'flex-end', flexWrap: 'wrap', gap: 'var(--space-6)' }}>
          <div style={{ flex: '1 1 320px' }}>
            <Bone style={{ width: 'min(420px, 78%)', height: 42 }} />
            <Bone style={{ width: 'min(540px, 92%)', height: 15, marginTop: 'var(--space-3)' }} />
            <Bone style={{ width: 112, height: 13, marginTop: 'var(--space-2)' }} />
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)' }}>
            <Bone style={{ width: 126, height: 34, borderRadius: 999 }} />
            <Bone style={{ width: 132, height: 34, borderRadius: 999 }} />
            <Bone style={{ width: 146, height: 40 }} />
          </div>
        </div>

        {/* Summary strip */}
        <div className="sheet-summary-strip">
          <div style={{ flex: 1, minWidth: 240 }}>
            <div className="skeleton-between" style={{ marginBottom: 10 }}>
              <Bone style={{ width: 164, height: 14 }} />
              <Bone style={{ width: 96, height: 14 }} />
            </div>
            <Bone style={{ width: '100%', height: 8, borderRadius: 999 }} />
          </div>
          <div className="sheet-diff-stats">
            <Bone style={{ width: 52, height: 34 }} />
            <Bone style={{ width: 52, height: 34 }} />
            <Bone style={{ width: 52, height: 34 }} />
          </div>
        </div>

        {/* View tabs */}
        <div className="ws-tabs" style={{ marginTop: 'var(--space-6)', marginBottom: 0 }}>
          <Bone style={{ width: 92, height: 32 }} />
          <Bone style={{ width: 156, height: 32 }} />
        </div>
      </div>
    </section>

    <WorkspaceSkeleton />
  </main>
);

/* 5. Auth portal skeleton (lazy-load fallback for /auth) */
export const AuthPageSkeleton = () => (
  <main
    className="skeleton-shell skeleton-auth"
    aria-busy="true"
    aria-label="Loading sign in"
  >
    <div className="skeleton-auth-visual">
      <Bone style={{ width: 124, height: 28 }} />
      <div style={{ marginTop: 'auto', marginBottom: 'auto' }}>
        <Bone style={{ width: '80%', height: 36 }} />
        <Bone style={{ width: '64%', height: 15, marginTop: 'var(--space-4)' }} />
        <Bone style={{ width: '52%', height: 15, marginTop: 'var(--space-2)' }} />
      </div>
      <Bone style={{ width: 196, height: 13 }} />
    </div>
    <div className="skeleton-auth-form">
      <div style={{ width: '100%', maxWidth: 400 }}>
        <Bone style={{ width: 180, height: 28 }} />
        <Bone style={{ width: 260, height: 14, marginTop: 'var(--space-2)' }} />
        <Bone style={{ width: '100%', height: 42, marginTop: 'var(--space-6)' }} />
        <Bone style={{ width: '100%', height: 42, marginTop: 'var(--space-4)' }} />
        <Bone style={{ width: '100%', height: 44, marginTop: 'var(--space-6)' }} />
      </div>
    </div>
  </main>
);

export const DashboardSkeleton = WorkspaceSkeleton;

import React from 'react';
import { Compass, ArrowLeft } from 'lucide-react';
import { BRAND } from '../utils/brand.js';

export const NotFoundPage = ({ path, onGoHome }) => (
  <main className="container" style={{ paddingBlock: 'var(--space-16)' }}>
    <div className="state-panel" style={{ maxWidth: 620, marginInline: 'auto' }}>
      <div className="state-icon-box">
        <Compass size={24} strokeWidth={1.8} />
      </div>
      <div className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--accent)' }}>
        ERROR 404 · PATH NOT FOUND
      </div>
      <h1 style={{ fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, letterSpacing: '-0.03em' }}>
        This branch terminates here.
      </h1>
      <p style={{ fontSize: 'var(--text-body)', color: 'var(--text-secondary)' }}>
        We could not find a sheet or route at <span className="mono">{path}</span>.
        Check the URL or return to the DSADeck hub to continue your active roadmap.
      </p>
      <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
        <button type="button" className="btn btn-primary" onClick={onGoHome}>
          <ArrowLeft size={16} />
          Back to Sheets
        </button>
        <a href={`mailto:${BRAND.email}`} className="btn btn-secondary">
          Report broken link
        </a>
      </div>
    </div>
  </main>
);

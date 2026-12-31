import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { BRAND } from '../utils/brand.js';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected rendering interruption occurred.',
    };
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="container" style={{ paddingBlock: 'var(--space-16)' }}>
          <div className="state-panel" style={{ maxWidth: 620, marginInline: 'auto' }}>
            <div className="state-icon-box">
              <AlertCircle size={24} strokeWidth={1.8} />
            </div>
            <div className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--accent)' }}>
              RECOVERY MODE
            </div>
            <h1 style={{ fontSize: '1.85rem', fontWeight: 700 }}>
              The workspace paused unexpectedly.
            </h1>
            <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>
              Detail: <span className="mono">{this.state.message}</span>. Your solved checkboxes
              and notes stored in browser memory remain intact. Reload to resume where you left off.
            </p>
            <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
              <button type="button" className="btn btn-primary" onClick={this.handleReload}>
                <RefreshCw size={15} />
                Reload workspace
              </button>
              <a href={`mailto:${BRAND.email}`} className="btn btn-secondary">
                Contact {BRAND.email}
              </a>
            </div>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

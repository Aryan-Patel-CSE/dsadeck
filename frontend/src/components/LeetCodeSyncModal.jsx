import React, { useRef, useState } from 'react';
import { X, RefreshCw, Link2, Unlink, CheckCircle2, AlertCircle, ExternalLink, Info } from 'lucide-react';
import { integrationsApi } from '../utils/api.js';
import { useModalBehavior } from '../utils/useModalBehavior.js';

function formatRelativeTime(iso) {
  if (!iso) return 'Never';
  const diffSec = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

export const LeetCodeSyncModal = ({ user, onClose, onUserUpdated, onSynced }) => {
  const [username, setUsername] = useState(user?.leetcodeUsername || '');
  const [busy, setBusy] = useState(false);
  const [confirmUnlink, setConfirmUnlink] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'success' | 'error', text }
  const cardRef = useRef(null);

  useModalBehavior(true, onClose, cardRef);

  const isLinked = Boolean(user?.leetcodeUsername);
  const stats = user?.leetcodeStats;

  const handleLink = async (e) => {
    e.preventDefault();
    const trimmed = username.trim();
    if (!trimmed) return;
    setBusy(true);
    setStatus(null);

    try {
      const res = await integrationsApi.linkLeetCode(trimmed);
      onUserUpdated(res.data.user);
      setStatus({ type: 'success', text: res.message });
      if (onSynced) await onSynced(res.data.sync);
    } catch (err) {
      setStatus({
        type: 'error',
        text: err?.message || 'Could not connect LeetCode username.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleSync = async () => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await integrationsApi.syncLeetCode();
      onUserUpdated(res.data.user);
      setStatus({ type: 'success', text: res.message });
      if (onSynced) await onSynced(res.data.sync);
    } catch (err) {
      setStatus({
        type: 'error',
        text: err?.message || 'Could not sync right now.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleUnlink = async () => {
    if (!confirmUnlink) {
      setConfirmUnlink(true);
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const res = await integrationsApi.unlinkLeetCode();
      onUserUpdated(res.data.user);
      setUsername('');
      setConfirmUnlink(false);
      setStatus({ type: 'success', text: res.message });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err?.message || 'Could not disconnect LeetCode account.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="lc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lc-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="lc-modal-card" ref={cardRef}>
        <div className="lc-modal-header">
          <div>
            <h2 id="lc-modal-title" className="lc-modal-title">
              LeetCode Auto-Sync
            </h2>
            <p className="lc-modal-subtitle">
              Connect your LeetCode ID to automatically mark accepted problems solved across your sheets.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-icon"
            onClick={onClose}
            aria-label="Close LeetCode sync dialog"
          >
            <X size={16} />
          </button>
        </div>

        {status && (
          <div
            className={`lc-status ${status.type === 'error' ? 'lc-status-error' : 'lc-status-success'}`}
            role="status"
          >
            {status.type === 'error' ? (
              <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            ) : (
              <CheckCircle2 size={15} style={{ flexShrink: 0, marginTop: 1 }} />
            )}
            <span>
              {status.text}
              {status.type === 'error' && (
                <span style={{ display: 'block', marginTop: 2, opacity: 0.85, fontWeight: 400 }}>
                  Check your LeetCode username spelling and ensure your profile is public, then retry.
                </span>
              )}
            </span>
          </div>
        )}

        {isLinked ? (
          <div className="lc-connected-box">
            <div className="lc-connected-top">
              <div>
                <div className="lc-connected-label">Connected account</div>
                <a
                  href={`https://leetcode.com/u/${encodeURIComponent(user.leetcodeUsername)}/`}
                  target="_blank"
                  rel="noreferrer"
                  className="lc-connected-name mono"
                >
                  @{user.leetcodeUsername}
                  <ExternalLink size={13} />
                </a>
              </div>
              <span className="lc-last-sync mono">
                Synced {formatRelativeTime(user.leetcodeLastSyncedAt)}
              </span>
            </div>

            {stats && (
              <div className="lc-stats-grid">
                <div className="lc-stat-tile">
                  <span className="lc-stat-label">Total</span>
                  <span className="lc-stat-value mono">{stats.total}</span>
                </div>
                <div className="lc-stat-tile">
                  <span className="lc-stat-label lc-diff-easy">Easy</span>
                  <span className="lc-stat-value mono">{stats.easy}</span>
                </div>
                <div className="lc-stat-tile">
                  <span className="lc-stat-label lc-diff-medium">Medium</span>
                  <span className="lc-stat-value mono">{stats.medium}</span>
                </div>
                <div className="lc-stat-tile">
                  <span className="lc-stat-label lc-diff-hard">Hard</span>
                  <span className="lc-stat-value mono">{stats.hard}</span>
                </div>
              </div>
            )}

            <div className="lc-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleSync}
                disabled={busy}
                style={{ flex: 1 }}
              >
                <RefreshCw size={15} className={busy ? 'lc-spin' : ''} />
                {busy ? 'Syncing...' : 'Sync now'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleUnlink}
                disabled={busy}
                style={confirmUnlink ? { borderColor: 'var(--diff-hard)', color: 'var(--diff-hard)' } : undefined}
              >
                <Unlink size={15} />
                {confirmUnlink ? 'Confirm disconnect' : 'Disconnect'}
              </button>
              {confirmUnlink && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setConfirmUnlink(false)}
                  disabled={busy}
                >
                  Keep connected
                </button>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleLink} className="lc-link-form">
            <label className="auth-field">
              <span>LeetCode username</span>
              <input
                type="text"
                className="input auth-input"
                placeholder="e.g. aryan_sharma"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                pattern="[a-zA-Z0-9_-]+"
                title="Letters, numbers, underscores, and hyphens only"
                autoFocus
              />
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                Letters, numbers, underscores, and hyphens only.
              </span>
            </label>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy || !username.trim()}
              style={{ width: '100%', height: 44 }}
            >
              <Link2 size={15} />
              {busy ? 'Connecting & syncing...' : 'Connect & sync'}
            </button>
          </form>
        )}

        <div className="lc-note">
          <Info size={14} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            Uses LeetCode&apos;s public API (no password or cookies needed). Each sync checks your
            latest <strong>20 accepted submissions</strong> and updates matching LeetCode questions
            across all sheets. Older history and non-LeetCode links can still be toggled manually.
          </span>
        </div>
      </div>
    </div>
  );
};

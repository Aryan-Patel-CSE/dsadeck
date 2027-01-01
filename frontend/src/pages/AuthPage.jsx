import React, { useEffect, useRef, useState } from 'react';
import { animate, stagger } from 'animejs';
import { ArrowLeft, AlertCircle, Eye, EyeOff, LogIn, UserPlus, CheckCircle2, KeyRound } from 'lucide-react';
import { authApi } from '../utils/api.js';
import { DSADeckEmblem } from '../components/ui/Icons.jsx';

const CONSTELLATION_NODES = [
  { id: 'c0', x: 110, y: 72, r: 7 },
  { id: 'c1', x: 245, y: 54, r: 5 },
  { id: 'c2', x: 350, y: 118, r: 8 },
  { id: 'c3', x: 190, y: 170, r: 10 },
  { id: 'c4', x: 78, y: 230, r: 6 },
  { id: 'c5', x: 318, y: 248, r: 6.5 },
  { id: 'c6', x: 162, y: 316, r: 7.5 },
  { id: 'c7', x: 266, y: 340, r: 5.5 },
];

const CONSTELLATION_EDGES = [
  [0, 1], [1, 2], [0, 3], [1, 3], [2, 3],
  [3, 4], [3, 5], [2, 5], [4, 6], [3, 6],
  [5, 7], [6, 7],
];

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

export const AuthPage = ({
  initialMode = 'login',
  redirectNotice = null,
  onAuthenticated,
  onBack,
}) => {
  const [mode, setMode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken') ? 'reset' : initialMode;
  });
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('resetToken') || '';
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(false);

  const pageRef = useRef(null);
  const visualRef = useRef(null);
  const formFieldsRef = useRef(null);
  const googleBtnRef = useRef(null);
  const onAuthenticatedRef = useRef(onAuthenticated);

  useEffect(() => {
    onAuthenticatedRef.current = onAuthenticated;
  }, [onAuthenticated]);

  // Initialize Google Identity Services button when VITE_GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || !googleBtnRef.current) return;

    let cancelled = false;
    let pollTimer = null;

    const handleCredentialResponse = async (response) => {
      if (!response?.credential || cancelled) return;
      setError(null);
      setLoading(true);
      try {
        const user = await authApi.googleLogin(response.credential);
        await onAuthenticatedRef.current(user);
      } catch (err) {
        if (!cancelled) {
          setError({
            message: err?.message || 'Unable to sign in with Google.',
            recovery: err?.recovery || 'Please try again or sign in with your email and password.',
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    const renderGoogleButton = () => {
      if (cancelled || !googleBtnRef.current || !window.google?.accounts?.id) return false;

      const theme = document.documentElement.getAttribute('data-theme') === 'light' ? 'outline' : 'filled_black';
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: handleCredentialResponse,
        auto_select: false,
      });

      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        type: 'standard',
        theme,
        size: 'large',
        text: mode === 'login' ? 'signin_with' : 'signup_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: Math.min(360, googleBtnRef.current.offsetWidth || 360),
      });
      return true;
    };

    if (!renderGoogleButton()) {
      // Lazy-load Google Identity Services only when GOOGLE_CLIENT_ID is configured
      if (!document.querySelector('script[src="https://accounts.google.com/gsi/client"]')) {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      let attempts = 0;
      pollTimer = window.setInterval(() => {
        attempts += 1;
        if (renderGoogleButton() || attempts > 30) {
          window.clearInterval(pollTimer);
        }
      }, 200);
    }

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [mode]);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const svgEl = visualRef.current;
    if (svgEl) {
      const edges = svgEl.querySelectorAll('.auth-edge');
      edges.forEach((edge, i) => {
        const len = edge.getTotalLength();
        edge.style.strokeDasharray = `${len}`;
        edge.style.strokeDashoffset = `${len}`;
        animate(edge, {
          strokeDashoffset: [len, 0],
          duration: 900,
          delay: 120 + i * 55,
          ease: 'outExpo',
        });
      });

      const nodes = svgEl.querySelectorAll('.auth-node');
      animate(nodes, {
        scale: [0.3, 1],
        opacity: [0, 1],
        duration: 600,
        delay: stagger(65, { start: 180 }),
        ease: 'outBack',
      });

      const pulses = svgEl.querySelectorAll('.auth-pulse');
      animate(pulses, {
        scale: [0.8, 2.2],
        opacity: [0.55, 0],
        duration: 2400,
        delay: stagger(420),
        loop: true,
        ease: 'outQuad',
      });
    }

    if (pageRef.current) {
      animate(pageRef.current.querySelectorAll('.auth-reveal'), {
        translateY: [18, 0],
        opacity: [0, 1],
        duration: 640,
        delay: stagger(80),
        ease: 'outExpo',
      });
    }
  }, []);

  // Re-stagger form fields cleanly when toggling Sign in <-> Create account
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !formFieldsRef.current) return;

    animate(formFieldsRef.current.querySelectorAll('.auth-field'), {
      translateY: [10, 0],
      opacity: [0, 1],
      duration: 360,
      delay: stagger(55),
      ease: 'outExpo',
    });
  }, [mode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    if (mode === 'register' && trimmedName.length < 2) {
      setError({
        message: 'Please enter your full name.',
        recovery: 'Use at least 2 characters so your profile is identifiable.',
      });
      return;
    }
    if (mode !== 'reset' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError({
        message: 'Please enter a valid email address.',
        recovery: 'Double-check for missing "@" or domain typos.',
      });
      return;
    }
    if (mode === 'reset' && !resetToken.trim()) {
      setError({
        message: 'Reset token is required.',
        recovery: 'Paste the token from your email or request a new one.',
      });
      return;
    }
    if ((mode === 'register' || mode === 'reset') && password.length < 6) {
      setError({
        message: 'Password must be at least 6 characters.',
        recovery: 'Choose a longer password to protect your account.',
      });
      return;
    }
    if (mode === 'login' && !password) {
      setError({
        message: 'Please enter your password.',
        recovery: 'Use "Forgot password?" below if you need to reset it.',
      });
      return;
    }

    setLoading(true);

    try {
      if (mode === 'forgot') {
        const res = await authApi.forgotPassword(email.trim());
        setNotice(res.message);
        if (res.data?.devResetToken) {
          setResetToken(res.data.devResetToken);
          setMode('reset');
        }
        return;
      }

      if (mode === 'reset') {
        const res = await authApi.resetPassword({
          token: resetToken.trim(),
          password,
        });
        setNotice(res.message);
        setPassword('');
        setResetToken('');
        setMode('login');
        return;
      }

      const user =
        mode === 'login'
          ? await authApi.login({ email: email.trim(), password })
          : await authApi.register({ name: name.trim(), email: email.trim(), password });
      await onAuthenticated(user);
    } catch (err) {
      setError({
        message: err?.message || 'Unable to complete request.',
        recovery: err?.recovery || 'Please double-check your details and try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-portal" ref={pageRef}>
      {/* Left Animated Visual Showcase */}
      <section className="auth-visual" aria-label="DSADeck visual introduction">
        <div className="auth-visual-top auth-reveal">
          <button type="button" className="btn btn-ghost" onClick={onBack} style={{ paddingLeft: 0 }}>
            <ArrowLeft size={16} />
            Back to Sheets
          </button>
        </div>

        <div className="auth-constellation-wrap auth-reveal">
          <svg
            ref={visualRef}
            viewBox="0 0 430 400"
            width="100%"
            height="100%"
            fill="none"
            className="auth-constellation"
            aria-hidden="true"
          >
            {CONSTELLATION_EDGES.map(([a, b], idx) => {
              const from = CONSTELLATION_NODES[a];
              const to = CONSTELLATION_NODES[b];
              return (
                <line
                  key={idx}
                  className="auth-edge"
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={idx % 3 === 0 ? 'var(--accent)' : 'var(--border-strong)'}
                  strokeWidth={idx % 3 === 0 ? 1.8 : 1.1}
                  strokeOpacity={idx % 3 === 0 ? 0.78 : 0.65}
                />
              );
            })}

            {CONSTELLATION_NODES.map((node, idx) => (
              <g key={node.id} style={{ transformOrigin: `${node.x}px ${node.y}px` }}>
                {idx % 2 === 0 && (
                  <circle
                    className="auth-pulse"
                    cx={node.x}
                    cy={node.y}
                    r={node.r + 2}
                    stroke="var(--accent)"
                    strokeWidth="1.2"
                    style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                  />
                )}
                <circle
                  className="auth-node"
                  cx={node.x}
                  cy={node.y}
                  r={node.r}
                  fill={idx === 3 || idx === 2 ? 'var(--accent)' : 'var(--bg-surface)'}
                  stroke={idx === 3 || idx === 2 ? 'var(--accent)' : 'var(--border-strong)'}
                  strokeWidth="1.8"
                  style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                />
              </g>
            ))}
          </svg>
        </div>

        <div className="auth-visual-copy auth-reveal">
          <h2 style={{ fontSize: 'clamp(1.6rem, 2.6vw, 2.2rem)', fontWeight: 700, lineHeight: 1.12, letterSpacing: '-0.025em' }}>
            Pick one sheet.
            <br />
            <span style={{ color: 'var(--accent)' }}>Master every pattern.</span>
          </h2>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginTop: 'var(--space-3)' }}>
            Keep your problem progress, daily streak, and personal notes synchronized across every study session.
          </p>

          <div className="auth-highlights">
            <span>
              <CheckCircle2 size={14} style={{ color: 'var(--accent)' }} />
              Dedicated sheet workspaces
            </span>
            <span>
              <CheckCircle2 size={14} style={{ color: 'var(--accent)' }} />
              Automatic streak tracking
            </span>
            <span>
              <CheckCircle2 size={14} style={{ color: 'var(--accent)' }} />
              Private solution notes
            </span>
          </div>
        </div>
      </section>

      {/* Right Interactive Auth Form */}
      <section className="auth-form-pane">
        <div className="auth-form-card auth-reveal">
          <button
            type="button"
            className="btn btn-ghost auth-mobile-back"
            onClick={onBack}
            style={{ paddingLeft: 0, marginBottom: 'var(--space-4)' }}
          >
            <ArrowLeft size={16} />
            Back to Sheets
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-5)' }}>
            <DSADeckEmblem size={34} />
            <div>
              <div style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.15rem', letterSpacing: '0.06em' }}>
                DSADeck
              </div>
              <div className="mono" style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                dsadeck.dev
              </div>
            </div>
          </div>

          <h1 style={{ fontSize: '1.9rem', fontWeight: 700, letterSpacing: '-0.025em', marginBottom: 'var(--space-2)' }}>
            {mode === 'login'
              ? 'Welcome back'
              : mode === 'register'
              ? 'Start your track'
              : mode === 'forgot'
              ? 'Reset password'
              : 'Set new password'}
          </h1>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBottom: 'var(--space-5)' }}>
            {redirectNotice
              ? redirectNotice
              : mode === 'login'
              ? 'Sign in to continue where you left off on your active sheet.'
              : mode === 'register'
              ? 'Create an account to save your sheet progress and notes.'
              : mode === 'forgot'
              ? 'Enter your email address and we will generate a password reset link.'
              : 'Enter the reset token and choose a strong new password.'}
          </p>

          {(mode === 'login' || mode === 'register') && (
            <div className="auth-switcher" role="tablist" aria-label="Account mode">
              <div
                className="auth-switcher-thumb"
                style={{ transform: mode === 'login' ? 'translateX(0%)' : 'translateX(100%)' }}
              />
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                className={`auth-switcher-btn ${mode === 'login' ? 'active' : ''}`}
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setNotice(null);
                }}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                className={`auth-switcher-btn ${mode === 'register' ? 'active' : ''}`}
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setNotice(null);
                }}
              >
                Create account
              </button>
            </div>
          )}

          {notice && (
            <div className="auth-success" role="status">
              <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{notice}</span>
            </div>
          )}

          {error && (
            <div className="auth-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <div>
                <div style={{ fontWeight: 600 }}>{error.message}</div>
                <div style={{ marginTop: 2, opacity: 0.9 }}>{error.recovery}</div>
              </div>
            </div>
          )}

          {(mode === 'login' || mode === 'register') && GOOGLE_CLIENT_ID && (
            <>
              <div className="auth-google-wrap">
                <div ref={googleBtnRef} className="auth-google-gsi" />
              </div>

              <div className="auth-divider" aria-hidden="true">
                <span>or continue with email</span>
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} ref={formFieldsRef} className="auth-form" noValidate>
            {mode === 'register' && (
              <label className="auth-field">
                <span>Full name</span>
                <input
                  type="text"
                  className="input auth-input"
                  placeholder="Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  autoComplete="name"
                />
              </label>
            )}

            {mode !== 'reset' && (
              <label className="auth-field">
                <span>Email address</span>
                <input
                  type="email"
                  className="input auth-input"
                  placeholder="you@dsadeck.dev"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </label>
            )}

            {mode === 'reset' && (
              <label className="auth-field">
                <span>Reset token</span>
                <input
                  type="text"
                  className="input auth-input mono"
                  placeholder="Paste reset token"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  required
                />
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                  Check your inbox (and spam folder). Need another?{' '}
                  <button
                    type="button"
                    className="auth-forgot-link"
                    onClick={() => {
                      setMode('forgot');
                      setError(null);
                      setNotice(null);
                    }}
                  >
                    Request a new token
                  </button>
                </span>
              </label>
            )}

            {mode !== 'forgot' && (
              <label className="auth-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>{mode === 'reset' ? 'New password' : 'Password'}</span>
                  {mode === 'login' && (
                    <button
                      type="button"
                      className="auth-forgot-link"
                      onClick={() => {
                        setMode('forgot');
                        setError(null);
                        setNotice(null);
                      }}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className="input auth-input"
                    style={{ paddingRight: 42 }}
                    placeholder={
                      mode === 'register' || mode === 'reset'
                        ? 'At least 6 characters'
                        : 'Enter your password'
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={mode === 'login' ? undefined : 6}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {(mode === 'register' || mode === 'reset') && (
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)' }}>
                    Minimum 6 characters.
                  </span>
                )}
              </label>
            )}

            <button
              type="submit"
              className="btn btn-primary auth-submit"
              disabled={loading}
            >
              {mode === 'login' ? (
                <LogIn size={16} />
              ) : mode === 'register' ? (
                <UserPlus size={16} />
              ) : (
                <KeyRound size={16} />
              )}
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Enter workspace'
                : mode === 'register'
                ? 'Create account'
                : mode === 'forgot'
                ? 'Send reset link'
                : 'Update password'}
            </button>

            {(mode === 'forgot' || mode === 'reset') && (
              <button
                type="button"
                className="btn btn-ghost"
                style={{ width: '100%' }}
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setNotice(null);
                }}
              >
                Back to sign in
              </button>
            )}
          </form>
        </div>
      </section>
    </main>
  );
};
